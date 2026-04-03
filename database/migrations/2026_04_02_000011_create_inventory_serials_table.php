<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inventory_serials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('items')->restrictOnDelete();
            $table->foreignId('receiving_item_id')->nullable()->constrained('receiving_items')->nullOnDelete();
            $table->string('internal_sn', 60)->unique();
            $table->string('external_sn', 100)->nullable();
            $table->string('barcode', 100)->nullable()->unique();
            $table->foreignId('current_location_id')->nullable()->constrained('locations')->nullOnDelete();
            // Consumable statuses:     in_stock | consumed | scrapped
            // Non-consumable statuses: available | in_use | maintenance | broken
            $table->string('status', 20)->default('in_stock');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['item_id', 'status']);
            $table->index('current_location_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_serials');
    }
};
