<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(
        private DashboardService $dashboardService
    ) {
    }

    public function index(
        Request $request
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $year = (int) (
            $request->get(
                'year',
                now()->year
            )
        );

        if ($year < 2000 || $year > 2100) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid year.',
            ], 422);
        }

        $dashboard = $this->dashboardService
            ->getDashboard(
                $organizationId,
                $year
            );

        return response()->json([
            'success' => true,
            'message' => 'Dashboard data retrieved successfully.',
            'data' => $dashboard,
        ]);
    }
}