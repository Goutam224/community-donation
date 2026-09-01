<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Donation extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'household_id',
        'event_id',
        'amount',
        'pledged_amount',
        'paid_amount',
        'payment_status',
        'payment_method',
        'collected_by',
        'donated_at',
        'receipt_number',
        'notes',
        'status',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'pledged_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'donated_at' => 'datetime',
    ];

    protected $appends = [
        'remaining_amount',
        'payment_progress_percentage',
    ];

    /**
     * Remaining uncollected balance for this pledge.
     */
    public function getRemainingAmountAttribute(): float
    {
        $totalPledged = (float) ($this->pledged_amount > 0 ? $this->pledged_amount : $this->amount);
        $totalPaid = (float) $this->paid_amount;
        return max(0.0, round($totalPledged - $totalPaid, 2));
    }

    /**
     * Progress percentage of collection.
     */
    public function getPaymentProgressPercentageAttribute(): int
    {
        $totalPledged = (float) ($this->pledged_amount > 0 ? $this->pledged_amount : $this->amount);
        $totalPaid = (float) $this->paid_amount;
        if ($totalPledged <= 0) {
            return 100;
        }
        return (int) min(100, max(0, round(($totalPaid / $totalPledged) * 100)));
    }

    /**
     * Donation belongs to an organization.
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(
            Organization::class
        );
    }

    /**
     * Donation belongs to a household.
     */
    public function household(): BelongsTo
    {
        return $this->belongsTo(
            Household::class
        );
    }

    /**
     * Donation belongs to an event.
     */
    public function event(): BelongsTo
    {
        return $this->belongsTo(
            Event::class
        );
    }

    /**
     * Donation was collected by a user.
     */
    public function collector(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'collected_by'
        );
    }

    /**
     * Installment payments made towards this donation in chronological order.
     */
    public function payments(): HasMany
    {
        return $this->hasMany(DonationPayment::class)
            ->orderBy('is_initial', 'desc')
            ->orderBy('id', 'asc');
    }
}