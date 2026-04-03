<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\InventorySerial;
use App\Models\Item;
use App\Models\ItemStock;
use App\Models\Location;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockController extends Controller
{
    /**
     * Stock overview page — passes only locations as column headers.
     * Table data is loaded server-side via /stocks/data.
     */
    public function index(): Response
    {
        // Only locations that currently have stock (keeps columns meaningful)
        $locations = Location::with('parent')
            ->active()
            ->whereHas('itemStocks', fn ($q) => $q->where('qty', '>', 0))
            ->orderByRaw('COALESCE(parent_id, id)')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'parent_id']);

        return Inertia::render('inventory/stocks/index', compact('locations'));
    }

    /**
     * Server-side DataTable JSON endpoint.
     * GET /inventory/stocks/data
     */
    public function data(Request $request): JsonResponse
    {
        $draw      = (int) $request->input('draw', 1);
        $start     = (int) $request->input('start', 0);
        $length    = (int) $request->input('length', 25);
        $search    = trim((string) $request->input('search', ''));
        $orderCol  = $request->input('order_col', 'part_number');
        $orderDir  = $request->input('order_dir', 'asc') === 'desc' ? 'desc' : 'asc';

        $allowed = ['part_number', 'part_name'];
        $column  = in_array($orderCol, $allowed) ? $orderCol : 'part_number';

        $base = Item::with(['category', 'uom'])
            ->when($search, fn ($q) => $q->where(function ($q) use ($search) {
                $q->where('part_name',   'like', "%{$search}%")
                  ->orWhere('part_number', 'like', "%{$search}%");
            }));

        $recordsTotal    = Item::count();
        $recordsFiltered = (clone $base)->count();

        $items = (clone $base)
            ->orderBy($column, $orderDir)
            ->offset($start)
            ->limit($length)
            ->get(['id', 'item_category_id', 'uom_id', 'part_name', 'part_number', 'is_serialized']);

        // Load stocks only for this page's items (efficient)
        $stockMap = ItemStock::whereIn('item_id', $items->pluck('id'))
            ->get(['item_id', 'location_id', 'qty'])
            ->groupBy('item_id')
            ->map(fn ($rows) => $rows->pluck('qty', 'location_id'));

        $data = $items->map(fn ($item) => [
            'id'           => $item->id,
            'part_number'  => $item->part_number,
            'part_name'    => $item->part_name,
            'is_serialized'=> $item->is_serialized,
            'category'     => $item->category?->name,
            'uom'          => $item->uom?->symbol,
            'stocks'       => $stockMap->get($item->id, collect())->toArray(),
            'total'        => $stockMap->get($item->id, collect())->sum(),
        ]);

        return response()->json([
            'draw'            => $draw,
            'recordsTotal'    => $recordsTotal,
            'recordsFiltered' => $recordsFiltered,
            'data'            => $data,
        ]);
    }

    /**
     * Drill-down: all serials or batches for a given item.
     */
    public function show(Item $item): Response
    {
        $item->load(['category', 'uom']);

        if ($item->is_serialized) {
            $units = InventorySerial::with([
                'location',
                'receivingItem.receiving.vendor',
            ])
                ->where('item_id', $item->id)
                ->orderByRaw("FIELD(status, 'in_stock', 'available', 'in_use', 'maintenance', 'consumed', 'broken', 'scrapped')")
                ->orderBy('internal_sn')
                ->get();

            $batchLocations = [];
        } else {
            $units = InventoryBatch::with([
                'location.parent',
                'receivingItem.receiving.vendor',
            ])
                ->where('item_id', $item->id)
                ->orderByRaw("FIELD(status, 'available', 'depleted', 'scrap')")
                ->orderBy('internal_sn')
                ->get();

            /*
             * Replay stock movements per batch to get accurate
             * per-batch, per-location current stock distribution.
             *
             * batch.location_id is stale (last transfer destination);
             * it may point to a location where stock has been fully
             * consumed by usage/scrap. This computed map is the truth.
             */
            $allMovements = StockMovement::with(['toLocation:id,name', 'fromLocation:id,name'])
                ->where('source_type', 'batch')
                ->whereIn('source_id', $units->pluck('id'))
                ->orderBy('created_at')
                ->get()
                ->groupBy('source_id');

            $batchLocations = $units->mapWithKeys(function ($batch) use ($allMovements) {
                $movements = $allMovements->get($batch->id, collect());
                $dist      = [];  // location_id => ['id', 'name', 'qty']

                foreach ($movements as $mv) {
                    if ($mv->movement_type === 'receiving' && $mv->to_location_id) {
                        $id   = $mv->to_location_id;
                        $dist[$id] = [
                            'id'   => $id,
                            'name' => $mv->toLocation?->name ?? '—',
                            'qty'  => ($dist[$id]['qty'] ?? 0) + $mv->qty,
                        ];
                    } elseif ($mv->movement_type === 'transfer') {
                        // Deduct from source
                        if ($mv->from_location_id) {
                            $fid = $mv->from_location_id;
                            $dist[$fid]['qty'] = max(0, ($dist[$fid]['qty'] ?? 0) - $mv->qty);
                        }
                        // Add to destination
                        if ($mv->to_location_id) {
                            $tid = $mv->to_location_id;
                            $dist[$tid] = [
                                'id'   => $tid,
                                'name' => $mv->toLocation?->name ?? '—',
                                'qty'  => ($dist[$tid]['qty'] ?? 0) + $mv->qty,
                            ];
                        }
                    } elseif (in_array($mv->movement_type, ['usage', 'scrap'])) {
                        // Deduct from source only
                        if ($mv->from_location_id) {
                            $fid = $mv->from_location_id;
                            $dist[$fid]['qty'] = max(0, ($dist[$fid]['qty'] ?? 0) - $mv->qty);
                        }
                    }
                }

                // Return only locations with remaining stock
                $active = array_values(array_filter($dist, fn ($e) => ($e['qty'] ?? 0) > 0));

                return [$batch->id => $active];
            })->all();
        }

        $stocks = ItemStock::with(['location.parent'])
            ->where('item_id', $item->id)
            ->where('qty', '>', 0)
            ->get();

        return Inertia::render('inventory/stocks/show', [
            'item'           => $item,
            'units'          => $units,
            'stocks'         => $stocks,
            'batchLocations' => $batchLocations,
        ]);
    }
}
