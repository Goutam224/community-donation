<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreHouseholdRequest;
use App\Http\Requests\UpdateHouseholdRequest;
use App\Services\HouseholdService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HouseholdController extends Controller
{
    public function __construct(
        private HouseholdService $householdService
    ) {
    }

    /**
     * Get all households for the
     * authenticated user's organization.
     */
    public function index(
        Request $request
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $households = $this->householdService->list(
            $organizationId,
            $request->only([
                'search',
                'status',
                'per_page',
            ])
        );

        return response()->json([
            'success' => true,
            'message' => 'Households retrieved successfully.',
            'data' => $households,
        ]);
    }

    /**
     * Create a household.
     */
    public function store(
        StoreHouseholdRequest $request
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('households.create')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to register households.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $household = $this->householdService->create(
            $organizationId,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Household created successfully.',
            'data' => $household,
        ], 201);
    }

    /**
     * Get a single household.
     */
    public function show(
        Request $request,
        int $id
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $household = $this->householdService->find(
            $organizationId,
            $id
        );

        return response()->json([
            'success' => true,
            'message' => 'Household retrieved successfully.',
            'data' => $household,
        ]);
    }

    /**
     * Update a household.
     */
    public function update(
        UpdateHouseholdRequest $request,
        int $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('households.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to edit households.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $household = $this->householdService->find(
            $organizationId,
            $id
        );

        $household = $this->householdService->update(
            $organizationId,
            $household,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Household updated successfully.',
            'data' => $household,
        ]);
    }

    /**
     * Soft delete a household.
     */
    public function destroy(
        Request $request,
        int $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('households.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to delete households.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $household = $this->householdService->find(
            $organizationId,
            $id
        );

        $this->householdService->delete(
            $organizationId,
            $household
        );

        return response()->json([
            'success' => true,
            'message' => 'Household deleted successfully.',
        ]);
    }

    /**
     * Search households by mobile number.
     */
  public function searchByMobile(
    Request $request
): JsonResponse {
    $request->validate([
        'mobile' => [
            'required',
            'string',
            'max:20',
        ],
    ]);

    $household = $this->householdService
        ->searchByMobile(
            $request->user()->organization_id,
            $request->mobile
        );

    if (!$household) {
        return response()->json([
            'success' => false,
            'message' => 'Household not found.',
            'data' => null,
        ], 404);
    }

   $totalDonated = $household->donations->sum('amount');

$donationCount = $household->donations->count();

$lastDonation = $household->donations->first();

    return response()->json([
        'success' => true,
        'message' => 'Household found successfully.',
        'data' => [
            'household' => $household,
            'total_donated' => $totalDonated,
            'donation_count' => $donationCount,
            'last_donation' => $lastDonation,
            'recent_donations' => $household->donations,
        ],
    ]);
}

    /**
     * Search households by name (case-insensitive & multiple spaces tolerant).
     */
    public function searchByName(
        Request $request
    ): JsonResponse {
        $request->validate([
            'name' => [
                'required',
                'string',
                'min:1',
                'max:100',
            ],
        ]);

        $households = $this->householdService
            ->searchByName(
                $request->user()->organization_id,
                $request->name
            );

        $results = $households->map(function ($household) {
            $totalDonated = (float) $household->donations->sum('amount');
            $donationCount = $household->donations->count();
            $lastDonation = $household->donations->first();

            return [
                'id' => $household->id,
                'household' => $household,
                'name' => $household->name,
                'mobile' => $household->mobile,
                'address' => $household->address,
                'total_donated' => $totalDonated,
                'donation_count' => $donationCount,
                'last_donation' => $lastDonation,
                'recent_donations' => $household->donations->take(5)->values(),
            ];
        });

        return response()->json([
            'success' => true,
            'message' => 'Households search completed.',
            'data' => $results,
        ]);
    }
}