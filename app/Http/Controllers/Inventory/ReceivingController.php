<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\InventorySerial;
use App\Models\Item;
use App\Models\ItemStock;
use App\Models\Location;
use App\Models\Receiving;
use App\Models\ReceivingItem;
use App\Models\StockMovement;
use App\Models\Vendor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ReceivingController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('inventory/receiving/index');
    }

    /**
     * Server-side DataTable JSON endpoint.
     * GET /inventory/receiving/data
     */
    public function data(Request $request): JsonResponse
    {
        $draw     = (int) $request->input('draw', 1);
        $start    = (int) $request->input('start', 0);
        $length   = (int) $request->input('length', 25);
        $search   = trim((string) $request->input('search', ''));
        $orderDir = $request->input('order_dir', 'desc') === 'asc' ? 'asc' : 'desc';
        $status   = $request->input('status', '');

        $base = Receiving::with('vendor')
            ->withCount('receivingItems')
            ->when($search, fn ($q) => $q->where(function ($q) use ($search) {
                $q->where('receiving_number', 'like', "%{$search}%")
                  ->orWhere('invoice_number', 'like', "%{$search}%")
                  ->orWhereHas('vendor', fn ($vq) => $vq->where('name', 'like', "%{$search}%"));
            }))
            ->when($status, fn ($q) => $q->where('status', $status));

        $recordsTotal    = Receiving::count();
        $recordsFiltered = (clone $base)->count();

        $rows = (clone $base)
            ->orderBy('received_date', $orderDir)
            ->offset($start)
            ->limit($length)
            ->get();

        $data = $rows->map(fn ($r) => [
            'id'                    => $r->id,
            'receiving_number'      => $r->receiving_number,
            'vendor'                => $r->vendor?->name,
            'invoice_number'        => $r->invoice_number,
            'received_date'         => $r->received_date,
            'receiving_items_count' => $r->receiving_items_count,
            'status'                => $r->status,
        ]);

        return response()->json([
            'draw'            => $draw,
            'recordsTotal'    => $recordsTotal,
            'recordsFiltered' => $recordsFiltered,
            'data'            => $data,
        ]);
    }

    public function create(): Response
    {
        $vendors   = Vendor::where('is_active', true)->orderBy('name')->get(['id', 'code', 'name']);
        $items     = Item::with(['category', 'uom'])->orderBy('part_number')->get(['id', 'part_name', 'part_number', 'is_serialized', 'item_category_id', 'uom_id']);
        $locations = Location::where('is_active', true)->orderBy('name')->get(['id', 'name', 'type']);

        return Inertia::render('inventory/receiving/create', compact('vendors', 'items', 'locations'));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'vendor_id'           => 'required|exists:vendors,id',
            'invoice_number'      => 'nullable|string|max:100',
            'received_date'       => 'required|date',
            'notes'               => 'nullable|string',
            'items'               => 'required|array|min:1',
            'items.*.item_id'     => 'required|exists:items,id',
            'items.*.qty'         => 'required|integer|min:1',
            'items.*.location_id' => 'nullable|exists:locations,id',
            'items.*.notes'       => 'nullable|string|max:500',
        ]);

        DB::transaction(function () use ($data) {
            $receiving = Receiving::create([
                'receiving_number' => Receiving::generateNumber(),
                'vendor_id'        => $data['vendor_id'],
                'invoice_number'   => $data['invoice_number'] ?? null,
                'received_date'    => $data['received_date'],
                'status'           => 'draft',
                'notes'            => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] as $lineItem) {
                ReceivingItem::create([
                    'receiving_id' => $receiving->id,
                    'item_id'      => $lineItem['item_id'],
                    'qty'          => $lineItem['qty'],
                    'location_id'  => $lineItem['location_id'] ?? null,
                    'notes'        => $lineItem['notes']       ?? null,
                ]);
                // Serials created ONLY on confirm — no draft serials
            }
        });

        return redirect()->route('inventory.receiving.index')
            ->with('success', 'Receiving created. Review and confirm to generate stock.');
    }

    public function show(Receiving $receiving): Response
    {
        $receiving->load([
            'vendor',
            'receivingItems.item.category',
            'receivingItems.item.uom',
            'receivingItems.inventorySerials.location',
            'receivingItems.inventoryBatches.location',
        ]);

        $locations = Location::where('is_active', true)->orderBy('name')->get(['id', 'name', 'type']);

        return Inertia::render('inventory/receiving/show', compact('receiving', 'locations'));
    }

    /**
     * Inline-edit a serial's external_sn / barcode AFTER confirm.
     * PATCH /inventory/receiving/{receiving}/serials/{serial}
     */
    public function updateSerial(Request $request, Receiving $receiving, InventorySerial $serial): JsonResponse
    {
        // Serials belong to confirmed receivings only
        abort_if($receiving->status === 'draft', 403, 'Confirm the receiving first to access serials.');
        abort_if($serial->receivingItem?->receiving_id !== $receiving->id, 403);

        $data = $request->validate([
            'barcode'     => 'nullable|string|max:100',
            'external_sn' => 'nullable|string|max:100',
        ]);

        if (!empty($data['barcode'])) {
            $conflict = InventorySerial::where('barcode', $data['barcode'])
                ->where('id', '!=', $serial->id)->exists();
            abort_if($conflict, 422, 'Barcode already used by another serial.');
        }

        $serial->update([
            'barcode'     => $data['barcode']     ?? $serial->barcode,
            'external_sn' => $data['external_sn'] ?? null,
        ]);

        return response()->json(['serial' => $serial->fresh()]);
    }

    /**
     * Inline-edit a batch (barcode) on a draft receiving.
     * PATCH /inventory/receiving/{receiving}/batches/{batch}
     */
    public function updateBatch(Request $request, Receiving $receiving, InventoryBatch $batch): JsonResponse
    {
        abort_if($receiving->status !== 'draft', 403, 'Only draft receivings can be edited.');
        abort_if($batch->receivingItem->receiving_id !== $receiving->id, 403);

        $data = $request->validate([
            'barcode' => 'nullable|string|max:100',
        ]);

        if (!empty($data['barcode'])) {
            $conflict = InventoryBatch::where('barcode', $data['barcode'])
                ->where('id', '!=', $batch->id)->exists();
            abort_if($conflict, 422, 'Barcode already used by another batch.');
        }

        $batch->update(['barcode' => $data['barcode'] ?? null]);

        return response()->json(['batch' => $batch->fresh()]);
    }

    /**
     * Update the target location for a receiving line item (draft only).
     * PATCH /inventory/receiving/{receiving}/items/{receivingItem}/location
     */
    public function updateItemLocation(Request $request, Receiving $receiving, ReceivingItem $receivingItem): JsonResponse
    {
        abort_if($receiving->status !== 'draft', 403);
        abort_if($receivingItem->receiving_id !== $receiving->id, 403);

        $data = $request->validate([
            'location_id' => 'nullable|exists:locations,id',
        ]);

        $receivingItem->update(['location_id' => $data['location_id'] ?? null]);

        return response()->json(['ok' => true]);
    }

    public function confirm(Receiving $receiving): RedirectResponse
    {
        if ($receiving->status !== 'draft') {
            return back()->with('error', 'Only draft receivings can be confirmed.');
        }

        DB::transaction(function () use ($receiving) {
            $receiving->update(['status' => 'confirmed']);

            $defaultLocation = Location::where('type', 'warehouse')->where('is_active', true)->first();

            foreach ($receiving->receivingItems()->with(['item.category', 'inventoryBatches'])->get() as $ri) {
                $item      = $ri->item;
                $targetLoc = $ri->location_id
                    ? Location::find($ri->location_id)
                    : $defaultLocation;

                if ($item->is_serialized) {
                    // ── Generate inventory_serials (one per qty unit) ────────
                    $status = $item->is_consumable ? 'in_stock' : 'available';

                    for ($i = 0; $i < $ri->qty; $i++) {
                        $serial = InventorySerial::create([
                            'item_id'             => $item->id,
                            'receiving_item_id'   => $ri->id,
                            'internal_sn'         => InventorySerial::generateInternalSn($item->category->code),
                            'current_location_id' => $targetLoc?->id,
                            'status'              => $status,
                        ]);

                        // Audit trail as stock movement
                        StockMovement::create([
                            'item_id'          => $item->id,
                            'source_type'      => 'serial',
                            'source_id'        => $serial->id,
                            'from_location_id' => null,
                            'to_location_id'   => $targetLoc?->id,
                            'qty'              => 1,
                            'movement_type'    => 'receiving',
                            'reference_type'   => Receiving::class,
                            'reference_id'     => $receiving->id,
                            'created_by'       => auth()->id(),
                        ]);

                        if ($targetLoc && $item->is_consumable) {
                            ItemStock::addQty($item->id, $targetLoc->id, 1);
                        }
                    }
                } else {
                    // ── Batch/non-serialized: existing logic ─────────────────
                    foreach ($ri->inventoryBatches as $batch) {
                        $batch->update(['location_id' => $targetLoc?->id]);

                        StockMovement::create([
                            'item_id'          => $item->id,
                            'source_type'      => 'batch',
                            'source_id'        => $batch->id,
                            'from_location_id' => null,
                            'to_location_id'   => $targetLoc?->id,
                            'qty'              => $batch->qty_available,
                            'movement_type'    => 'receiving',
                            'reference_type'   => Receiving::class,
                            'reference_id'     => $receiving->id,
                            'created_by'       => auth()->id(),
                        ]);

                        if ($targetLoc) {
                            ItemStock::addQty($item->id, $targetLoc->id, $batch->qty_available);
                        }
                    }
                }
            }
        });

        return redirect()->route('inventory.receiving.show', $receiving)
            ->with('success', 'Receiving confirmed. Stock and serials have been generated.');
    }
}
