<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReceivingItem extends Model
{
    protected $fillable = [
        'receiving_id',
        'item_id',
        'qty',
        'location_id',
        'notes',
    ];

    public function receiving(): BelongsTo
    {
        return $this->belongsTo(Receiving::class);
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }


    public function inventoryBatches(): HasMany
    {
        return $this->hasMany(InventoryBatch::class);
    }

    public function inventorySerials(): HasMany
    {
        return $this->hasMany(InventorySerial::class);
    }
}
