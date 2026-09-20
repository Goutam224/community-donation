<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDonationRequest;
use App\Http\Requests\UpdateDonationRequest;
use App\Services\DonationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DonationController extends Controller
{
    public function __construct(
        private DonationService $donationService
    ) {
    }

    /**
     * Get donations for the authenticated
     * user's organization.
     */
    public function index(
        Request $request
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $filters = $request->only([
            'search',
            'event_id',
            'household_id',
            'payment_method',
            'payment_status',
            'status',
            'date_from',
            'date_to',
            'per_page',
            'sort_by',
            'order_by',
        ]);

        $donations = $this->donationService->list(
            $organizationId,
            $filters
        );

        $summary = $this->donationService->getSummary(
            $organizationId,
            $filters
        );

        return response()->json([
            'success' => true,
            'message' => 'Donations retrieved successfully.',
            'data' => $donations,
            'summary' => $summary,
        ]);
    }

    /**
     * Create donation.
     */
    public function store(
        StoreDonationRequest $request
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('donations.create')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to record donations.',
            ], 403);
        }

        $donation = $this->donationService->create(
            $user->organization_id,
            $user->id,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Donation created successfully.',
            'data' => $donation,
        ], 201);
    }

    /**
     * Show donation.
     */
    public function show(
        Request $request,
        $id
    ): JsonResponse {
        $donation = $this->donationService->find(
            $request->user()->organization_id,
            (int) $id
        );

        return response()->json([
            'success' => true,
            'message' => 'Donation retrieved successfully.',
            'data' => $donation,
        ]);
    }

    /**
     * Update donation.
     */
    public function update(
        UpdateDonationRequest $request,
        $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('donations.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to edit donations.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $donation = $this->donationService->find(
            $organizationId,
            (int) $id
        );

        $donation = $this->donationService->update(
            $organizationId,
            $donation,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Donation updated successfully.',
            'data' => $donation,
        ]);
    }

    /**
     * Delete donation.
     */
    public function destroy(
        Request $request,
        $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('donations.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to delete donations.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $donation = $this->donationService->find(
            $organizationId,
            (int) $id
        );

        $this->donationService->delete(
            $organizationId,
            $donation
        );

        return response()->json([
            'success' => true,
            'message' => 'Donation deleted successfully.',
        ]);
    }

    /**
     * Add installment payment to a donation pledge.
     */
    public function addPayment(
        Request $request,
        $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('donations.create')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to record payments.',
            ], 403);
        }

        $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash,upi,bank_transfer,other',
            'payment_date' => 'nullable|date',
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'nullable|string|max:1000',
        ]);

        $donation = $this->donationService->addPayment(
            $user->organization_id,
            $user->id,
            (int) $id,
            $request->all()
        );

        return response()->json([
            'success' => true,
            'message' => 'Installment payment recorded successfully.',
            'data' => $donation,
        ]);
    }

    /**
     * Delete an installment payment.
     */
    public function deletePayment(
        Request $request,
        $id,
        $paymentId
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('donations.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to delete payments.',
            ], 403);
        }

        $donation = $this->donationService->deletePayment(
            $user->organization_id,
            (int) $id,
            (int) $paymentId
        );

        return response()->json([
            'success' => true,
            'message' => 'Installment payment deleted successfully.',
            'data' => $donation,
        ]);
    }
}