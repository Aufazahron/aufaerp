<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\Vendor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('inventory/vendors/index');
    }

    /**
     * Server-side DataTable JSON endpoint.
     * GET /inventory/vendors/data
     */
    public function data(Request $request): JsonResponse
    {
        $draw     = (int) $request->input('draw', 1);
        $start    = (int) $request->input('start', 0);
        $length   = (int) $request->input('length', 25);
        $search   = trim((string) $request->input('search', ''));
        $orderCol = $request->input('order_col', 'name');
        $orderDir = $request->input('order_dir', 'asc') === 'desc' ? 'desc' : 'asc';

        $allowed = ['code', 'name'];
        $column  = in_array($orderCol, $allowed) ? $orderCol : 'name';

        $base = Vendor::withCount('receivings')
            ->when($search, fn ($q) => $q->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('code', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            }));

        $recordsTotal    = Vendor::count();
        $recordsFiltered = (clone $base)->count();

        $rows = (clone $base)
            ->orderBy($column, $orderDir)
            ->offset($start)
            ->limit($length)
            ->get();

        $data = $rows->map(fn ($v) => [
            'id'               => $v->id,
            'code'             => $v->code,
            'name'             => $v->name,
            'contact_person'   => $v->contact_person,
            'email'            => $v->email,
            'phone'            => $v->phone,
            'address'          => $v->address,
            'is_active'        => $v->is_active,
            'receivings_count' => $v->receivings_count,
        ]);

        return response()->json([
            'draw'            => $draw,
            'recordsTotal'    => $recordsTotal,
            'recordsFiltered' => $recordsFiltered,
            'data'            => $data,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code'            => 'required|string|max:20|unique:vendors,code',
            'name'            => 'required|string|max:255',
            'contact_person'  => 'nullable|string|max:255',
            'email'           => 'nullable|email|max:255',
            'phone'           => 'nullable|string|max:30',
            'address'         => 'nullable|string',
            'is_active'       => 'boolean',
        ]);

        Vendor::create($data);

        return redirect()->route('inventory.vendors.index')
            ->with('success', 'Vendor created successfully.');
    }

    public function update(Request $request, Vendor $vendor): RedirectResponse
    {
        $data = $request->validate([
            'code'            => 'required|string|max:20|unique:vendors,code,' . $vendor->id,
            'name'            => 'required|string|max:255',
            'contact_person'  => 'nullable|string|max:255',
            'email'           => 'nullable|email|max:255',
            'phone'           => 'nullable|string|max:30',
            'address'         => 'nullable|string',
            'is_active'       => 'boolean',
        ]);

        $vendor->update($data);

        return redirect()->route('inventory.vendors.index')
            ->with('success', 'Vendor updated successfully.');
    }

    public function destroy(Vendor $vendor): RedirectResponse
    {
        if ($vendor->receivings()->exists()) {
            return back()->with('error', 'Cannot delete vendor with existing receivings.');
        }

        $vendor->delete();

        return redirect()->route('inventory.vendors.index')
            ->with('success', 'Vendor deleted.');
    }
}
