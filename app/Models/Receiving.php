<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Receiving extends Model
{
    protected $fillable = [
        'receiving_number',
        'vendor_id',
        'invoice_number',
        'received_date',
        'status',
        'notes',
    ];

    protected $casts = [
        'received_date' => 'date',
    ];

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function receivingItems(): HasMany
    {
        return $this->hasMany(ReceivingItem::class);
    }

    /**
     * Auto-generate receiving number: GR-YYYYMM-NNNN
     */
    public static function generateNumber(): string
    {
        $prefix = 'GR-' . now()->format('Ym') . '-';
        $last = self::where('receiving_number', 'like', $prefix . '%')
            ->orderByDesc('receiving_number')
            ->value('receiving_number');

        $seq = $last ? (int) substr($last, -4) + 1 : 1;

        return $prefix . str_pad($seq, 4, '0', STR_PAD_LEFT);
    }
}
