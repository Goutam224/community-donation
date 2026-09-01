<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DonationPayment extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'donation_id',
        'amount',
        'is_initial',
        'payment_method',
        'collected_by',
        'payment_date',
        'reference_number',
        'notes',
        'receipt_images',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'is_initial' => 'boolean',
        'payment_date' => 'datetime',
        'receipt_images' => 'array',
    ];

    protected $appends = [
        'receipt_image_urls',
    ];

    /**
     * Accessible URLs for attached receipt images.
     */
    public function getReceiptImageUrlsAttribute(): array
    {
        if (empty($this->receipt_images) || !is_array($this->receipt_images)) {
            return [];
        }

        return array_values(array_map(function ($path) {
            if (filter_var($path, FILTER_VALIDATE_URL)) {
                return $path;
            }
            return asset('storage/' . ltrim($path, '/'));
        }, $this->receipt_images));
    }

    /**
     * Belongs to a donation.
     */
    public function donation(): BelongsTo
    {
        return $this->belongsTo(Donation::class);
    }

    /**
     * Belongs to an organization.
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * Collector / volunteer who collected this installment payment.
     */
    public function collector(): BelongsTo
    {
        return $this->belongsTo(User::class, 'collected_by');
    }
}
