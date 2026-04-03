<?php

use App\Http\Controllers\Inventory\AssetController;
use App\Http\Controllers\Inventory\BarcodeController;
use App\Http\Controllers\Inventory\DashboardController;
use App\Http\Controllers\Inventory\ItemCategoryController;
use App\Http\Controllers\Inventory\ItemController;
use App\Http\Controllers\Inventory\LocationController;
use App\Http\Controllers\Inventory\MovementController;
use App\Http\Controllers\Inventory\ReceivingController;
use App\Http\Controllers\Inventory\ScanController;
use App\Http\Controllers\Inventory\SerialController;
use App\Http\Controllers\Inventory\StockController;
use App\Http\Controllers\Inventory\TraceabilityController;
use App\Http\Controllers\Inventory\VendorController;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Features;

Route::inertia('/', 'welcome', [
    'canRegister' => Features::enabled(Features::registration()),
])->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    // ── Inventory Module ──────────────────────────────────────────────
    Route::prefix('inventory')->name('inventory.')->group(function () {
        // Dashboard
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

        // Items
        Route::get('items', [ItemController::class, 'index'])->name('items.index');
        Route::get('items/create', [ItemController::class, 'create'])->name('items.create');
        Route::post('items', [ItemController::class, 'store'])->name('items.store');
        Route::get('items/{item}/edit', [ItemController::class, 'edit'])->name('items.edit');
        Route::put('items/{item}', [ItemController::class, 'update'])->name('items.update');
        Route::delete('items/{item}', [ItemController::class, 'destroy'])->name('items.destroy');

        // Item Categories
        Route::get('item-categories', [ItemCategoryController::class, 'index'])->name('item-categories.index');
        Route::post('item-categories', [ItemCategoryController::class, 'store'])->name('item-categories.store');
        Route::put('item-categories/{itemCategory}', [ItemCategoryController::class, 'update'])->name('item-categories.update');
        Route::delete('item-categories/{itemCategory}', [ItemCategoryController::class, 'destroy'])->name('item-categories.destroy');

        // Vendors
        Route::get('vendors', [VendorController::class, 'index'])->name('vendors.index');
        Route::post('vendors', [VendorController::class, 'store'])->name('vendors.store');
        Route::put('vendors/{vendor}', [VendorController::class, 'update'])->name('vendors.update');
        Route::delete('vendors/{vendor}', [VendorController::class, 'destroy'])->name('vendors.destroy');

        // Locations
        Route::get('locations', [LocationController::class, 'index'])->name('locations.index');
        Route::post('locations', [LocationController::class, 'store'])->name('locations.store');
        Route::put('locations/{location}', [LocationController::class, 'update'])->name('locations.update');
        Route::delete('locations/{location}', [LocationController::class, 'destroy'])->name('locations.destroy');

        // Receiving
        Route::get('receiving', [ReceivingController::class, 'index'])->name('receiving.index');
        Route::get('receiving/create', [ReceivingController::class, 'create'])->name('receiving.create');
        Route::get('receiving/data', [ReceivingController::class, 'data'])->name('receiving.data');   // ← before {receiving}
        Route::post('receiving', [ReceivingController::class, 'store'])->name('receiving.store');
        Route::get('receiving/{receiving}', [ReceivingController::class, 'show'])->name('receiving.show');
        Route::post('receiving/{receiving}/confirm', [ReceivingController::class, 'confirm'])->name('receiving.confirm');
        // Draft inline-edit endpoints
        Route::patch('receiving/{receiving}/serials/{serial}', [ReceivingController::class, 'updateSerial'])->name('receiving.serials.update');
        Route::patch('receiving/{receiving}/batches/{batch}', [ReceivingController::class, 'updateBatch'])->name('receiving.batches.update');
        Route::patch('receiving/{receiving}/items/{receivingItem}/location', [ReceivingController::class, 'updateItemLocation'])->name('receiving.items.location');

        // Stock Overview + Drill-down
        Route::get('stocks/data', [StockController::class, 'data'])->name('stocks.data');   // ← before {item}
        Route::get('stocks', [StockController::class, 'index'])->name('stocks.index');
        Route::get('stocks/{item}', [StockController::class, 'show'])->name('stocks.show');

        // Items (data before {item})
        Route::get('items/data', [ItemController::class, 'data'])->name('items.data');       // ← before {item}/edit

        // Vendors
        Route::get('vendors/data', [VendorController::class, 'data'])->name('vendors.data');

        // Scan
        Route::get('scan', [ScanController::class, 'index'])->name('scan.index');
        Route::post('scan/lookup', [ScanController::class, 'lookup'])->name('scan.lookup');

        // Stock Movements
        Route::get('movements', [MovementController::class, 'index'])->name('movements.index');
        Route::post('movements', [MovementController::class, 'store'])->name('movements.store');

        // Traceability
        Route::get('traceability', [TraceabilityController::class, 'index'])->name('traceability.index');
        Route::get('traceability/lookup', [TraceabilityController::class, 'lookup'])->name('traceability.lookup');

        // Barcodes
        Route::get('barcodes/data', [BarcodeController::class, 'data'])->name('barcodes.data');
        Route::get('barcodes', [BarcodeController::class, 'index'])->name('barcodes.index');
        Route::put('barcodes/{type}/{id}', [BarcodeController::class, 'update'])->name('barcodes.update');

        // Inventory Serials
        Route::get('serials/data', [SerialController::class, 'data'])->name('serials.data');
        Route::get('serials', [SerialController::class, 'index'])->name('serials.index');
        Route::patch('serials/{serial}', [SerialController::class, 'update'])->name('serials.update');

        // Assets (non-consumable serials — tools/products)
        Route::get('assets/data', [AssetController::class, 'data'])->name('assets.data');
        Route::get('assets', [AssetController::class, 'index'])->name('assets.index');
        Route::post('assets/{serial}/checkout', [AssetController::class, 'checkout'])->name('assets.checkout');
        Route::post('assets/{serial}/checkin', [AssetController::class, 'checkin'])->name('assets.checkin');
        Route::patch('assets/{serial}/move', [AssetController::class, 'move'])->name('assets.move');
        Route::post('assets/{serial}/maintenance', [AssetController::class, 'maintenance'])->name('assets.maintenance');
        Route::post('assets/{serial}/repair-done', [AssetController::class, 'repairDone'])->name('assets.repair-done');
    });
});

require __DIR__ . '/settings.php';
