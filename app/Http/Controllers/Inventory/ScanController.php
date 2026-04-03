<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\InventorySerial;
use App\Models\ItemStock;
use App\Models\Location;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ScanController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('inventory/scan/index');
    }

    public function lookup(Request $request): JsonResponse
    {
        $request->validate([
            'barcode' => 'required|string',
        ]);

        $barcode = trim($request->barcode);

        // ── Try serial first ──────────────────────────────────────────────────
        $serial = InventorySerial::with([
            'item.category',
            'item.uom',
            'receivingItem.receiving.vendor',
            'location',
        ])->where('barcode', $barcode)->first();

        if ($serial) {
            // Get all locations where this item has stock (for multi-location context)
            $availableLocations = ItemStock::with(['location'])
                ->where('item_id', $serial->item_id)
                ->where('qty', '>', 0)
                ->get()
                ->map(fn ($s) => [
                    'id'   => $s->location_id,
                    'name' => $s->location?->name,
                    'qty'  => $s->qty,
                ]);

            return response()->json([
                'type'                => 'serial',
                'barcode'             => $serial->barcode,
                'internal_sn'         => $serial->internal_sn,
                'external_sn'         => $serial->external_sn,
                'status'              => $serial->status,
                'location_id'         => $serial->current_location_id,
                'is_consumable'       => $serial->item?->is_consumable,
                'item'                => [
                    'id'          => $serial->item->id,
                    'part_name'   => $serial->item->part_name,
                    'part_number' => $serial->item->part_number,
                    'category'    => $serial->item->category?->name,
                    'uom'         => $serial->item->uom?->symbol,
                ],
                'receiving'           => $serial->receivingItem ? [
                    'number'  => $serial->receivingItem->receiving->receiving_number,
                    'date'    => $serial->receivingItem->receiving->received_date,
                    'vendor'  => $serial->receivingItem->receiving->vendor?->name,
                    'invoice' => $serial->receivingItem->receiving->invoice_number,
                ] : null,
                'location'            => $serial->location?->name,
                'available_locations' => $availableLocations,
            ]);
        }

        // ── Try batch ─────────────────────────────────────────────────
        $batch = InventoryBatch::with([
            'item.category',
            'item.uom',
            'receivingItem.receiving.vendor',
            'location.parent',
        ])->where('barcode', $barcode)->first();

        if ($batch) {
            $availableLocations = ItemStock::with(['location.parent'])
                ->where('item_id', $batch->item_id)
                ->where('qty', '>', 0)
                ->get()
                ->map(fn ($s) => [
                    'id'   => $s->location_id,
                    'name' => $s->location->full_name,
                    'qty'  => $s->qty,
                ]);

            return response()->json([
                'type'                => 'batch',
                'barcode'             => $batch->barcode,
                'internal_sn'         => $batch->internal_sn,
                'status'              => $batch->status,
                'qty_initial'         => $batch->qty_initial,
                'qty_available'       => $batch->qty_available,
                'location_id'         => $batch->location_id,
                'item'                => [
                    'id'          => $batch->item->id,
                    'part_name'   => $batch->item->part_name,
                    'part_number' => $batch->item->part_number,
                    'category'    => $batch->item->category->name,
                    'uom'         => $batch->item->uom->symbol,
                ],
                'receiving'           => [
                    'number'  => $batch->receivingItem->receiving->receiving_number,
                    'date'    => $batch->receivingItem->receiving->received_date,
                    'vendor'  => $batch->receivingItem->receiving->vendor->name,
                    'invoice' => $batch->receivingItem->receiving->invoice_number,
                ],
                'location'            => $batch->location?->full_name,
                'available_locations' => $availableLocations,
            ]);
        }

        return response()->json(['error' => 'Barcode not found'], 404);
    }
}
