<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DonationReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DonationReportController extends Controller
{
    public function __construct(
        private DonationReportService $reportService
    ) {
    }

    /**
     * Organization-wide donation summary.
     */
    public function organization(
        Request $request
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $summary = $this->reportService
            ->organizationSummary(
                $organizationId
            );

        return response()->json([
            'success' => true,
            'message' => 'Organization report retrieved successfully.',
            'data' => $summary,
        ]);
    }

    /**
     * Event donation summary.
     */
    public function event(
        Request $request,
        $eventId
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $summary = $this->reportService
            ->eventSummary(
                $organizationId,
                (int) $eventId
            );

        return response()->json([
            'success' => true,
            'message' => 'Event report retrieved successfully.',
            'data' => $summary,
        ]);
    }

    /**
     * Household donation history.
     */
    public function household(
        Request $request,
        $householdId
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $summary = $this->reportService
            ->householdHistory(
                $organizationId,
                (int) $householdId
            );

        return response()->json([
            'success' => true,
            'message' => 'Household donation history retrieved successfully.',
            'data' => $summary,
        ]);
    }

    /**
     * Collector donation summary.
     */
    public function collector(
        Request $request,
        $collectorId
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $summary = $this->reportService
            ->collectorSummary(
                $organizationId,
                (int) $collectorId
            );

        return response()->json([
            'success' => true,
            'message' => 'Collector report retrieved successfully.',
            'data' => $summary,
        ]);
    }

    public function annual(
    Request $request,
    $year
): JsonResponse {
    $organizationId = $request->user()
        ->organization_id;

    $year = (int) $year;

    if ($year < 2000 || $year > 2100) {
        return response()->json([
            'success' => false,
            'message' => 'Invalid year.',
        ], 422);
    }

    $summary = $this->reportService
        ->annualSummary(
            $organizationId,
            $year
        );

    return response()->json([
        'success' => true,
        'message' => 'Annual report retrieved successfully.',
        'data' => $summary,
    ]);
}

    /**
     * Daily collection & collector settlement report.
     */
    public function dailyCollection(
        Request $request
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $report = $this->reportService
            ->dailyCollectionReport(
                $organizationId,
                $request->only([
                    'date_from',
                    'date_to',
                    'event_id',
                    'collector_id',
                ])
            );

        return response()->json([
            'success' => true,
            'message' => 'Daily collection report generated successfully.',
            'data' => $report,
        ]);
    }

    /**
     * Download or stream PDF statement for daily collection.
     */
    public function dailyCollectionPdf(
        Request $request
    ) {
        $organizationId = $request->user()->organization_id;

        $pdf = $this->reportService
            ->dailyCollectionPdf(
                $organizationId,
                $request->only([
                    'date_from',
                    'date_to',
                    'event_id',
                    'collector_id',
                ])
            );

        $dateFrom = $request->input('date_from', now()->toDateString());
        $dateTo = $request->input('date_to', $dateFrom);
        $fileName = $dateFrom === $dateTo
            ? "daily_collection_{$dateFrom}.pdf"
            : "daily_collection_{$dateFrom}_to_{$dateTo}.pdf";

        return $pdf->download($fileName);
    }

    /**
     * Event Financial Statement & Audit Balance Sheet Report.
     */
    public function eventFinancials(
        Request $request
    ): JsonResponse {
        $organizationId = $request->user()->organization_id;

        $report = $this->reportService
            ->eventFinancialReport(
                $organizationId,
                $request->only([
                    'event_id',
                    'date_from',
                    'date_to',
                ])
            );

        return response()->json([
            'success' => true,
            'message' => 'Event financial statement generated successfully.',
            'data' => $report,
        ]);
    }
}