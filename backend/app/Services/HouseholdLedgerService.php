<?php

namespace App\Services;

use App\Models\Household;
use App\Models\Donation;

class HouseholdLedgerService
{
    public function getLedger(
        int $organizationId,
        int $householdId
    ): array {
        $household = Household::query()
            ->where('organization_id', $organizationId)
            ->findOrFail($householdId);

        $donations = Donation::query()
            ->with('event')
            ->where('organization_id', $organizationId)
            ->where('household_id', $householdId)
            ->where('status', 'completed')
            ->latest('donated_at')
            ->get();

        return [
            'household' => [
                'id' => $household->id,
                'name' => $household->name,
                'mobile' => $household->mobile,
                'house_number' => $household->house_number,
            ],

            'summary' => [
                'total_donations' => (float) $donations->sum('amount'),
                'donation_count' => $donations->count(),
                'last_donation_date' => optional(
                    $donations->first()
                )->donated_at,
            ],

            'donations' => $donations->map(function ($donation) {
                return [
                    'id' => $donation->id,
                    'receipt_number' => $donation->receipt_number,
                    'amount' => (float) $donation->amount,
                    'donated_at' => $donation->donated_at,
                    'event' => $donation->event?->name,
                    'payment_method' => $donation->payment_method,
                ];
            })->values(),
        ];
    }
}