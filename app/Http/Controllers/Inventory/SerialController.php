<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventorySerial;
use App\Models\Location;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SerialController extends Controller
{
    /**
     * Serials index page.
     * GET /inventory/serials
     */
    public function index(): Response
    {
        $locations = Location::where('is_active', true)->orderBy('name')->get(['id', 'name']);
        return Inertia::render('inventory/serials/index', compact('locations'));
    }

    /**
     * Server-side DataTable JSON.
     * GET /inventory/serials/data
     */
    public function data(Request $request): JsonResponse
    {
        $draw      = (int) $request->input('draw', 1);
        $start     = (int) $request->input('start', 0);
        $length    = (int) $request->input('length', 25);
        $search    = trim((string) $request->input('search', ''));
        $orderDir  = $request->input('order_dir', 'desc') === 'asc' ? 'asc' : 'desc';
        $status    = $request->input('status', '');
        $itemType  = $request->input('item_type', '');  // part|product|tool
        $consumable = $request->input('consumable', ''); // '1'|'0'|''

        $base = InventorySerial::with([
            'item:id,part_name,part_number,type,is_consumable,is_serialized',
            'location:id,name',
            'receivingItem.receiving:id,receiving_number,received_date',
        ])
        ->when($search, fn ($q) => $q->where(function ($q) use ($search) {
            $q->where('internal_sn', 'like', "%{$search}%")
              ->orWhere('external_sn', 'like', "%{$search}%")
              ->orWhere('barcode',     'like', "%{$search}%")
              ->orWhereHas('item', fn ($iq) => $iq
                  ->where('part_name',   'like', "%{$search}%")
                  ->orWhere('part_number', 'like', "%{$search}%"));
        }))
        ->when($status,    fn ($q) => $q->where('status', $status))
        ->when($itemType,  fn ($q) => $q->whereHas('item', fn ($iq) => $iq->where('type', $itemType)))
        ->when($consumable !== '', fn ($q) => $q->whereHas('item', fn ($iq) => $iq->where('is_consumable', (bool) $consumable)));

        $recordsTotal    = InventorySerial::count();
        $recordsFiltered = (clone $base)->count();

        $rows = (clone $base)
            ->orderBy('created_at', $orderDir)
            ->offset($start)
            ->limit($length)
            ->get()
            ->map(fn ($s) => [
                'id'           => $s->id,
                'internal_sn'  => $s->internal_sn,
                'external_sn'  => $s->external_sn,
                'barcode'      => $s->barcode,
                'status'       => $s->status,
                'location'     => $s->location?->name,
                'item'         => [
                    'id'           => $s->item?->id,
                    'part_name'    => $s->item?->part_name,
                    'part_number'  => $s->item?->part_number,
                    'type'         => $s->item?->type,
                    'is_consumable'=> $s->item?->is_consumable,
                ],
                'receiving'    => $s->receivingItem?->receiving
                    ? ['number' => $s->receivingItem->receiving->receiving_number, 'date' => $s->receivingItem->receiving->received_date]
                    : null,
                'created_at'   => $s->created_at,
            ]);

        return response()->json([
            'draw'            => $draw,
            'recordsTotal'    => $recordsTotal,
            'recordsFiltered' => $recordsFiltered,
            'data'            => $rows,
        ]);
    }

    /**
     * Update editable serial fields (post-confirm: external_sn, barcode, notes).
     * PATCH /inventory/serials/{serial}
     */
    public function update(Request $request, InventorySerial $serial): JsonResponse
    {
        $data = $request->validate([
            'external_sn' => 'nullable|string|max:100',
            'barcode'     => 'nullable|string|max:100',
            'notes'       => 'nullable|string|max:500',
        ]);

        // Barcode uniqueness (skip null)
        if (!empty($data['barcode'])) {
            $conflict = InventorySerial::where('barcode', $data['barcode'])
                ->where('id', '!=', $serial->id)->exists();
            if ($conflict) {
                return response()->json(['error' => 'Barcode already in use.'], 422);
            }
        }

        $serial->update($data);

        return response()->json(['serial' => $serial->fresh(['item', 'location'])]);
    }
}
