<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpensePayment extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'expense_id',
        'amount',
        'is_advance',
        'payment_method',
        'paid_by',
        'payment_date',
        'reference_number',
        'notes',
        'receipt_images',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'is_advance' => 'boolean',
        'payment_date' => 'datetime',
        'receipt_images' => 'array',
    ];

    protected $appends = [
        'receipt_image_urls',
    ];

    /**
     * Get accessible URLs for attached payment receipt images.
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
     * Payment belongs to an expense.
     */
    public function expense(): BelongsTo
    {
        return $this->belongsTo(Expense::class);
    }

    /**
     * Payment belongs to an organization.
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * User who disbursed this installment payment.
     */
    public function payer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }
}
