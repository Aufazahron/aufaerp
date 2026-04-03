<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReceivingSerial extends Model
{
    protected $fillable = [
        'receiving_item_id',
        'item_id',
        'internal_sn',
        'external_sn',
        'barcode',
        'location_id',
        'status',
    ];

    public function receivingItem(): BelongsTo
    {
        return $this->belongsTo(ReceivingItem::class);
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class, 'source_id')
            ->where('source_type', 'serial');
    }

    /**
     * Auto-generate internal SN: [CATCODE]-[YYYYMM]-[NNNN]
     */
    public static function generateInternalSn(string $categoryCode): string
    {
        $prefix = strtoupper($categoryCode) . '-' . now()->format('Ym') . '-';
        $last = self::where('internal_sn', 'like', $prefix . '%')
            ->orderByDesc('internal_sn')
            ->value('internal_sn');

        $seq = $last ? (int) substr($last, -4) + 1 : 1;

        return $prefix . str_pad($seq, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Auto-generate barcode: BC-[timestamp]-[rand]
     */
    public static function generateBarcode(): string
    {
        do {
            $barcode = 'BC-' . now()->format('YmdHis') . '-' . str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT);
        } while (
            self::where('barcode', $barcode)->exists() ||
            InventoryBatch::where('barcode', $barcode)->exists()
        );

        return $barcode;
    }
}
