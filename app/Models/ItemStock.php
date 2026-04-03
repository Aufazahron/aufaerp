<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ItemStock extends Model
{
    protected $fillable = [
        'item_id',
        'location_id',
        'qty',
    ];

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    /**
     * Increment or create stock record for an item at a location.
     */
    public static function addQty(int $itemId, int $locationId, int $qty): void
    {
        self::firstOrCreate(
            ['item_id' => $itemId, 'location_id' => $locationId],
            ['qty' => 0]
        )->increment('qty', $qty);
    }

    /**
     * Decrement stock record for an item at a location.
     */
    public static function removeQty(int $itemId, int $locationId, int $qty): void
    {
        $stock = self::where('item_id', $itemId)
            ->where('location_id', $locationId)
            ->first();

        if ($stock) {
            $stock->decrement('qty', $qty);
        }
    }
}
