<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EventLedgerService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class EventLedgerController extends Controller
{
    public function __construct(
        private EventLedgerService $ledgerService
    ) {
    }

    public function show(
        Request $request,
        int $eventId
    ): JsonResponse {

        $ledger = $this->ledgerService->getLedger(
            $request->user()->organization_id,
            $eventId
        );

        return response()->json([
            'success' => true,
            'message' => 'Event ledger retrieved successfully.',
            'data' => $ledger,
        ]);
    }
}