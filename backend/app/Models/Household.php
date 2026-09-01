<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Household extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'organization_id',
        'house_number',
        'name',
        'mobile',
        'alternate_mobile',
        'address',
        'area',
        'city',
        'state',
        'pincode',
        'notes',
        'status',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function donations(): HasMany
    {
        return $this->hasMany(Donation::class);
    }
}