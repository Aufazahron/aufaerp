<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Vendors
        Schema::create('vendors', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name');
            $table->string('contact_person')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();
            $table->text('address')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 2. Item Categories
        Schema::create('item_categories', function (Blueprint $table) {
            $table->id();
            $table->string('code', 10)->unique(); // e.g. MCU, SEN, PWR
            $table->string('name');
            $table->string('description')->nullable();
            $table->timestamps();
        });

        // 3. Units of Measure
        Schema::create('uoms', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50);   // e.g. Piece, Meter, Kilogram
            $table->string('symbol', 10); // e.g. pcs, m, kg
            $table->timestamps();
        });

        // 4. Locations
        Schema::create('locations', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->enum('type', ['warehouse', 'manufacturing', 'scrap', 'customer'])->default('warehouse');
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 5. Items (Item Master)
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_category_id')->constrained('item_categories')->restrictOnDelete();
            $table->foreignId('uom_id')->constrained('uoms')->restrictOnDelete();
            $table->string('part_name');
            $table->string('part_number', 30)->unique(); // [CAT]-[FAM]-[NNNN]
            $table->boolean('is_serialized')->default(true);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 6. Receivings (vendor invoices)
        Schema::create('receivings', function (Blueprint $table) {
            $table->id();
            $table->string('receiving_number', 30)->unique(); // GR-YYYYMM-NNNN
            $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
            $table->string('invoice_number')->nullable();
            $table->date('received_date');
            $table->enum('status', ['draft', 'confirmed', 'cancelled'])->default('draft');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 7. Receiving Items (line items per receiving)
        Schema::create('receiving_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('receiving_id')->constrained('receivings')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('items')->restrictOnDelete();
            $table->unsignedInteger('qty');
            $table->timestamps();
        });

        // 8. Receiving Serials (for serialized items)
        Schema::create('receiving_serials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('receiving_item_id')->constrained('receiving_items')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('items')->restrictOnDelete();
            $table->string('internal_sn', 50)->unique(); // [CAT]-[YYYYMM]-[NNNN]
            $table->string('external_sn', 100)->nullable();
            $table->string('barcode', 50)->unique();
            $table->foreignId('location_id')->nullable()->constrained('locations')->nullOnDelete();
            $table->enum('status', ['available', 'used', 'scrap'])->default('available');
            $table->timestamps();
        });

        // 9. Inventory Batches (for non-serialized / batch items)
        Schema::create('inventory_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('receiving_item_id')->constrained('receiving_items')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('items')->restrictOnDelete();
            $table->string('internal_sn', 50)->unique(); // BCH-[YYYYMM]-[NNNN]
            $table->string('barcode', 50)->unique();
            $table->foreignId('location_id')->nullable()->constrained('locations')->nullOnDelete();
            $table->unsignedInteger('qty_initial');
            $table->unsignedInteger('qty_available');
            $table->enum('status', ['available', 'depleted', 'scrap'])->default('available');
            $table->timestamps();
        });

        // 10. Item Stocks (aggregate qty per item per location)
        Schema::create('item_stocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->foreignId('location_id')->constrained('locations')->cascadeOnDelete();
            $table->unsignedInteger('qty')->default(0);
            $table->timestamps();

            $table->unique(['item_id', 'location_id']);
        });

        // 11. Stock Movements (immutable audit log)
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('items')->restrictOnDelete();
            $table->enum('source_type', ['serial', 'batch']);
            $table->unsignedBigInteger('source_id'); // receiving_serial.id or inventory_batch.id
            $table->foreignId('from_location_id')->nullable()->constrained('locations')->nullOnDelete();
            $table->foreignId('to_location_id')->nullable()->constrained('locations')->nullOnDelete();
            $table->unsignedInteger('qty')->default(1);
            $table->enum('movement_type', ['receiving', 'transfer', 'usage', 'scrap']);
            $table->string('reference_type')->nullable(); // e.g. App\Models\Receiving
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('item_stocks');
        Schema::dropIfExists('inventory_batches');
        Schema::dropIfExists('receiving_serials');
        Schema::dropIfExists('receiving_items');
        Schema::dropIfExists('receivings');
        Schema::dropIfExists('items');
        Schema::dropIfExists('locations');
        Schema::dropIfExists('uoms');
        Schema::dropIfExists('item_categories');
        Schema::dropIfExists('vendors');
    }
};
