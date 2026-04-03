<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\AssetLog;
use App\Models\InventorySerial;
use App\Models\Location;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AssetController extends Controller
{
    /**
     * Assets page — shows all non-consumable serials.
     * GET /inventory/assets
     */
    public function index(): Response
    {
        $locations = Location::where('is_active', true)->orderBy('name')->get(['id', 'name', 'type']);
        return Inertia::render('inventory/assets/index', compact('locations'));
    }

    /**
     * Server-side DataTable JSON for assets.
     * GET /inventory/assets/data
     */
    public function data(Request $request): JsonResponse
    {
        $draw     = (int) $request->input('draw', 1);
        $start    = (int) $request->input('start', 0);
        $length   = (int) $request->input('length', 25);
        $search   = trim((string) $request->input('search', ''));
        $orderDir = $request->input('order_dir', 'desc') === 'asc' ? 'asc' : 'desc';
        $status   = $request->input('status', '');

        $base = InventorySerial::with([
            'item:id,part_name,part_number,type',
            'location:id,name',
        ])
        ->whereHas('item', fn ($q) => $q->where('is_consumable', false))
        ->when($search, fn ($q) => $q->where(function ($q) use ($search) {
            $q->where('internal_sn', 'like', "%{$search}%")
              ->orWhere('external_sn', 'like', "%{$search}%")
              ->orWhereHas('item', fn ($iq) => $iq
                  ->where('part_name',   'like', "%{$search}%")
                  ->orWhere('part_number', 'like', "%{$search}%"));
        }))
        ->when($status, fn ($q) => $q->where('status', $status));

        $recordsTotal    = InventorySerial::whereHas('item', fn ($q) => $q->where('is_consumable', false))->count();
        $recordsFiltered = (clone $base)->count();

        // Summary counts
        $summary = InventorySerial::whereHas('item', fn ($q) => $q->where('is_consumable', false))
            ->selectRaw('status, count(*) as cnt')
            ->groupBy('status')
            ->pluck('cnt', 'status');

        $rows = (clone $base)
            ->orderBy('created_at', $orderDir)
            ->offset($start)
            ->limit($length)
            ->get()
            ->map(fn ($s) => [
                'id'          => $s->id,
                'internal_sn' => $s->internal_sn,
                'external_sn' => $s->external_sn,
                'status'      => $s->status,
                'location'    => $s->location ? ['id' => $s->location->id, 'name' => $s->location->name] : null,
                'item'        => [
                    'id'          => $s->item?->id,
                    'part_name'   => $s->item?->part_name,
                    'part_number' => $s->item?->part_number,
                    'type'        => $s->item?->type,
                ],
                'created_at'  => $s->created_at,
            ]);

        return response()->json([
            'draw'            => $draw,
            'recordsTotal'    => $recordsTotal,
            'recordsFiltered' => $recordsFiltered,
            'data'            => $rows,
            'summary'         => $summary,
        ]);
    }

    /**
     * Check out an asset (status → in_use).
     * POST /inventory/assets/{serial}/checkout
     */
    public function checkout(Request $request, InventorySerial $serial): JsonResponse
    {
        $this->assertNonConsumable($serial);
        abort_if($serial->status !== 'available', 422, 'Asset must be available to check out.');

        $data = $request->validate([
            'location_id' => 'nullable|exists:locations,id',
            'notes'       => 'nullable|string|max:500',
        ]);

        $fromLoc = $serial->current_location_id;
        $toLoc   = $data['location_id'] ?? $fromLoc;

        $serial->update(['status' => 'in_use', 'current_location_id' => $toLoc]);

        AssetLog::create([
            'serial_id'        => $serial->id,
            'action'           => 'check_out',
            'from_location_id' => $fromLoc,
            'to_location_id'   => $toLoc,
            'performed_by'     => auth()->id(),
            'notes'            => $data['notes'] ?? null,
        ]);

        return response()->json(['serial' => $serial->fresh(['item', 'location'])]);
    }

    /**
     * Check in an asset (status → available).
     * POST /inventory/assets/{serial}/checkin
     */
    public function checkin(Request $request, InventorySerial $serial): JsonResponse
    {
        $this->assertNonConsumable($serial);
        abort_if($serial->status !== 'in_use', 422, 'Asset must be in use to check in.');

        $data = $request->validate([
            'location_id' => 'nullable|exists:locations,id',
            'notes'       => 'nullable|string|max:500',
        ]);

        $fromLoc = $serial->current_location_id;
        $toLoc   = $data['location_id'] ?? $fromLoc;

        $serial->update(['status' => 'available', 'current_location_id' => $toLoc]);

        AssetLog::create([
            'serial_id'        => $serial->id,
            'action'           => 'check_in',
            'from_location_id' => $fromLoc,
            'to_location_id'   => $toLoc,
            'performed_by'     => auth()->id(),
            'notes'            => $data['notes'] ?? null,
        ]);

        return response()->json(['serial' => $serial->fresh(['item', 'location'])]);
    }

    /**
     * Move asset to a different location (status unchanged).
     * PATCH /inventory/assets/{serial}/move
     */
    public function move(Request $request, InventorySerial $serial): JsonResponse
    {
        $this->assertNonConsumable($serial);

        $data = $request->validate([
            'location_id' => 'required|exists:locations,id',
            'notes'       => 'nullable|string|max:500',
        ]);

        $fromLoc = $serial->current_location_id;
        $serial->update(['current_location_id' => $data['location_id']]);

        AssetLog::create([
            'serial_id'        => $serial->id,
            'action'           => 'move',
            'from_location_id' => $fromLoc,
            'to_location_id'   => $data['location_id'],
            'performed_by'     => auth()->id(),
            'notes'            => $data['notes'] ?? null,
        ]);

        return response()->json(['serial' => $serial->fresh(['item', 'location'])]);
    }

    /**
     * Send asset to maintenance.
     * POST /inventory/assets/{serial}/maintenance
     */
    public function maintenance(Request $request, InventorySerial $serial): JsonResponse
    {
        $this->assertNonConsumable($serial);
        abort_if(in_array($serial->status, ['maintenance', 'broken']), 422, 'Asset already in maintenance/broken state.');

        $data = $request->validate([
            'notes' => 'nullable|string|max:500',
        ]);

        $serial->update(['status' => 'maintenance']);

        AssetLog::create([
            'serial_id'        => $serial->id,
            'action'           => 'maintenance',
            'from_location_id' => $serial->current_location_id,
            'to_location_id'   => $serial->current_location_id,
            'performed_by'     => auth()->id(),
            'notes'            => $data['notes'] ?? null,
        ]);

        return response()->json(['serial' => $serial->fresh(['item', 'location'])]);
    }

    /**
     * Mark repair done (maintenance/broken → available).
     * POST /inventory/assets/{serial}/repair-done
     */
    public function repairDone(Request $request, InventorySerial $serial): JsonResponse
    {
        $this->assertNonConsumable($serial);
        abort_if(!in_array($serial->status, ['maintenance', 'broken']), 422, 'Asset must be in maintenance or broken state.');

        $data = $request->validate([
            'location_id' => 'nullable|exists:locations,id',
            'notes'       => 'nullable|string|max:500',
        ]);

        $toLoc = $data['location_id'] ?? $serial->current_location_id;
        $serial->update(['status' => 'available', 'current_location_id' => $toLoc]);

        AssetLog::create([
            'serial_id'        => $serial->id,
            'action'           => 'repair_done',
            'from_location_id' => $serial->current_location_id,
            'to_location_id'   => $toLoc,
            'performed_by'     => auth()->id(),
            'notes'            => $data['notes'] ?? null,
        ]);

        return response()->json(['serial' => $serial->fresh(['item', 'location'])]);
    }

    private function assertNonConsumable(InventorySerial $serial): void
    {
        $serial->load('item');
        abort_if($serial->item?->is_consumable, 422, 'Operation not valid for consumable items.');
    }
}
