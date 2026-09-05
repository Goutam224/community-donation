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
        | Donation Query
        |--------------------------------------------------------------------------
        */

        $donationQuery = Donation::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'completed')
            ->whereYear('donated_at', $year);

        $totalDonation = (float) $donationQuery
            ->sum('amount');

        $totalDonations = $donationQuery->count();

        $totalHouseholds = (clone $donationQuery)
            ->distinct('household_id')
            ->count('household_id');

        /*
        |--------------------------------------------------------------------------
        | Expense Query
        |--------------------------------------------------------------------------
        */

        $expenseQuery = Expense::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'completed')
            ->whereYear('expense_date', $year);

        $totalExpense = (float) $expenseQuery
            ->sum('amount');

        $totalExpenses = $expenseQuery->count();

        /*
        |--------------------------------------------------------------------------
        | Balance
        |--------------------------------------------------------------------------
        */

        $balance = $totalDonation - $totalExpense;

        /*
        |--------------------------------------------------------------------------
        | Events
        |--------------------------------------------------------------------------
        */

        $totalEvents = Event::query()
            ->where('organization_id', $organizationId)
            ->whereYear('start_date', $year)
            ->count();

        /*
        |--------------------------------------------------------------------------
        | Households
        |--------------------------------------------------------------------------
        */

        $totalHouseholdsRegistered = Household::query()
            ->where(
                'organization_id',
                $organizationId
            )
            ->where('status', 'active')
            ->count();

        /*
        |--------------------------------------------------------------------------
        | Active Events
        |--------------------------------------------------------------------------
        */

        $activeEvents = Event::query()
            ->where(
                'organization_id',
                $organizationId
            )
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

        /*
        |--------------------------------------------------------------------------
        | Event Collection Summary
        |--------------------------------------------------------------------------
        */

        $eventSummary = $activeEvents
            ->map(function ($event) use (
                $organizationId
            ) {
                $donationTotal = Donation::query()
                    ->where(
                        'organization_id',
                        $organizationId
                    )
                    ->where(
                        'event_id',
                        $event->id
                    )
                    ->where(
                        'status',
                        'completed'
                    )
                    ->sum('amount');

                $expenseTotal = Expense::query()
                    ->where(
                        'organization_id',
                        $organizationId
                    )
                    ->where(
                        'event_id',
                        $event->id
                    )
                    ->where(
                        'status',
                        'completed'
                    )
                    ->sum('amount');

                return [
                    'event_id' => $event->id,

                    'name' => $event->name,

                    'type' => $event->type,

                    'start_date' => $event->start_date,

                    'end_date' => $event->end_date,

                    'target_amount' =>
                        (float) $event->target_amount,

                    'total_donation' =>
                        (float) $donationTotal,

                    'total_expense' =>
                        (float) $expenseTotal,

                    'balance' =>
                        (float) $donationTotal -
                        (float) $expenseTotal,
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