<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('asset_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('serial_id')->constrained('inventory_serials')->cascadeOnDelete();
            $table->enum('action', ['check_out', 'check_in', 'move', 'maintenance', 'repair_done', 'scrapped']);
            $table->foreignId('from_location_id')->nullable()->constrained('locations')->nullOnDelete();
            $table->foreignId('to_location_id')->nullable()->constrained('locations')->nullOnDelete();
            $table->foreignId('performed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reference_type')->nullable();   // e.g. 'MO', 'Project'
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('serial_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asset_logs');
    }
};
