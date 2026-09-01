<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\HouseholdLedgerService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class HouseholdLedgerController extends Controller
{
    public function __construct(
        private HouseholdLedgerService $ledgerService
    ) {
    }

    public function show(
        Request $request,
        int $householdId
    ): JsonResponse {
        $ledger = $this->ledgerService->getLedger(
            $request->user()->organization_id,
            $householdId
        );

        return response()->json([
            'success' => true,
            'message' => 'Household ledger retrieved successfully.',
            'data' => $ledger,
        ]);
    }
}