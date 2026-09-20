<?php

namespace App\Services;

use App\Models\Donation;
use Illuminate\Support\Facades\DB;

class DonationReportService
{
    /**
     * Get summary for an event.
     */
   public function eventSummary(
    int $organizationId,
    int $eventId
): array {
    $event = \App\Models\Event::query()
        ->where('organization_id', $organizationId)
        ->findOrFail($eventId);

    /*
    |--------------------------------------------------------------------------
    | Donation Summary
    |--------------------------------------------------------------------------
    */

    $donationQuery = Donation::query()
        ->where('organization_id', $organizationId)
        ->where('event_id', $eventId)
        ->where('status', 'completed');

    $totalDonation = (float) $donationQuery->sum('amount');

    $totalDonations = $donationQuery->count();

    $totalHouseholds = (clone $donationQuery)
        ->distinct('household_id')
        ->count('household_id');

    /*
    |--------------------------------------------------------------------------
    | Expense Summary
    |--------------------------------------------------------------------------
    */

    $expenseQuery = \App\Models\Expense::query()
        ->where('organization_id', $organizationId)
        ->where('event_id', $eventId)
        ->where('status', 'completed');

    $totalExpense = (float) $expenseQuery->sum('amount');

    $totalExpenses = $expenseQuery->count();

    /*
    |--------------------------------------------------------------------------
    | Financial Balance
    |--------------------------------------------------------------------------
    */

    $balance = $totalDonation - $totalExpense;

    /*
    |--------------------------------------------------------------------------
    | Target
    |--------------------------------------------------------------------------
    */

    $targetAmount = (float) (
        $event->target_amount ?? 0
    );

    $remainingTarget = max(
        $targetAmount - $totalDonation,
        0
    );

    /*
    |--------------------------------------------------------------------------
    | Collection Percentage
    |--------------------------------------------------------------------------
    */

    $collectionPercentage = $targetAmount > 0
        ? round(
            ($totalDonation / $targetAmount) * 100,
            2
        )
        : 0;

    /*
    |--------------------------------------------------------------------------
    | Expense Percentage
    |--------------------------------------------------------------------------
    */

    $expensePercentage = $totalDonation > 0
        ? round(
            ($totalExpense / $totalDonation) * 100,
            2
        )
        : 0;

    return [
        'event' => $event,

        'financial' => [
            'target_amount' => $targetAmount,

            'total_donation' => $totalDonation,

            'total_expense' => $totalExpense,

            'balance' => $balance,

            'remaining_target' => $remainingTarget,

            'collection_percentage' =>
                $collectionPercentage,

            'expense_percentage' =>
                $expensePercentage,
        ],

        'donations' => [
            'total_transactions' =>
                $totalDonations,

            'total_households' =>
                $totalHouseholds,
        ],

        'expenses' => [
            'total_transactions' =>
                $totalExpenses,
        ],
    ];
}

    /**
     * Get household donation history.
     */
    public function householdHistory(
        int $organizationId,
        int $householdId
    ): array {
        $donations = Donation::query()
            ->where('organization_id', $organizationId)
            ->where('household_id', $householdId)
            ->where('status', 'completed')
            ->with([
                'event',
                'collector',
            ])
            ->latest('donated_at')
            ->get();

        $totalDonation = (float) $donations->sum('amount');

        return [
            'donations' => $donations,

            'total_donation' => $totalDonation,

            'total_donations' => $donations->count(),
        ];
    }

    /**
     * Get collector-wise summary.
     */
    public function collectorSummary(
        int $organizationId,
        int $collectorId
    ): array {
        $query = Donation::query()
            ->where('organization_id', $organizationId)
            ->where('collected_by', $collectorId)
            ->where('status', 'completed');

        return [
            'total_donation' => (float) $query->sum('amount'),

            'total_donations' => $query->count(),

            'total_households' => $query
                ->distinct('household_id')
                ->count('household_id'),
        ];
    }

