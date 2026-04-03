<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\InventorySerial;
use App\Models\Item;
use App\Models\Receiving;
use App\Models\StockMovement;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $stats = [
            'total_items'       => Item::count(),
            'total_receivings'  => Receiving::count(),
            'open_receivings'   => Receiving::where('status', 'draft')->count(),
            'movements_today'   => StockMovement::whereDate('created_at', today())->count(),
            'total_batches'     => InventoryBatch::count(),
            'available_serials' => InventorySerial::where('status', 'in_stock')
                ->orWhere('status', 'available')->count(),
        ];

        $recent_movements = StockMovement::with(['item', 'fromLocation', 'toLocation', 'createdBy'])
            ->latest()
            ->limit(10)
            ->get();

        $recent_receivings = Receiving::with('vendor')
            ->latest()
            ->limit(5)
            ->get();

        $low_stock_items = DB::table('item_stocks')
            ->join('items', 'items.id', '=', 'item_stocks.item_id')
            ->join('locations', 'locations.id', '=', 'item_stocks.location_id')
            ->select('items.part_name', 'items.part_number', 'locations.name as location', 'item_stocks.qty')
            ->where('item_stocks.qty', '<=', 5)
            ->orderBy('item_stocks.qty')
            ->limit(10)
            ->get();

        return Inertia::render('inventory/dashboard', compact(
            'stats',
            'recent_movements',
            'recent_receivings',
            'low_stock_items',
        ));
    }
}
