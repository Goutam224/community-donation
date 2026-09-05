<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'name',
        'type',
        'description',
        'start_date',
        'end_date',
        'target_amount',
        'status',
        'created_by',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'target_amount' => 'decimal:2',
    ];

    /**
     * Event belongs to an organization.
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(
            Organization::class
        );
    }

    /**
     * Event was created by a user.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'created_by'
        );
    }

    public function donations(): HasMany
{
    return $this->hasMany(
        Donation::class
    );
}

    public function expenses(): HasMany
    {
        return $this->hasMany(
            Expense::class
        );
    }

    /**
     * Get dynamic status based on start_date and end_date.
     */
    public function getStatusAttribute($value): string
    {
        if ($value === 'cancelled') {
            return 'cancelled';
        }

        $today = now()->toDateString();
        $startDate = $this->start_date ? $this->start_date->toDateString() : null;
        $endDate = $this->end_date ? $this->end_date->toDateString() : null;

        if ($endDate && $today > $endDate) {
            return 'completed';
        }

        if ($startDate && $today >= $startDate) {
            return 'active';
        }

        if ($startDate && $today < $startDate) {
            return 'draft';
        }

        return $value ?: 'active';
    }
}