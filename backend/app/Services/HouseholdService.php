<?php

namespace App\Services;

use App\Models\Household;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class HouseholdService
{
    /**
     * Get households belonging to the organization.
     */
    public function list(
        int $organizationId,
        array $filters = []
    ): LengthAwarePaginator {
        $query = Household::where(
            'organization_id',
            $organizationId
        );

        if (!empty($filters['search'])) {
            $search = trim($filters['search']);

            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('mobile', 'like', "%{$search}%")
                    ->orWhere('house_number', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['status'])) {
            $query->where(
                'status',
                $filters['status']
            );
        }

        return $query
            ->latest()
            ->paginate(
                $filters['per_page'] ?? 20
            );
    }

    /**
     * Create a household for the organization.
     */
    public function create(
        int $organizationId,
        array $data
    ): Household {
        return DB::transaction(
            function () use (
                $organizationId,
                $data
            ) {
                // Never trust organization_id
                // from the frontend.
                $data['organization_id'] = $organizationId;

                return Household::create($data);
            }
        );
    }

    /**
     * Find a household only inside the organization.
     */
    public function find(
        int $organizationId,
        int $id
    ): Household {
        return Household::where(
            'organization_id',
            $organizationId
        )
        ->with([
            'donations' => function ($query) {
                $query
                    ->with([
                        'event',
                        'collector',
                        'payments',
                    ])
                    ->latest('donated_at')
                    ->latest('id');
            },
        ])
        ->findOrFail($id);
    }

    /**
     * Update a household.
     */
    public function update(
        int $organizationId,
        Household $household,
        array $data
    ): Household {
        // Prevent cross-organization modification.
        if (
            $household->organization_id !== $organizationId
        ) {
            abort(404);
        }

        return DB::transaction(
            function () use (
                $household,
                $data
            ) {
                // Organization must never be changed
                // through this API.
                unset($data['organization_id']);

                $household->update($data);

                return $household->fresh();
            }
        );
    }

    /**
     * Soft delete a household.
     */
    public function delete(
        int $organizationId,
        Household $household
    ): void {
        // Prevent cross-organization deletion.
        if (
            $household->organization_id !== $organizationId
        ) {
            abort(404);
        }

        DB::transaction(
            function () use ($household) {
                $household->delete();
            }
        );
    }

    /**
     * Search households by mobile number
     * within the current organization.
     */
  public function searchByMobile(
    int $organizationId,
    string $mobile
): ?Household {
    return Household::query()
        ->where(
            'organization_id',
            $organizationId
        )
        ->where(
            'mobile',
            $mobile
        )
        ->with([
            'donations' => function ($query) {
                $query
                    ->with([
                        'event',
                        'collector',
                    ])
                    ->latest('donated_at');
            },
        ])
        ->first();
}
}