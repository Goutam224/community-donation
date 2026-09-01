<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Organization extends Model
{
    protected $fillable = [
        'name',
        'type', // 'festival', 'dharmshala', 'sports_gym', 'temple_trust', 'gaushala', 'welfare_society', 'custom'
        'slug',
        'logo',
        'phone',
        'email',
        'address',
        'city',
        'state',
        'pincode',
        'status',
    ];

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function households(): HasMany
    {
        return $this->hasMany(Household::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(Event::class);
    }

    public function donations(): HasMany
    {
        return $this->hasMany(Donation::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    public function masterCategories(): HasMany
    {
        return $this->hasMany(MasterCategory::class);
    }

    public function cashHandovers(): HasMany
    {
        return $this->hasMany(CashHandover::class);
    }
}