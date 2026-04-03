<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\InventorySerial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BarcodeController extends Controller
{
    /**
     * List all barcodes (serial + batch) — server-side DataTable.
     * GET /inventory/barcodes
     */
    public function index(): Response
    {
        return Inertia::render('inventory/barcodes/index');
    }

    /**
     * Server-side DataTable JSON.
     * GET /inventory/barcodes/data
     */
    public function data(Request $request): JsonResponse
    {
        $draw     = (int) $request->input('draw', 1);
        $start    = (int) $request->input('start', 0);
        $length   = (int) $request->input('length', 25);
        $search   = trim((string) $request->input('search', ''));
        $type     = $request->input('type', '');   // 'serial' | 'batch' | ''
        $orderDir = $request->input('order_dir', 'desc') === 'asc' ? 'asc' : 'desc';

        // ── Serials ─────────────────────────────────────────────────────
        $serialQ = InventorySerial::with(['item:id,part_name,part_number', 'location:id,name'])
            ->when($search, fn ($q) => $q->where(function ($q) use ($search) {
                $q->where('barcode',     'like', "%{$search}%")
                  ->orWhere('internal_sn', 'like', "%{$search}%")
                  ->orWhere('external_sn', 'like', "%{$search}%")
                  ->orWhereHas('item', fn ($iq) => $iq->where('part_name', 'like', "%{$search}%")
                                                       ->orWhere('part_number', 'like', "%{$search}%"));
            }))
            ->select('id', 'item_id', 'current_location_id', 'internal_sn', 'external_sn', 'barcode', 'status', 'created_at');

        // ── Batches ──────────────────────────────────────────────────────
        $batchQ = InventoryBatch::with(['item:id,part_name,part_number', 'location:id,name'])
            ->when($search, fn ($q) => $q->where(function ($q) use ($search) {
                $q->where('barcode',     'like', "%{$search}%")
                  ->orWhere('internal_sn', 'like', "%{$search}%")
                  ->orWhereHas('item', fn ($iq) => $iq->where('part_name', 'like', "%{$search}%")
                                                       ->orWhere('part_number', 'like', "%{$search}%"));
            }))
            ->select('id', 'item_id', 'location_id', 'internal_sn', 'barcode', 'status', 'qty_initial', 'qty_available', 'created_at');

        // Totals (before type filter for overall count)
        $totalSerials = InventorySerial::count();
        $totalBatches = InventoryBatch::count();
        $recordsTotal = $totalSerials + $totalBatches;

        // Apply type filter
        if ($type === 'serial') {
            $rows = $serialQ->orderBy('created_at', $orderDir)->skip($start)->take($length)->get()
                ->map(fn ($s) => $this->mapSerial($s));
            $recordsFiltered = (clone $serialQ)->count();
        } elseif ($type === 'batch') {
            $rows = $batchQ->orderBy('created_at', $orderDir)->skip($start)->take($length)->get()
                ->map(fn ($b) => $this->mapBatch($b));
            $recordsFiltered = (clone $batchQ)->count();
        } else {
            // Merge: interleave both by created_at
            $filteredSerials = (clone $serialQ)->count();
            $filteredBatches = (clone $batchQ)->count();
            $recordsFiltered = $filteredSerials + $filteredBatches;

            $sRows = $serialQ->orderBy('created_at', $orderDir)->skip($start)->take($length)->get()
                ->map(fn ($s) => $this->mapSerial($s));
            $bRows = $batchQ->orderBy('created_at', $orderDir)->skip($start)->take($length)->get()
                ->map(fn ($b) => $this->mapBatch($b));

            $rows = $sRows->concat($bRows)
                ->sortBy('created_at', SORT_REGULAR, $orderDir === 'desc')
                ->take($length)
                ->values();
        }

        return response()->json([
            'draw'            => $draw,
            'recordsTotal'    => $recordsTotal,
            'recordsFiltered' => $recordsFiltered,
            'data'            => $rows,
        ]);
    }

    /**
     * Update a barcode.
     * PUT /inventory/barcodes/{type}/{id}
     */
    public function update(Request $request, string $type, int $id): JsonResponse|RedirectResponse
    {
        $data = $request->validate([
            'barcode' => 'nullable|string|max:100',
        ]);

        $barcode = $data['barcode'] ?: null;

        if ($type === 'serial') {
            $record = InventorySerial::findOrFail($id);
            if ($barcode && InventorySerial::where('barcode', $barcode)->where('id', '!=', $id)->exists()) {
                return response()->json(['error' => 'Barcode already in use by another serial.'], 422);
            }
            $record->update(['barcode' => $barcode]);
        } elseif ($type === 'batch') {
            $record = InventoryBatch::findOrFail($id);
            if ($barcode && InventoryBatch::where('barcode', $barcode)->where('id', '!=', $id)->exists()) {
                return response()->json(['error' => 'Barcode already in use by another batch.'], 422);
            }
            $record->update(['barcode' => $barcode]);
        } else {
            return response()->json(['error' => 'Invalid type.'], 400);
        }

        return response()->json(['success' => true, 'barcode' => $record->barcode]);
    }

    private function mapSerial(InventorySerial $s): array
    {
        return [
            'id'          => $s->id,
            'type'        => 'serial',
            'barcode'     => $s->barcode,
            'internal_sn' => $s->internal_sn,
            'external_sn' => $s->external_sn ?? null,
            'item'        => ['part_name' => $s->item?->part_name, 'part_number' => $s->item?->part_number],
            'location'    => $s->location?->name,
            'status'      => $s->status,
            'created_at'  => $s->created_at,
        ];
    }

    private function mapBatch(InventoryBatch $b): array
    {
        return [
            'id'            => $b->id,
            'type'          => 'batch',
            'barcode'       => $b->barcode,
            'internal_sn'   => $b->internal_sn,
            'external_sn'   => null,
            'item'          => ['part_name' => $b->item?->part_name, 'part_number' => $b->item?->part_number],
            'location'      => $b->location?->name,
            'status'        => $b->status,
            'qty_initial'   => $b->qty_initial,
            'qty_available' => $b->qty_available,
            'created_at'    => $b->created_at,
        ];
    }
}
