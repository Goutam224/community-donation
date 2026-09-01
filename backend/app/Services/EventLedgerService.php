<?php

namespace App\Services;

use App\Models\Event;
use App\Models\Donation;
use App\Models\Expense;

class EventLedgerService
{
    public function getLedger(
        int $organizationId,
        int $eventId
    ): array {

        $event = Event::query()
            ->where('organization_id', $organizationId)
            ->findOrFail($eventId);

        $donations = Donation::query()
            ->with('household')
            ->where('organization_id', $organizationId)
            ->where('event_id', $eventId)
            ->where('status', 'completed')
            ->latest('donated_at')
            ->get();

        $expenses = Expense::query()
            ->where('organization_id', $organizationId)
            ->where('event_id', $eventId)
            ->where('status', 'completed')
            ->latest('expense_date')
            ->get();

        $totalDonation = $donations->sum('amount');
        $totalExpense = $expenses->sum('amount');

        return [
            'event' => [
                'id' => $event->id,
                'name' => $event->name,
                'type' => $event->type,
                'target_amount' => (float) $event->target_amount,
                'status' => $event->status,
            ],

            'summary' => [
                'total_donations' => (float) $totalDonation,
                'total_expenses' => (float) $totalExpense,
                'balance' => (float) ($totalDonation - $totalExpense),
                'donation_count' => $donations->count(),
                'expense_count' => $expenses->count(),
            ],

            'donations' => $donations->map(function ($donation) {
                return [
                    'id' => $donation->id,
                    'receipt_number' => $donation->receipt_number,
                    'amount' => (float) $donation->amount,
                    'donated_at' => $donation->donated_at,
                    'household' => $donation->household?->name,
                ];
            })->values(),

            'expenses' => $expenses->map(function ($expense) {
                return [
                    'id' => $expense->id,
                    'category' => $expense->category,
                    'description' => $expense->description,
                    'amount' => (float) $expense->amount,
                    'expense_date' => $expense->expense_date,
                ];
            })->values(),
        ];
    }
}