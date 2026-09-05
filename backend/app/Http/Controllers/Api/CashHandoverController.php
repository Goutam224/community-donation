<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\CashHandoverService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CashHandoverController extends Controller
{
    protected CashHandoverService $handoverService;

    public function __construct(CashHandoverService $handoverService)
    {
        $this->handoverService = $handoverService;
    }

    /**
     * List all cash handover transactions.
     */
    public function index(Request $request): JsonResponse
    {
        $orgId = $request->user()->organization_id;
        $filters = $request->only([
            'collector_id',
            'received_by',
            'event_id',
            'date_from',
            'date_to',
        ]);

        $result = $this->handoverService->getHandovers($orgId, $filters);

        return response()->json([
            'status' => 'success',
            'message' => 'Cash handovers retrieved successfully',
            'data' => $result['data'],
            'total_amount' => $result['total_amount'],
            'total_count' => $result['total_count'],
        ]);
    }

    /**
     * Record a new cash handover.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'collector_id' => ['required', 'exists:users,id'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'received_by' => ['nullable', 'exists:users,id'],
            'event_id' => ['nullable', 'exists:events,id'],
            'handover_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $orgId = $request->user()->organization_id;
        $currentUserId = $request->user()->id;

        $handover = $this->handoverService->recordHandover($orgId, $validated, $currentUserId);

        return response()->json([
            'status' => 'success',
            'message' => 'Cash handover recorded successfully',
            'data' => $handover,
        ], 201);
    }

    /**
     * Get live summary of all collectors cash in hand and status.
     */
    public function collectorsSummary(Request $request): JsonResponse
    {
        $orgId = $request->user()->organization_id;
        $summary = $this->handoverService->getCollectorsCashSummary($orgId);

        return response()->json([
            'status' => 'success',
            'message' => 'Collectors cash summary retrieved successfully',
            'data' => $summary,
        ]);
    }

    /**
     * Delete a cash handover transaction.
     */
    public function destroy(Request $request, $id): JsonResponse
    {
        $user = $request->user();

        if (!$user->isSuperAdmin() && !$user->hasPermission('daily_collection.handover')) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to delete cash handovers.',
            ], 403);
        }

        $orgId = $user->organization_id;
        $this->handoverService->deleteHandover($orgId, (int) $id);

        return response()->json([
            'status' => 'success',
            'message' => 'Cash handover deleted successfully',
        ]);
    }
}
