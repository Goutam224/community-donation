<?php

namespace App\Services;

use App\Models\Donation;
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
                // If a soft-deleted household exists with this mobile number, release its mobile
                if (!empty($data['mobile'])) {
                    $trashed = Household::onlyTrashed()
                        ->where('organization_id', $organizationId)
                        ->where('mobile', $data['mobile'])
                        ->first();
                    if ($trashed) {
                        $trashed->mobile = "{$trashed->mobile}-DEL-{$trashed->id}-" . time();
                        if ($trashed->alternate_mobile && !str_contains($trashed->alternate_mobile, '-DEL-')) {
                            $trashed->alternate_mobile = "{$trashed->alternate_mobile}-DEL-{$trashed->id}-" . time();
                        }
                        $trashed->saveQuietly();
                    }
                }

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

                if (!empty($data['mobile']) && $data['mobile'] !== $household->mobile) {
                    $trashed = Household::onlyTrashed()
                        ->where('organization_id', $organizationId)
                        ->where('mobile', $data['mobile'])
                        ->first();
                    if ($trashed) {
                        $trashed->mobile = "{$trashed->mobile}-DEL-{$trashed->id}-" . time();
                        if ($trashed->alternate_mobile && !str_contains($trashed->alternate_mobile, '-DEL-')) {
                            $trashed->alternate_mobile = "{$trashed->alternate_mobile}-DEL-{$trashed->id}-" . time();
                        }
                        $trashed->saveQuietly();
                    }
                }

                $household->update($data);

                return $household->fresh();
            }
        );
    }

    /**
     * Soft delete a household and cascade soft-delete all its donations and payments.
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
            function () use ($organizationId, $household) {
                // 1. Fetch and cascade soft-delete all donations of this household
                $donations = Donation::where('organization_id', $organizationId)
                    ->where('household_id', $household->id)
                    ->get();

                $affectedCollectorIds = [];

                foreach ($donations as $donation) {
                    if ($donation->collected_by) {
                        $affectedCollectorIds[] = (int) $donation->collected_by;
                    }

                    // Cascade soft-delete all installment payments
                    $donation->payments()->delete();

                    // Release receipt number uniqueness
                    $originalReceipt = $donation->receipt_number;
                    if (!str_contains($originalReceipt, '-DEL-')) {
                        $donation->receipt_number = "{$originalReceipt}-DEL-" . time() . '-' . rand(100, 999);
                    }
                    $donation->status = 'cancelled';
                    $donation->save();

                    // Soft delete donation
                    $donation->delete();
                }

                // 2. Release mobile uniqueness on household and soft delete the household record
                $originalMobile = $household->mobile;
                if ($originalMobile && !str_contains($originalMobile, '-DEL-')) {
                    $household->mobile = "{$originalMobile}-DEL-{$household->id}-" . time();
                }
                if ($household->alternate_mobile && !str_contains($household->alternate_mobile, '-DEL-')) {
                    $household->alternate_mobile = "{$household->alternate_mobile}-DEL-{$household->id}-" . time();
                }
                $household->saveQuietly();
                $household->delete();

                // 3. Synchronize handovers for all affected collectors so orphan handovers are soft-deleted
                $handoverService = app(CashHandoverService::class);
                foreach (array_unique($affectedCollectorIds) as $cId) {
                    $handoverService->syncCollectorHandovers($organizationId, $cId);
                }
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