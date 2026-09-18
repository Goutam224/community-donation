<?php

namespace App\Services;

use App\Models\Event;
use App\Models\Expense;
use App\Models\Household;
use App\Models\Donation;

class DashboardService
{
    public function getDashboard(
        int $organizationId,
        int $year
    ): array {
        EventService::syncStatuses($organizationId);
        /*
        |--------------------------------------------------------------------------
        | Financial Totals (Aggregated in 2 single queries)
        |--------------------------------------------------------------------------
        */
        $donationStats = Donation::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'completed')
            ->whereYear('donated_at', $year)
            ->selectRaw('COALESCE(SUM(amount), 0) as total_donation, COUNT(*) as total_donations, COUNT(DISTINCT household_id) as total_households')
            ->first();

        $totalDonation = (float) ($donationStats->total_donation ?? 0);
        $totalDonations = (int) ($donationStats->total_donations ?? 0);
        $totalHouseholds = (int) ($donationStats->total_households ?? 0);

        $expenseStats = Expense::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'completed')
            ->whereYear('expense_date', $year)
            ->selectRaw('COALESCE(SUM(amount), 0) as total_expense, COUNT(*) as total_expenses')
            ->first();

        $totalExpense = (float) ($expenseStats->total_expense ?? 0);
        $totalExpenses = (int) ($expenseStats->total_expenses ?? 0);
        $balance = $totalDonation - $totalExpense;

        /*
        |--------------------------------------------------------------------------
        | Events & Households Counts
        |--------------------------------------------------------------------------
        */
        $totalEvents = Event::query()
            ->where('organization_id', $organizationId)
            ->whereYear('start_date', $year)
            ->count();

        $totalHouseholdsRegistered = Household::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'active')
            ->count();

        /*
        |--------------------------------------------------------------------------
        | Active Events & Collection Summary (Grouped aggregation in 2 queries)
        |--------------------------------------------------------------------------
        */
        $activeEvents = Event::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'active')
            ->orderBy('start_date')
            ->get([
                'id',
                'name',
                'type',
                'start_date',
                'end_date',
                'target_amount',
                'status',
            ]);

        $activeEventIds = $activeEvents->pluck('id')->filter()->all();

        $donationTotalsByEvent = [];
        $expenseTotalsByEvent = [];

        if (!empty($activeEventIds)) {
            $donationTotalsByEvent = Donation::query()
                ->where('organization_id', $organizationId)
                ->where('status', 'completed')
                ->whereIn('event_id', $activeEventIds)
                ->groupBy('event_id')
                ->selectRaw('event_id, COALESCE(SUM(amount), 0) as total')
                ->pluck('total', 'event_id')
                ->all();

            $expenseTotalsByEvent = Expense::query()
                ->where('organization_id', $organizationId)
                ->where('status', 'completed')
                ->whereIn('event_id', $activeEventIds)
                ->groupBy('event_id')
                ->selectRaw('event_id, COALESCE(SUM(amount), 0) as total')
                ->pluck('total', 'event_id')
                ->all();
        }

        $eventSummary = $activeEvents
            ->map(function ($event) use ($donationTotalsByEvent, $expenseTotalsByEvent) {
                $donationTotal = (float) ($donationTotalsByEvent[$event->id] ?? 0);
                $expenseTotal = (float) ($expenseTotalsByEvent[$event->id] ?? 0);

                return [
                    'event_id' => $event->id,
                    'name' => $event->name,
                    'type' => $event->type,
                    'start_date' => $event->start_date,
                    'end_date' => $event->end_date,
                    'target_amount' => (float) $event->target_amount,
                    'total_donation' => $donationTotal,
                    'total_expense' => $expenseTotal,
                    'balance' => $donationTotal - $expenseTotal,
                ];
            })
            ->values();

        return [
            'year' => $year,

            'financial' => [
                'total_donation' =>
                    $totalDonation,

                'total_expense' =>
                    $totalExpense,

                'balance' =>
                    $balance,
            ],

            'donations' => [
                'total_transactions' =>
                    $totalDonations,

                'households_donated' =>
                    $totalHouseholds,
            ],

            'expenses' => [
                'total_transactions' =>
                    $totalExpenses,
            ],

            'events' => [
                'total_events' =>
                    $totalEvents,

                'active_events' =>
                    $activeEvents->count(),

                'summary' =>
                    $eventSummary,
            ],

            'households' => [
                'total_registered' =>
                    $totalHouseholdsRegistered,
            ],
        ];
    }
}