    /**
     * Get organization-wide summary.
     */
    public function organizationSummary(
        int $organizationId
    ): array {
        $query = Donation::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'completed');

        return [
            'total_donation' => (float) $query->sum('amount'),

            'total_donations' => $query->count(),

            'total_households' => $query
                ->distinct('household_id')
                ->count('household_id'),

            'total_events' => $query
                ->distinct('event_id')
                ->count('event_id'),
        ];
    }

    public function expenseBreakdown(
    int $organizationId,
    int $eventId
): array {
    return \App\Models\Expense::query()
        ->where('organization_id', $organizationId)
        ->where('event_id', $eventId)
        ->where('status', 'completed')
        ->selectRaw(
            'category, SUM(amount) as total_amount'
        )
        ->groupBy('category')
        ->orderByDesc('total_amount')
        ->get()
        ->map(function ($expense) {
            return [
                'category' => $expense->category,
                'total_amount' => (float) $expense->total_amount,
            ];
        })
        ->values()
        ->toArray();
}

public function annualSummary(
    int $organizationId,
    int $year
): array {
    /*
    |--------------------------------------------------------------------------
    | Donation Summary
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
    | Expense Summary
    |--------------------------------------------------------------------------
    */

    $expenseQuery = \App\Models\Expense::query()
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
    | Event Count
    |--------------------------------------------------------------------------
    */

    $totalEvents = \App\Models\Event::query()
        ->where('organization_id', $organizationId)
        ->whereYear('start_date', $year)
        ->count();

    return [
        'year' => $year,

        'financial' => [
            'total_donation' => $totalDonation,
            'total_expense' => $totalExpense,
            'balance' => $balance,
        ],

        'donations' => [
            'total_transactions' => $totalDonations,
            'total_households' => $totalHouseholds,
        ],

        'expenses' => [
            'total_transactions' => $totalExpenses,
        ],

        'events' => [
            'total_events' => $totalEvents,
        ],
    ];
}


    /**
     * Get daily collection & collector-wise settlement report.
     */
    public function dailyCollectionReport(
        int $organizationId,
        array $filters = []
    ): array {
        $dateFrom = !empty($filters['date_from']) ? $filters['date_from'] : now()->toDateString();
        $dateTo = !empty($filters['date_to']) ? $filters['date_to'] : $dateFrom;

        $paymentsQuery = \App\Models\DonationPayment::query()
            ->where('organization_id', $organizationId)
            ->whereDate('payment_date', '>=', $dateFrom)
            ->whereDate('payment_date', '<=', $dateTo)
            ->with([
                'donation.household',
                'donation.event',
                'donation.collector',
                'collector',
            ]);

        if (!empty($filters['event_id'])) {
            $paymentsQuery->whereHas('donation', function ($q) use ($filters) {
                $q->where('event_id', $filters['event_id']);
            });
        }

        if (!empty($filters['collector_id'])) {
            $paymentsQuery->where('collected_by', $filters['collector_id']);
        }

        $payments = $paymentsQuery
            ->orderBy('payment_date', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        // 1. Overall Totals
        $totalAmount = (float) $payments->sum('amount');
        $cashAmount = (float) $payments->where('payment_method', 'cash')->sum('amount');
        $upiAmount = (float) $payments->where('payment_method', 'upi')->sum('amount');
        $bankAmount = (float) $payments->where('payment_method', 'bank_transfer')->sum('amount');
        $otherAmount = (float) $payments->whereNotIn('payment_method', ['cash', 'upi', 'bank_transfer'])->sum('amount');
        $onlineAmount = $upiAmount + $bankAmount + $otherAmount;

        $totalReceipts = $payments->pluck('donation_id')->unique()->count();
        $totalHouseholds = $payments->pluck('donation.household_id')->filter()->unique()->count();

        // 2. Collector-Wise Breakdown
        $groupedByCollector = $payments->groupBy('collected_by');
        $collectorsSummary = [];

        // Preload handovers for all collectors in this organization
        $allHandovers = \App\Models\CashHandover::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'completed')
            ->with('receiver')
            ->get();

        // Also get all-time cash collections for these collectors to accurately compute current cash in hand
        $allTimeCashPayments = \App\Models\DonationPayment::query()
            ->where('organization_id', $organizationId)
            ->where('payment_method', 'cash')
            ->select('collected_by', \Illuminate\Support\Facades\DB::raw('SUM(amount) as all_time_cash'))
            ->groupBy('collected_by')
            ->pluck('all_time_cash', 'collected_by');

        $totalCashHandedOverOverall = (float) $allHandovers->sum('amount');

        foreach ($groupedByCollector as $collectorId => $items) {
            $firstItem = $items->first();
            $collectorUser = $firstItem->collector ?? $firstItem->donation->collector ?? null;

            $cTotal = (float) $items->sum('amount');
            $cCash = (float) $items->where('payment_method', 'cash')->sum('amount');
            $cUpi = (float) $items->where('payment_method', 'upi')->sum('amount');
            $cBank = (float) $items->where('payment_method', 'bank_transfer')->sum('amount');
            $cOther = (float) $items->whereNotIn('payment_method', ['cash', 'upi', 'bank_transfer'])->sum('amount');
            $cOnline = $cUpi + $cBank + $cOther;

            // Compute handover for this collector
            $collectorHandovers = $collectorId ? $allHandovers->where('collector_id', $collectorId) : collect();
            $totalHandedOver = (float) $collectorHandovers->sum('amount');
            $allTimeCash = (float) ($allTimeCashPayments->get($collectorId) ?? $cCash);
            $cashInHand = max(0.0, $allTimeCash - $totalHandedOver);

            $handoverStatus = 'no_cash';
            if ($allTimeCash > 0) {
                if ($cashInHand <= 0.001) {
                    $handoverStatus = 'settled'; // 🟢 Full cash handed over to Admin
                } elseif ($totalHandedOver > 0) {
                    $handoverStatus = 'partial'; // 🟡 Partial cash handed over
                } else {
                    $handoverStatus = 'pending'; // 🟠 Cash still in hand, pending handover
                }
            }

            $donationsList = $items->map(function ($paymentItem) {
                $d = $paymentItem->donation;
                return [
                    'id' => $d->id ?? $paymentItem->id,
                    'donation_id' => $d->id ?? null,
                    'payment_id' => $paymentItem->id,
                    'receipt_number' => $d->receipt_number ?? "REC-{$paymentItem->id}",
                    'amount' => (float) $paymentItem->amount,
                    'total_pledged' => (float) ($d->pledged_amount ?? $d->amount ?? $paymentItem->amount),
                    'payment_method' => $paymentItem->payment_method,
                    'payment_date' => $paymentItem->payment_date,
                    'donated_at' => $paymentItem->payment_date,
                    'donor_name' => $d->household->name ?? 'Devotee',
                    'household' => $d->household ?? null,
                    'event' => $d->event ?? null,
                ];
            })->values()->toArray();

            $handoversList = $collectorHandovers->map(function ($h) {
                return [
                    'id' => $h->id,
                    'amount' => (float) $h->amount,
                    'handover_date' => $h->handover_date,
                    'reference_number' => $h->reference_number,
                    'received_by_name' => $h->receiver->name ?? 'Admin / Treasurer',
                    'notes' => $h->notes,
                ];
            })->values()->toArray();

            $collectorsSummary[] = [
                'collector_id' => $collectorId ? (int) $collectorId : null,
                'collector_name' => $collectorUser->name ?? 'Direct / Counter Collection',
                'collector_mobile' => $collectorUser->mobile ?? $collectorUser->email ?? '—',
                'total_amount' => $cTotal,
                'cash_amount' => $cCash,
                'online_amount' => $cOnline,
                'upi_amount' => $cUpi,
                'bank_amount' => $cBank,
                'other_amount' => $cOther,
                'total_cash_handed_over' => $totalHandedOver,
                'cash_in_hand' => $cashInHand,
                'handover_status' => $handoverStatus,
                'receipts_count' => count($donationsList),
                'donations' => $donationsList,
                'handovers' => $handoversList,
            ];
        }

        // Sort collectors by cash in hand desc then total collected desc
        usort($collectorsSummary, function ($a, $b) {
            if ($b['cash_in_hand'] != $a['cash_in_hand']) {
                return $b['cash_in_hand'] <=> $a['cash_in_hand'];
            }
            return $b['total_amount'] <=> $a['total_amount'];
        });

        // 3. Payment Methods Breakdown
        $paymentMethodsBreakdown = [
            'cash' => [
                'label' => 'Cash',
                'amount' => $cashAmount,
                'count' => $payments->where('payment_method', 'cash')->count(),
            ],
            'upi' => [
                'label' => 'UPI / QR Code',
                'amount' => $upiAmount,
                'count' => $payments->where('payment_method', 'upi')->count(),
            ],
            'bank_transfer' => [
                'label' => 'Bank Transfer',
                'amount' => $bankAmount,
                'count' => $payments->where('payment_method', 'bank_transfer')->count(),
            ],
            'other' => [
                'label' => 'Other / Cheque',
                'amount' => $otherAmount,
                'count' => $payments->whereNotIn('payment_method', ['cash', 'upi', 'bank_transfer'])->count(),
            ],
        ];

        // 4. Daily Trend Breakdown (if multi-day)
        $dailyTrends = [];
        $groupedByDate = $payments->groupBy(function ($item) {
            return date('Y-m-d', strtotime($item->payment_date ?? $item->created_at));
        });

        foreach ($groupedByDate as $dateKey => $dayItems) {
            $dCash = (float) $dayItems->where('payment_method', 'cash')->sum('amount');
            $dOnline = (float) $dayItems->whereIn('payment_method', ['upi', 'bank_transfer', 'other'])->sum('amount');
            $dailyTrends[] = [
                'date' => $dateKey,
                'total_amount' => (float) $dayItems->sum('amount'),
                'cash_amount' => $dCash,
                'online_amount' => $dOnline,
                'receipts_count' => $dayItems->count(),
            ];
        }
        $organization = \App\Models\Organization::find($organizationId);

        // 5. Complete Flat List of all donor collections (DESC order: newest entry first)
        $allDonations = $payments->map(function ($p, $idx) {
            $d = $p->donation;
            $collectorUser = $p->collector ?? $d->collector ?? null;
            $donorHousehold = $d->household ?? null;

            return [
                'id' => $p->id,
                'donation_id' => $d->id ?? null,
                'payment_id' => $p->id,
                'receipt_number' => $d->receipt_number ?? "REC-{$p->id}",
                'amount' => (float) $p->amount,
                'total_pledged' => (float) ($d->pledged_amount ?? $d->amount ?? $p->amount),
                'payment_method' => $p->payment_method ?? 'cash',
                'payment_date' => $p->payment_date,
                'donated_at' => $p->payment_date,
                'created_at' => $p->created_at ? $p->created_at->toIso8601String() : null,
                'donor_name' => $donorHousehold->name ?? 'Devotee / Donor',
                'donor_mobile' => $donorHousehold->mobile ?? null,
                'donor_address' => $donorHousehold->address ?? $donorHousehold->city ?? null,
                'household' => $donorHousehold,
                'event_name' => $d->event->name ?? 'General Donation',
                'event' => $d->event ?? null,
                'collector_name' => $collectorUser->name ?? 'Direct / Counter',
                'collector' => $collectorUser,
                'notes' => $p->notes ?? $d->notes ?? null,
            ];
        })->values()->toArray();

        return [
            'organization' => [
                'id' => $organization->id ?? $organizationId,
                'name' => $organization->name ?? 'Community Donation',
                'address' => $organization->address ?? null,
                'phone' => $organization->phone ?? null,
                'email' => $organization->email ?? null,
            ],
            'filter' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'event_id' => $filters['event_id'] ?? null,
                'collector_id' => $filters['collector_id'] ?? null,
            ],
            'summary' => [
                'total_amount' => $totalAmount,
                'cash_amount' => $cashAmount,
                'online_amount' => $onlineAmount,
                'upi_amount' => $upiAmount,
                'bank_amount' => $bankAmount,
                'other_amount' => $otherAmount,
                'total_cash_handed_over' => $totalCashHandedOverOverall,
                'total_cash_in_hand' => max(0.0, (float) array_sum(array_column($collectorsSummary, 'cash_in_hand'))),
                'total_receipts' => $totalReceipts,
                'total_households' => $totalHouseholds,
                'collectors_count' => count($collectorsSummary),
            ],
            'donations' => $allDonations,
            'collectors' => $collectorsSummary,
            'payment_methods' => $paymentMethodsBreakdown,
            'daily_trends' => $dailyTrends,
        ];
    }

    /**
     * Generate PDF statement for daily collection report.
     */
    public function dailyCollectionPdf(
        int $organizationId,
        array $filters = []
    ) {
        $report = $this->dailyCollectionReport($organizationId, $filters);
        $organization = \App\Models\Organization::find($organizationId);

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView(
            'pdf.daily_collection',
            [
                'report' => $report,
                'organization' => $organization,
                'filters' => $report['filter'],
                'summary' => $report['summary'],
                'donations' => $report['donations'],
                'collectors' => $report['collectors'],
                'payment_methods' => $report['payment_methods'],
            ]
        );

        $pdf->setPaper('A4', 'portrait');

        return $pdf;
    }

    /**
     * Comprehensive Event-wise Financial Statement & Audit Balance Sheet Report.
     */
    public function eventFinancialReport(
        int $organizationId,
        array $filters = []
    ): array {
        $org = \App\Models\Organization::findOrFail($organizationId);

        $eventId = isset($filters['event_id']) && $filters['event_id'] !== '' && $filters['event_id'] !== 'all'
            ? (int) $filters['event_id']
            : null;

        $dateFrom = $filters['date_from'] ?? null;
        $dateTo = $filters['date_to'] ?? null;

        // 1. Event Details
        $event = null;
        if ($eventId) {
            $event = \App\Models\Event::where('organization_id', $organizationId)->find($eventId);
        }

        // 2. Query Donations
        $donationQuery = Donation::with(['household', 'payments'])
            ->where('organization_id', $organizationId)
            ->where('status', 'completed');

        if ($eventId) {
            $donationQuery->where('event_id', $eventId);
        }
        if ($dateFrom) {
            $donationQuery->whereDate('donated_at', '>=', $dateFrom);
        }
        if ($dateTo) {
            $donationQuery->whereDate('donated_at', '<=', $dateTo);
        }

        $donations = $donationQuery->get();

        // Compute Donation Metrics
        $totalPledged = 0.0;
        $totalCollected = 0.0;
        $donorDuesPending = 0.0;
        $cashCollected = 0.0;
        $onlineCollected = 0.0;
        $fullyPaidCount = 0;
        $partialCount = 0;
        $unpaidCount = 0;
        $uniqueHouseholds = [];

        foreach ($donations as $d) {
            $p = (float) ($d->pledged_amount > 0 ? $d->pledged_amount : $d->amount);
            $pd = (float) ($d->paid_amount > 0 ? $d->paid_amount : ($d->payments->sum('amount') ?: $d->amount));
            $rem = max(0.0, $p - $pd);

            $totalPledged += $p;
            $totalCollected += $pd;
            $donorDuesPending += $rem;

            if ($d->household_id) {
                $uniqueHouseholds[$d->household_id] = true;
            }

            if ($pd >= $p && $p > 0) {
                $fullyPaidCount++;
            } elseif ($pd > 0 && $pd < $p) {
                $partialCount++;
            } else {
                $unpaidCount++;
            }

            // Inflow mode calculation from individual payment tranches if available
            if ($d->payments && $d->payments->isNotEmpty()) {
                foreach ($d->payments as $pmt) {
                    if ($pmt->payment_method === 'cash') {
                        $cashCollected += (float) $pmt->amount;
                    } else {
                        $onlineCollected += (float) $pmt->amount;
                    }
                }
            } else {
                if ($d->payment_method === 'cash') {
                    $cashCollected += $pd;
                } else {
                    $onlineCollected += $pd;
                }
            }
        }

        // 3. Query Expenses
        $expenseQuery = \App\Models\Expense::with('payments')
            ->where('organization_id', $organizationId)
            ->where('status', 'completed');

        if ($eventId) {
            $expenseQuery->where('event_id', $eventId);
        }
        if ($dateFrom) {
            $expenseQuery->whereDate('expense_date', '>=', $dateFrom);
        }
        if ($dateTo) {
            $expenseQuery->whereDate('expense_date', '<=', $dateTo);
        }

        $expenses = $expenseQuery->get();

        $totalContracted = 0.0;
        $totalExpensePaid = 0.0;
        $vendorLiabilitiesPending = 0.0;
        $cashExpensePaid = 0.0;
        $onlineExpensePaid = 0.0;
        $categoryBreakdownMap = [];

        $expenseItems = [];

        foreach ($expenses as $exp) {
            $c = (float) ($exp->total_amount > 0 ? $exp->total_amount : $exp->amount);
            $pd = (float) ($exp->paid_amount > 0 ? $exp->paid_amount : ($exp->payments->sum('amount') ?: $exp->amount));
            $rem = max(0.0, $c - $pd);

            $totalContracted += $c;
            $totalExpensePaid += $pd;
            $vendorLiabilitiesPending += $rem;

            // Mode split
            if ($exp->payments && $exp->payments->isNotEmpty()) {
                foreach ($exp->payments as $epmt) {
                    if ($epmt->payment_method === 'cash') {
                        $cashExpensePaid += (float) $epmt->amount;
                    } else {
                        $onlineExpensePaid += (float) $epmt->amount;
                    }
                }
            } else {
                if ($exp->payment_method === 'cash') {
                    $cashExpensePaid += $pd;
                } else {
                    $onlineExpensePaid += $pd;
                }
            }

            // Category Aggregation
            $catName = $exp->category ? ucfirst(str_replace('_', ' ', $exp->category)) : 'General Expense';
            if (!isset($categoryBreakdownMap[$catName])) {
                $categoryBreakdownMap[$catName] = [
                    'category' => $catName,
                    'total_contracted' => 0.0,
                    'total_paid' => 0.0,
                    'balance_due' => 0.0,
                    'count' => 0,
                ];
            }
            $categoryBreakdownMap[$catName]['total_contracted'] += $c;
            $categoryBreakdownMap[$catName]['total_paid'] += $pd;
            $categoryBreakdownMap[$catName]['balance_due'] += $rem;
            $categoryBreakdownMap[$catName]['count']++;

            $expenseItems[] = [
                'id' => $exp->id,
                'category' => $catName,
                'vendor_name' => $exp->vendor_name ?: '—',
                'description' => $exp->description ?: '—',
                'total_amount' => $c,
                'paid_amount' => $pd,
                'remaining_amount' => $rem,
                'payment_status' => $exp->payment_status ?: ($pd >= $c ? 'paid' : ($pd > 0 ? 'partially_paid' : 'unpaid')),
                'payment_method' => $exp->payment_method ?: 'cash',
                'expense_date' => $exp->expense_date ? $exp->expense_date->format('Y-m-d H:i:s') : null,
            ];
        }

        // Calculate Category Percentages
        $categoriesList = array_values($categoryBreakdownMap);
        foreach ($categoriesList as &$catItem) {
            $catItem['percentage'] = $totalContracted > 0
                ? round(($catItem['total_contracted'] / $totalContracted) * 100, 1)
                : 0.0;
        }
        unset($catItem);

        // Sort categories by total contracted desc
        usort($categoriesList, fn($a, $b) => $b['total_contracted'] <=> $a['total_contracted']);

        // 4. Financial Balance Sheet Calculation
        $cashInHand = round($cashCollected - $cashExpensePaid, 2);
        $onlineInBank = round($onlineCollected - $onlineExpensePaid, 2);
        $netInHandBalance = round($totalCollected - $totalExpensePaid, 2);
        $projectedNetSurplus = round($totalPledged - $totalContracted, 2);

        $netCoverageLiquidity = round(($netInHandBalance + $donorDuesPending) - $vendorLiabilitiesPending, 2);

        return [
            'organization' => [
                'id' => $org->id,
                'name' => $org->name,
                'address' => $org->address,
                'mobile' => $org->mobile,
                'email' => $org->email,
            ],
            'event' => $event ? [
                'id' => $event->id,
                'name' => $event->name,
                'type' => $event->type,
                'target_amount' => (float) $event->target_amount,
                'status' => $event->status,
                'start_date' => $event->start_date ? $event->start_date->format('Y-m-d') : null,
                'end_date' => $event->end_date ? $event->end_date->format('Y-m-d') : null,
                'description' => $event->description,
            ] : null,
            'filter' => [
                'event_id' => $eventId,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
            'income' => [
                'total_pledged' => round($totalPledged, 2),
                'total_collected' => round($totalCollected, 2),
                'cash_collected' => round($cashCollected, 2),
                'online_collected' => round($onlineCollected, 2),
                'donor_dues_pending' => round($donorDuesPending, 2),
                'collection_rate_percentage' => $totalPledged > 0 ? round(($totalCollected / $totalPledged) * 100, 1) : 100.0,
                'total_receipts_count' => $donations->count(),
                'unique_households_count' => count($uniqueHouseholds),
                'fully_paid_count' => $fullyPaidCount,
                'partial_count' => $partialCount,
                'unpaid_count' => $unpaidCount,
            ],
            'expenses' => [
                'total_contracted' => round($totalContracted, 2),
                'total_paid' => round($totalExpensePaid, 2),
                'cash_paid' => round($cashExpensePaid, 2),
                'online_paid' => round($onlineExpensePaid, 2),
                'vendor_liabilities_pending' => round($vendorLiabilitiesPending, 2),
                'settlement_rate_percentage' => $totalContracted > 0 ? round(($totalExpensePaid / $totalContracted) * 100, 1) : 100.0,
                'expenses_count' => $expenses->count(),
                'categories' => $categoriesList,
                'items' => $expenseItems,
            ],
            'balance_sheet' => [
                'cash_in_hand' => $cashInHand,
                'online_in_bank' => $onlineInBank,
                'net_in_hand_balance' => $netInHandBalance,
                'projected_net_surplus' => $projectedNetSurplus,
                'is_surplus' => $netInHandBalance >= 0,
                'vendor_dues_to_pay' => round($vendorLiabilitiesPending, 2),
                'donor_pledges_to_collect' => round($donorDuesPending, 2),
                'net_coverage_liquidity' => $netCoverageLiquidity,
            ],
            'audit_metadata' => [
                'generated_at' => now()->format('Y-m-d H:i:s'),
                'generated_by' => auth()->user()?->name ?? 'Administrator',
            ],
        ];
    }
}
