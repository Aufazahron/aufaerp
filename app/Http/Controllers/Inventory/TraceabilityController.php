<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\InventorySerial;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TraceabilityController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('inventory/traceability/index');
    }

    public function lookup(Request $request): JsonResponse
    {
        $request->validate([
            'query' => 'required|string|min:2',
        ]);

        $q = trim($request->query('query', ''));

        // ── Try serial by barcode, internal_sn, OR external_sn ────────
        $serial = InventorySerial::with([
            'item.category',
            'item.uom',
            'receivingItem.receiving.vendor',
            'location',
        ])
            ->where('barcode', $q)
            ->orWhere('internal_sn', $q)
            ->orWhere('external_sn', $q)
            ->first();

        if ($serial) {
            $movements = StockMovement::with(['fromLocation', 'toLocation', 'createdBy'])
                ->where('source_type', 'serial')
                ->where('source_id', $serial->id)
                ->orderByDesc('created_at')
                ->get();

            // For non-consumable (asset) — also include asset_logs
            $assetLogs = $serial->item?->is_consumable === false
                ? $serial->assetLogs()->with(['fromLocation', 'toLocation', 'performedBy'])->get()
                : collect();

            return response()->json([
                'type'             => 'serial',
                'source'           => $serial,
                'timeline'         => $movements,
                'asset_logs'       => $assetLogs,
                'currentLocations' => $serial->location ? [[
                    'id'   => $serial->current_location_id,
                    'name' => $serial->location->name,
                    'qty'  => 1,
                ]] : [],
            ]);
        }

        // ── Try batch by barcode or internal_sn ───────────────────────
        $batch = InventoryBatch::with([
            'item.category',
            'item.uom',
            'receivingItem.receiving.vendor',
            'location.parent',
        ])
            ->where('barcode', $q)
            ->orWhere('internal_sn', $q)
            ->first();

        if ($batch) {
            $movements = StockMovement::with(['fromLocation.parent', 'toLocation.parent', 'createdBy'])
                ->where('source_type', 'batch')
                ->where('source_id', $batch->id)
                ->orderByDesc('created_at')
                ->get();

            /*
             * Replay movements (chrono order) to get the actual
             * current stock distribution per location.
             * batch.location_id is stale — may point to a location
             * where qty has already been consumed.
             */
            $dist = [];
            foreach ($movements->sortBy('created_at') as $mv) {
                if ($mv->movement_type === 'receiving' && $mv->to_location_id) {
                    $id           = $mv->to_location_id;
                    $dist[$id]    = [
                        'id'   => $id,
                        'name' => $mv->toLocation?->name ?? '—',
                        'qty'  => ($dist[$id]['qty'] ?? 0) + $mv->qty,
                    ];
                } elseif ($mv->movement_type === 'transfer') {
                    if ($mv->from_location_id) {
                        $fid              = $mv->from_location_id;
                        $dist[$fid]['qty'] = max(0, ($dist[$fid]['qty'] ?? 0) - $mv->qty);
                    }
                    if ($mv->to_location_id) {
                        $tid = $mv->to_location_id;
                        $dist[$tid] = [
                            'id'   => $tid,
                            'name' => $mv->toLocation?->name ?? '—',
                            'qty'  => ($dist[$tid]['qty'] ?? 0) + $mv->qty,
                        ];
                    }
                } elseif (in_array($mv->movement_type, ['usage', 'scrap'])) {
                    if ($mv->from_location_id) {
                        $fid              = $mv->from_location_id;
                        $dist[$fid]['qty'] = max(0, ($dist[$fid]['qty'] ?? 0) - $mv->qty);
                    }
                }
            }

            $currentLocations = array_values(array_filter($dist, fn ($e) => ($e['qty'] ?? 0) > 0));

            return response()->json([
                'type'             => 'batch',
                'source'           => $batch,
                'timeline'         => $movements,
                'currentLocations' => $currentLocations,
            ]);
        }

        return response()->json(['error' => 'No item found. Try barcode, internal SN, or external SN.'], 404);
    }
}
