<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\Location;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LocationController extends Controller
{
    public function index(): Response
    {
        // Load with parent + children + stock count
        $locations = Location::with(['parent', 'children'])
            ->withCount(['itemStocks as total_items' => fn ($q) => $q->where('qty', '>', 0)])
            ->orderByRaw('COALESCE(parent_id, id)')
            ->orderBy('name')
            ->get();

        // Root locations only (for parent selection dropdown)
        $roots = Location::whereNull('parent_id')
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'type']);

        return Inertia::render('inventory/locations/index', compact('locations', 'roots'));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'parent_id'   => 'nullable|exists:locations,id',
            'name'        => 'required|string|max:255',
            'type'        => 'required|in:warehouse,manufacturing,scrap,customer',
            'description' => 'nullable|string',
            'is_active'   => 'boolean',
        ]);

        Location::create($data);

        return redirect()->route('inventory.locations.index')
            ->with('success', 'Location created.');
    }

    public function update(Request $request, Location $location): RedirectResponse
    {
        $data = $request->validate([
            'parent_id'   => 'nullable|exists:locations,id',
            'name'        => 'required|string|max:255',
            'type'        => 'required|in:warehouse,manufacturing,scrap,customer',
            'description' => 'nullable|string',
            'is_active'   => 'boolean',
        ]);

        // Prevent self-reference
        if (isset($data['parent_id']) && $data['parent_id'] == $location->id) {
            return back()->with('error', 'A location cannot be its own parent.');
        }

        $location->update($data);

        return redirect()->route('inventory.locations.index')
            ->with('success', 'Location updated.');
    }

    public function destroy(Location $location): RedirectResponse
    {
        if ($location->itemStocks()->where('qty', '>', 0)->exists()) {
            return back()->with('error', 'Cannot delete location with active stock.');
        }

        if ($location->children()->exists()) {
            return back()->with('error', 'Cannot delete location with child locations. Remove children first.');
        }

        $location->delete();

        return redirect()->route('inventory.locations.index')
            ->with('success', 'Location deleted.');
    }
}
