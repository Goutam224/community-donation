<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MasterCategory extends Model
{
    use HasFactory;

    protected $fillable = [
        'organization_id',
        'type',
        'key',
        'name_en',
        'name_hi',
        'icon',
        'color',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function scopeForType($query, string $type)
    {
        return $query->where('type', $type);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForOrganization($query, $orgId)
    {
        return $query->where(function ($q) use ($orgId) {
            $q->where('organization_id', $orgId)
              ->orWhereNull('organization_id');
        });
    }

    /**
     * Default seed templates
     */
    public static function getDefaultSeeds(?int $orgId = null): array
    {
        return [
            // Event Types
            ['type' => 'event_type', 'key' => 'festival', 'name_en' => 'Festival & Cultural', 'name_hi' => 'उत्सव व सांस्कृतिक', 'sort_order' => 1],
            ['type' => 'event_type', 'key' => 'social', 'name_en' => 'Social Welfare & Charity', 'name_hi' => 'सामाजिक कल्याण व सेवा', 'sort_order' => 2],
            ['type' => 'event_type', 'key' => 'religious', 'name_en' => 'Religious & Spiritual', 'name_hi' => 'धार्मिक व आध्यात्मिक', 'sort_order' => 3],
            ['type' => 'event_type', 'key' => 'sports', 'name_en' => 'Sports & Youth Club', 'name_hi' => 'खेलकूद व युवा क्लब', 'sort_order' => 4],
            ['type' => 'event_type', 'key' => 'dharmshala', 'name_en' => 'Dharmshala & Bhavan Trust', 'name_hi' => 'धर्मशाला व समाज भवन', 'sort_order' => 5],
            ['type' => 'event_type', 'key' => 'maintenance', 'name_en' => 'Development & Maintenance', 'name_hi' => 'विकास व रखरखाव', 'sort_order' => 6],
            ['type' => 'event_type', 'key' => 'other', 'name_en' => 'Miscellaneous / Other', 'name_hi' => 'विविध / अन्य', 'sort_order' => 7],

            // Expense Categories
            ['type' => 'expense_category', 'key' => 'logistics', 'name_en' => 'Logistics & Sound / DJ Setup', 'name_hi' => 'ध्वनि (डीजे), साउंड व व्यवस्था', 'sort_order' => 1],
            ['type' => 'expense_category', 'key' => 'food', 'name_en' => 'Prasadam / Food & Catering', 'name_hi' => 'महाप्रसादी, भोजन व केटरिंग', 'sort_order' => 2],
            ['type' => 'expense_category', 'key' => 'decoration', 'name_en' => 'Decoration, Tent & Lighting', 'name_hi' => 'सजावट, टेंट व लाइट व्यवस्था', 'sort_order' => 3],
            ['type' => 'expense_category', 'key' => 'maintenance', 'name_en' => 'Sanitation & Maintenance', 'name_hi' => 'सफाई व रखरखाव', 'sort_order' => 4],
            ['type' => 'expense_category', 'key' => 'printing', 'name_en' => 'Printing & Publicity', 'name_hi' => 'मुद्रण व प्रचार', 'sort_order' => 5],
            ['type' => 'expense_category', 'key' => 'equipment', 'name_en' => 'Equipment & Assets', 'name_hi' => 'सामग्री व उपकरण', 'sort_order' => 6],
            ['type' => 'expense_category', 'key' => 'honorarium', 'name_en' => 'Honorarium & Artist Fees', 'name_hi' => 'मानदेय व कलाकार शुल्क', 'sort_order' => 7],
            ['type' => 'expense_category', 'key' => 'other', 'name_en' => 'Miscellaneous / Other', 'name_hi' => 'विविध / अन्य', 'sort_order' => 8],

            // Expense Causes
            ['type' => 'expense_cause', 'key' => 'utsav_setup', 'name_en' => 'Utsav & Pandal Setup', 'name_hi' => 'उत्सव व पांडाल तैयारी', 'sort_order' => 1],
            ['type' => 'expense_cause', 'key' => 'prasad_bhandara', 'name_en' => 'Prasad & Food Distribution', 'name_hi' => 'प्रसाद व भंडारा वितरण', 'sort_order' => 2],
            ['type' => 'expense_cause', 'key' => 'guest_welcome', 'name_en' => 'Guest & Artist Welcome', 'name_hi' => 'अतिथि व कलाकार सत्कार', 'sort_order' => 3],
            ['type' => 'expense_cause', 'key' => 'building_repair', 'name_en' => 'Hall & Room Repair', 'name_hi' => 'भवन व कमरा मरम्मत', 'sort_order' => 4],
            ['type' => 'expense_cause', 'key' => 'power_generator', 'name_en' => 'Power & Generator Fuel', 'name_hi' => 'बिजली बिल व जनरेटर ईंधन', 'sort_order' => 5],
            ['type' => 'expense_cause', 'key' => 'daily_upkeep', 'name_en' => 'Regular Upkeep & Cleanliness', 'name_hi' => 'नियमित रखरखाव व स्वच्छता', 'sort_order' => 6],
        ];
    }
}

