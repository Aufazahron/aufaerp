<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\ItemCategory;
use App\Models\Uom;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ItemController extends Controller
{
    public function index(): Response
    {
        $categories = ItemCategory::orderBy('code')->get(['id', 'code', 'name']);
        return Inertia::render('inventory/items/index', compact('categories'));
    }

    /**
     * Server-side DataTable JSON endpoint.
     * GET /inventory/items/data
     */
    public function data(Request $request): JsonResponse
    {
        $draw     = (int) $request->input('draw', 1);
        $start    = (int) $request->input('start', 0);
        $length   = (int) $request->input('length', 25);
        $search   = trim((string) $request->input('search', ''));
        $orderCol = $request->input('order_col', 'part_number');
        $orderDir = $request->input('order_dir', 'asc') === 'desc' ? 'desc' : 'asc';
        $category = $request->input('category', '');
        $type     = $request->input('type', '');

        $allowed = ['part_number', 'part_name'];
        $column  = in_array($orderCol, $allowed) ? $orderCol : 'part_number';

        $base = Item::with(['category', 'uom'])
            ->when($search, fn ($q) => $q->where(function ($q) use ($search) {
                $q->where('part_name',   'like', "%{$search}%")
                  ->orWhere('part_number', 'like', "%{$search}%");
            }))
            ->when($category, fn ($q) => $q->where('item_category_id', $category))
            ->when($type,     fn ($q) => $q->where('type', $type));

        $recordsTotal    = Item::count();
        $recordsFiltered = (clone $base)->count();

        $items = (clone $base)
            ->orderBy($column, $orderDir)
            ->offset($start)
            ->limit($length)
            ->get();

        $data = $items->map(fn ($item) => [
            'id'            => $item->id,
            'part_number'   => $item->part_number,
            'part_name'     => $item->part_name,
            'type'          => $item->type,
            'is_serialized' => $item->is_serialized,
            'is_consumable' => $item->is_consumable,
            'category'      => ['code' => $item->category?->code, 'name' => $item->category?->name],
            'uom'           => ['symbol' => $item->uom?->symbol],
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
        $categories = ItemCategory::orderBy('code')->get(['id', 'code', 'name']);
        $uoms       = Uom::orderBy('name')->get(['id', 'name', 'symbol']);
        return Inertia::render('inventory/items/create', compact('categories', 'uoms'));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'item_category_id' => 'required|exists:item_categories,id',
            'uom_id'           => 'required|exists:uoms,id',
            'part_name'        => 'required|string|max:255',
            'part_number'      => ['required', 'string', 'max:30', 'unique:items,part_number', 'regex:/^[A-Z0-9]+-[A-Z0-9]+-\d{4}$/'],
            'type'             => 'required|in:part,product,tool',
            'is_serialized'    => 'required|boolean',
            'is_consumable'    => 'required|boolean',
            'description'      => 'nullable|string',
        ]);
        Item::create($data);
        return redirect()->route('inventory.items.index')->with('success', 'Item created.');
    }

    public function edit(Item $item): Response
    {
        $item->load(['category', 'uom']);
        $categories = ItemCategory::orderBy('code')->get(['id', 'code', 'name']);
        $uoms       = Uom::orderBy('name')->get(['id', 'name', 'symbol']);
        return Inertia::render('inventory/items/edit', compact('item', 'categories', 'uoms'));
    }

    public function update(Request $request, Item $item): RedirectResponse
    {
        $data = $request->validate([
            'item_category_id' => 'required|exists:item_categories,id',
            'uom_id'           => 'required|exists:uoms,id',
            'part_name'        => 'required|string|max:255',
            'part_number'      => ['required', 'string', 'max:30', 'unique:items,part_number,' . $item->id, 'regex:/^[A-Z0-9]+-[A-Z0-9]+-\d{4}$/'],
            'type'             => 'required|in:part,product,tool',
            'is_serialized'    => 'required|boolean',
            'is_consumable'    => 'required|boolean',
            'description'      => 'nullable|string',
        ]);
        $item->update($data);
        return redirect()->route('inventory.items.index')->with('success', 'Item updated.');
    }

    public function destroy(Item $item): RedirectResponse
    {
        if ($item->receivingItems()->exists()) {
            return back()->with('error', 'Cannot delete item with receiving history.');
        }
        $item->delete();
        return redirect()->route('inventory.items.index')->with('success', 'Item deleted.');
    }
}
