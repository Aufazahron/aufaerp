<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class StockMovement extends Model
{
    protected $fillable = [
        'item_id',
        'source_type',
        'source_id',
        'from_location_id',
        'to_location_id',
        'qty',
        'movement_type',
        'reference_type',
        'reference_id',
        'notes',
        'created_by',
    ];

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function fromLocation(): BelongsTo
    {
        return $this->belongsTo(Location::class, 'from_location_id');
    }

    public function toLocation(): BelongsTo
    {
        return $this->belongsTo(Location::class, 'to_location_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Resolve the source (InventorySerial or InventoryBatch).
     */
    public function getSourceAttribute(): ?Model
    {
        return match ($this->source_type) {
            'serial' => InventorySerial::find($this->source_id),
            'batch'  => InventoryBatch::find($this->source_id),
            default  => null,
        };
    }

    /**
     * Resolve the reference model (Receiving, etc.)
     */
    public function getReferencAttribute(): ?Model
    {
        if ($this->reference_type && $this->reference_id) {
            return $this->reference_type::find($this->reference_id);
        }

        return null;
    }
}
