<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Complete catalogue of system permissions.
     */
    public const PERMISSIONS_CATALOGUE = [
        'donations' => [
            'key' => 'donations',
            'title_en' => 'Donations & Receipts',
            'title_hi' => 'चंदा व रसीदें',
            'permissions' => [
                'donations.view' => ['en' => 'View Donations & Receipts', 'hi' => 'चंदा रसीदें देखें'],
                'donations.create' => ['en' => 'Record New Donation Receipts', 'hi' => 'नयी चंदा रसीद दर्ज करें'],
                'donations.edit' => ['en' => 'Edit Existing Donations', 'hi' => 'चंदा रसीद संपादित करें'],
                'donations.delete' => ['en' => 'Delete Donation Records', 'hi' => 'चंदा रसीद हटाएं'],
            ],
        ],
        'households' => [
            'key' => 'households',
            'title_en' => 'Households & Families',
            'title_hi' => 'परिवार व मुखिया डायरेक्टरी',
            'permissions' => [
                'households.view' => ['en' => 'View Households', 'hi' => 'परिवार सूची देखें'],
                'households.create' => ['en' => 'Register New Households', 'hi' => 'नया परिवार जोड़ें'],
                'households.edit' => ['en' => 'Edit Household Details', 'hi' => 'परिवार विवरण संपादित करें'],
                'households.delete' => ['en' => 'Delete Household Records', 'hi' => 'परिवार रिकॉर्ड हटाएं'],
            ],
        ],
        'daily_collection' => [
            'key' => 'daily_collection',
            'title_en' => 'Daily Collection & Cash Handover',
            'title_hi' => 'दैनिक संग्रह व रोकड़ सुपुर्दगी',
            'permissions' => [
                'daily_collection.view' => ['en' => 'View Daily Collection Summary', 'hi' => 'दैनिक संग्रह ब्योरा देखें'],
                'daily_collection.handover' => ['en' => 'Perform / Accept Cash Handover', 'hi' => 'रोकड़ सुपुर्दगी (हैंडओवर) करें / स्वीकारें'],
            ],
        ],
        'expenses' => [
            'key' => 'expenses',
            'title_en' => 'Expenses & Vendor Bookings',
            'title_hi' => 'खर्च, बिल व विक्रेता भुगतान',
            'permissions' => [
                'expenses.view' => ['en' => 'View Expenses & Bookings', 'hi' => 'खर्च व बिल देखें'],
                'expenses.create' => ['en' => 'Record Expenses & Disburse Payments', 'hi' => 'खर्च दर्ज करें व किश्त भुगतान करें'],
                'expenses.delete' => ['en' => 'Delete Expense Records', 'hi' => 'खर्च रिकॉर्ड हटाएं'],
            ],
        ],
        'events' => [
            'key' => 'events',
            'title_en' => 'Events & Festivals',
            'title_hi' => 'आयोजन व उत्सव अभियान',
            'permissions' => [
                'events.view' => ['en' => 'View Events & Drives', 'hi' => 'आयोजन देखें'],
                'events.manage' => ['en' => 'Create & Edit Events', 'hi' => 'आयोजन बनाएं व संपादित करें'],
                'events.delete' => ['en' => 'Delete Event Campaigns', 'hi' => 'आयोजन हटाएं'],
            ],
        ],
        'reports' => [
            'key' => 'reports',
            'title_en' => 'Financial Audit Reports',
            'title_hi' => 'लेखा परीक्षण वित्तीय रिपोर्ट्स',
            'permissions' => [
                'reports.view' => ['en' => 'View Financial Audit Statements', 'hi' => 'वित्तीय ब्योरा व बैलेंस शीट देखें'],
                'reports.print' => ['en' => 'Print Official Audit Statements', 'hi' => 'आधिकारिक वित्तीय स्टेटमेंट प्रिंट करें'],
            ],
        ],
        'users' => [
            'key' => 'users',
            'title_en' => 'Team & Permissions Management',
            'title_hi' => 'टीम सदस्य व अधिकार प्रबंधन',
            'permissions' => [
                'users.manage' => ['en' => 'Manage Team Members & Permissions', 'hi' => 'कार्यकर्ता जोड़ें व अधिकार तय करें'],
            ],
        ],
        'categories' => [
            'key' => 'categories',
            'title_en' => 'Master Categories & Event Types',
            'title_hi' => 'मास्टर श्रेणियां व प्रकार प्रबंधन',
            'permissions' => [
                'categories.manage' => ['en' => 'Create, Edit & Delete Master Categories and Event Types', 'hi' => 'मास्टर श्रेणियां व आयोजन प्रकार जोड़ें, संपादित करें व हटाएं'],
            ],
        ],
    ];

    protected $fillable = [
        'organization_id',
        'name',
        'email',
        'mobile',
        'password',
        'role',
        'permissions',
        'status',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $appends = [
        'effective_permissions',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'permissions' => 'array',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class, 'paid_by');
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin';
    }

    public function isAdmin(): bool
    {
        return in_array($this->role, ['super_admin', 'admin'], true);
    }

    public function isCollector(): bool
    {
        return $this->role === 'collector';
    }

    public function isTreasurer(): bool
    {
        return $this->role === 'treasurer';
    }

    /**
     * Get default permissions for a base role.
     */
    /**
     * Get default permissions for a base role.
     */
    public static function getDefaultPermissionsForRole(string $role): array
    {
        switch ($role) {
            case 'super_admin':
                $all = [];
                foreach (self::PERMISSIONS_CATALOGUE as $mod) {
                    foreach (array_keys($mod['permissions']) as $perm) {
                        $all[] = $perm;
                    }
                }
                return $all;

            case 'admin':
                // Admin has full view/create/edit access by default,
                // but DELETION permissions are disabled by default to prevent accidental data loss!
                // Super Admin / Admin can explicitly grant delete permissions per user in Roles & Permissions.
                $adminPerms = [];
                foreach (self::PERMISSIONS_CATALOGUE as $mod) {
                    foreach (array_keys($mod['permissions']) as $perm) {
                        if (!str_ends_with($perm, '.delete')) {
                            $adminPerms[] = $perm;
                        }
                    }
                }
                return $adminPerms;

            case 'treasurer':
                return [
                    'donations.view',
                    'donations.create',
                    'households.view',
                    'daily_collection.view',
                    'daily_collection.handover',
                    'expenses.view',
                    'expenses.create',
                    'events.view',
                    'reports.view',
                    'reports.print',
                ];

            case 'collector':
                return [
                    'donations.view',
                    'donations.create',
                    'households.view',
                    'households.create',
                    'daily_collection.view',
                    'daily_collection.handover',
                    'events.view',
                ];

            case 'viewer':
            default:
                return [
                    'donations.view',
                    'households.view',
                    'events.view',
                    'reports.view',
                ];
        }
    }

    /**
     * Compute effective permissions array for the user.
     */
    public function getEffectivePermissionsAttribute(): array
    {
        if ($this->permissions !== null && is_array($this->permissions)) {
            return array_values(array_unique($this->permissions));
        }

        return self::getDefaultPermissionsForRole($this->role ?? 'collector');
    }

    /**
     * Check if user has a specific permission.
     */
    public function hasPermission(string $permission): bool
    {
        // 1. If checking a deletion permission:
        if (str_ends_with($permission, '.delete')) {
            // Check if explicitly granted in custom permissions array
            if ($this->permissions !== null && is_array($this->permissions)) {
                return in_array($permission, $this->permissions, true);
            }
            // By default, deletion is disabled for safety to prevent accidental data loss
            return false;
        }

        // 2. For non-delete permissions:
        // Super Admin and Admin have full operational access (view, create, edit, manage)
        if ($this->isAdmin()) {
            return true;
        }

        // 3. For other roles (collector, treasurer, viewer) or explicit permissions:
        if ($this->permissions !== null && is_array($this->permissions)) {
            return in_array($permission, $this->permissions, true);
        }

        return in_array($permission, $this->effective_permissions, true);
    }
}
