<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DonationReceiptService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DonationReceiptController extends Controller
{
    public function __construct(
        private DonationReceiptService $receiptService
    ) {
    }

    /**
     * Get donation receipt data.
     */
    public function show(
        Request $request,
        $donationId
    ): JsonResponse {
        $orgId = $request->user()?->organization_id;
        $receipt = $this->receiptService
            ->getReceipt(
                $orgId,
                (int) $donationId
            );

        return response()->json([
            'success' => true,
            'message' => 'Donation receipt retrieved successfully.',
            'data' => $receipt,
        ]);
    }
}