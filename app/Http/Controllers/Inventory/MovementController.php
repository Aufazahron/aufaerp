<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\InventorySerial;
use App\Models\ItemStock;
use App\Models\Location;
use App\Models\StockMovement;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class MovementController extends Controller
{
    public function index(Request $request): Response
    {
        $movements = StockMovement::with([
            'item',
            'fromLocation.parent',
            'toLocation.parent',
            'createdBy',
        ])
            ->when($request->item_id, fn ($q, $id) => $q->where('item_id', $id))
            ->when($request->type, fn ($q, $t) => $q->where('movement_type', $t))
            ->orderByDesc('created_at')
            ->paginate(25)
            ->withQueryString();

        $locations = Location::with('parent')
            ->active()
            ->orderByRaw('COALESCE(parent_id, id)')
            ->orderBy('name')
            ->get();

        return Inertia::render('inventory/movement/index', compact('movements', 'locations'));
    }

    /**
     * Stock-out / transfer / scrap via barcode scan.
     *
     * KEY RULE:
     *  - transfer  → qty_available unchanged (stock just moves between locations)
     *  - usage     → qty_available decreases (item is consumed)
     *  - scrap     → qty_available decreases (item is scrapped)
     */
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'barcode'          => 'required|string',
            'from_location_id' => 'nullable|exists:locations,id',
            'to_location_id'   => 'required|exists:locations,id',
            'movement_type'    => 'required|in:transfer,usage,scrap',
            'qty'              => 'nullable|integer|min:1',
            'notes'            => 'nullable|string|max:500',
        ]);

        DB::transaction(function () use ($data) {
            $barcode   = $data['barcode'];
            $toLocId   = (int) $data['to_location_id'];
            $fromLocId = isset($data['from_location_id']) ? (int) $data['from_location_id'] : null;
            $moveType  = $data['movement_type'];
            $notes     = $data['notes'] ?? null;

            /* ─── Serialized unit ───────────────────────────────────── */
            $serial = InventorySerial::where('barcode', $barcode)->first();
            if ($serial) {
                $effectiveFrom = $fromLocId ?? $serial->current_location_id;

                // Map movement type to new status names
                $newStatus = match (true) {
                    $moveType === 'scrap'  && $serial->item?->is_consumable => 'scrapped',
                    $moveType === 'usage'  && $serial->item?->is_consumable => 'consumed',
                    $moveType === 'scrap'  && !$serial->item?->is_consumable => 'broken',
                    $moveType === 'usage'  && !$serial->item?->is_consumable => 'in_use',
                    default => $serial->status,  // transfer keeps current status
                };
                // Location only changes on transfer
                $newLocation = $moveType === 'transfer' ? $toLocId : $serial->current_location_id;

                $serial->update(['status' => $newStatus, 'current_location_id' => $newLocation]);

                StockMovement::create([
                    'item_id'          => $serial->item_id,
                    'source_type'      => 'serial',
                    'source_id'        => $serial->id,
                    'from_location_id' => $effectiveFrom,
                    'to_location_id'   => $toLocId,
                    'qty'              => 1,
                    'movement_type'    => $moveType,
                    'notes'            => $notes,
                    'created_by'       => auth()->id(),
                ]);

                // Only adjust item_stocks for consumable items
                if ($serial->item?->is_consumable) {
                    if ($effectiveFrom) {
                        ItemStock::removeQty($serial->item_id, $effectiveFrom, 1);
                    }
                    if ($moveType === 'transfer') {
                        ItemStock::addQty($serial->item_id, $toLocId, 1);
                    }
                }

                return;
            }

            /* ─── Batch unit ─────────────────────────────────────── */
            $batch = InventoryBatch::where('barcode', $barcode)->first();
            if (! $batch) {
                return;
            }

            $effectiveFrom = $fromLocId ?? $batch->location_id;

            if ($moveType === 'transfer') {
                /*
                 * TRANSFER: stock is NOT consumed, only moves between locations.
                 * → qty_available stays the same.
                 * → location_id follows the batch (last-known location).
                 * → item_stocks: remove from source, add to destination.
                 */
                $qty = min((int) ($data['qty'] ?? 1), $batch->qty_available);

                $batch->update(['location_id' => $toLocId]);

                StockMovement::create([
                    'item_id'          => $batch->item_id,
                    'source_type'      => 'batch',
                    'source_id'        => $batch->id,
                    'from_location_id' => $effectiveFrom,
                    'to_location_id'   => $toLocId,
                    'qty'              => $qty,
                    'movement_type'    => 'transfer',
                    'notes'            => $notes,
                    'created_by'       => auth()->id(),
                ]);

                if ($effectiveFrom) {
                    ItemStock::removeQty($batch->item_id, $effectiveFrom, $qty);
                }
                ItemStock::addQty($batch->item_id, $toLocId, $qty);

            } else {
                /*
                 * USAGE / SCRAP: stock is consumed.
                 * → qty_available decreases.
                 * → location_id unchanged (consumed from where it was).
                 * → item_stocks: remove from source only (not added anywhere).
                 */
                $qty       = min((int) ($data['qty'] ?? 1), $batch->qty_available);
                $newQty    = max(0, $batch->qty_available - $qty);
                $newStatus = $newQty <= 0
                    ? ($moveType === 'scrap' ? 'scrap' : 'depleted')
                    : 'available';

                $batch->update([
                    'qty_available' => $newQty,
                    'status'        => $newStatus,
                    // location_id stays — stok dikurangi dari lokasi yang ada
                ]);

                StockMovement::create([
                    'item_id'          => $batch->item_id,
                    'source_type'      => 'batch',
                    'source_id'        => $batch->id,
                    'from_location_id' => $effectiveFrom,
                    'to_location_id'   => $toLocId,
                    'qty'              => $qty,
                    'movement_type'    => $moveType,
                    'notes'            => $notes,
                    'created_by'       => auth()->id(),
                ]);

                if ($effectiveFrom) {
                    ItemStock::removeQty($batch->item_id, $effectiveFrom, $qty);
                }
                // Consumed items are NOT added to any destination stock
            }
        });

        return back()->with('success', 'Movement recorded successfully.');
    }
}
