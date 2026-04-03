<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Only drop after running: php artisan inventory:migrate-serials
        Schema::dropIfExists('receiving_serials');
    }

    public function down(): void
    {
        // Cannot restore — data is in inventory_serials
    }
};
