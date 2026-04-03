<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InventorySerial extends Model
{
    protected $fillable = [
        'item_id',
        'receiving_item_id',
        'internal_sn',
        'external_sn',
        'barcode',
        'current_location_id',
        'status',
        'notes',
    ];

    // ── Relationships ──────────────────────────────────────────────────

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function receivingItem(): BelongsTo
    {
        return $this->belongsTo(ReceivingItem::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class, 'current_location_id');
    }

    public function assetLogs(): HasMany
    {
        return $this->hasMany(AssetLog::class, 'serial_id')->latest();
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class, 'source_id')
            ->where('source_type', 'serial');
    }

    // ── Status Helpers ─────────────────────────────────────────────────

    public function isConsumable(): bool
    {
        return (bool) $this->item?->is_consumable;
    }

    public static function consumableStatuses(): array
    {
        return ['in_stock', 'consumed', 'scrapped'];
    }

    public static function assetStatuses(): array
    {
        return ['available', 'in_use', 'maintenance', 'broken'];
    }

    public function initialStatus(): string
    {
        return $this->isConsumable() ? 'in_stock' : 'available';
    }

    // ── SN Generation ─────────────────────────────────────────────────

    /**
     * Generate unique internal SN: [CATCODE]-[YYYYMM]-[NNNN]
     */
    public static function generateInternalSn(string $categoryCode): string
    {
        $prefix = strtoupper($categoryCode) . '-' . now()->format('Ym') . '-';
        $last   = self::where('internal_sn', 'like', $prefix . '%')
            ->orderByDesc('internal_sn')
            ->value('internal_sn');

        $seq = $last ? (int) substr($last, -4) + 1 : 1;

        return $prefix . str_pad($seq, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Generate unique barcode: BC-[YmdHis]-[XXXX]
     */
    public static function generateBarcode(): string
    {
        do {
            $bc = 'BC-' . now()->format('YmdHis') . '-' . str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT);
        } while (self::where('barcode', $bc)->exists());

        return $bc;
    }
}
