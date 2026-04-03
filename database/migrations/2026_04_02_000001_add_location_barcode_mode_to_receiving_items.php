<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Add location + barcode_mode to receiving_items
        Schema::table('receiving_items', function (Blueprint $table) {
            $table->foreignId('location_id')
                  ->nullable()
                  ->after('qty')
                  ->constrained('locations')
                  ->nullOnDelete();

            // 'null' = no barcode, 'auto' = system-generated, 'assign' = manual
            $table->enum('barcode_mode', ['null', 'auto', 'assign'])
                  ->default('null')
                  ->after('location_id');
        });

        // Make barcode nullable on receiving_serials (to support 'null' mode)
        Schema::table('receiving_serials', function (Blueprint $table) {
            $table->string('barcode', 50)->nullable()->change();
        });

        // Make barcode nullable on inventory_batches
        Schema::table('inventory_batches', function (Blueprint $table) {
            $table->string('barcode', 50)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('receiving_items', function (Blueprint $table) {
            $table->dropForeign(['location_id']);
            $table->dropColumn(['location_id', 'barcode_mode']);
        });

        Schema::table('receiving_serials', function (Blueprint $table) {
            $table->string('barcode', 50)->nullable(false)->change();
        });

        Schema::table('inventory_batches', function (Blueprint $table) {
            $table->string('barcode', 50)->nullable(false)->change();
        });
    }
};
