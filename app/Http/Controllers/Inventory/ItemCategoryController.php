<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\ItemCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ItemCategoryController extends Controller
{
    public function index(): Response
    {
        $categories = ItemCategory::withCount('items')
            ->orderBy('code')
            ->get();

        return Inertia::render('inventory/item-categories/index', compact('categories'));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code'        => 'required|string|max:10|unique:item_categories,code|uppercase',
            'name'        => 'required|string|max:255',
            'description' => 'nullable|string',
        ]);

        ItemCategory::create($data);

        return redirect()->route('inventory.item-categories.index')
            ->with('success', 'Category created.');
    }

    public function update(Request $request, ItemCategory $itemCategory): RedirectResponse
    {
        $data = $request->validate([
            'code'        => 'required|string|max:10|unique:item_categories,code,' . $itemCategory->id,
            'name'        => 'required|string|max:255',
            'description' => 'nullable|string',
        ]);

        $itemCategory->update($data);

        return redirect()->route('inventory.item-categories.index')
            ->with('success', 'Category updated.');
    }

    public function destroy(ItemCategory $itemCategory): RedirectResponse
    {
        if ($itemCategory->items()->exists()) {
            return back()->with('error', 'Cannot delete category with existing items.');
        }

        $itemCategory->delete();

        return redirect()->route('inventory.item-categories.index')
            ->with('success', 'Category deleted.');
    }
}
