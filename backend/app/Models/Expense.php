<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Expense extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'event_id',
        'category',
        'vendor_name',
        'description',
        'total_amount',
        'paid_amount',
        'amount',
        'payment_method',
        'payment_status',
        'paid_by',
        'expense_date',
        'reference_number',
        'notes',
        'receipt_images',
        'status',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'amount' => 'decimal:2',
        'expense_date' => 'datetime',
        'receipt_images' => 'array',
    ];

    protected $appends = [
        'remaining_amount',
        'payment_progress_percentage',
        'receipt_image_urls',
    ];

    /**
     * Remaining unpaid balance for this expense.
     */
    public function getRemainingAmountAttribute(): float
    {
        $total = (float) ($this->total_amount > 0 ? $this->total_amount : $this->amount);
        $paid = (float) ($this->paid_amount > 0 ? $this->paid_amount : $this->amount);
        return max(0.0, round($total - $paid, 2));
    }

    /**
     * Percentage of total budget paid so far.
     */
    public function getPaymentProgressPercentageAttribute(): float
    {
        $total = (float) ($this->total_amount > 0 ? $this->total_amount : $this->amount);
        if ($total <= 0) {
            return 100.0;
        }
        $paid = (float) ($this->paid_amount > 0 ? $this->paid_amount : 0);
        return min(100.0, round(($paid / $total) * 100, 1));
    }

    /**
     * Get accessible URLs for attached receipt images.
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
     * Multi-installment payments made towards this expense in chronological order.
     */
    public function payments(): HasMany
    {
        return $this->hasMany(ExpensePayment::class)
            ->orderBy('payment_date', 'asc')
            ->orderBy('id', 'asc');
    }

    /**
     * Expense belongs to an organization.
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * Expense belongs to an event.
     */
    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    /**
     * Primary payer / creator.
     */
    public function payer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }
}
