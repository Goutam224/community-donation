<?php

namespace App\Services;

use App\Models\Donation;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class DonationReceiptService
{
    /**
     * Get receipt data for a donation.
     */
    public function getReceipt(
        ?int $organizationId,
        int $donationId
    ): array {
        $query = Donation::query()->where('id', $donationId);

        if ($organizationId) {
            $query->where('organization_id', $organizationId);
        }

        $donation = $query
            ->with([
                'organization',
                'household',
                'event',
                'collector',
            ])
            ->first();

        if (!$donation) {
            throw (new ModelNotFoundException)
                ->setModel(
                    Donation::class,
                    [$donationId]
                );
        }

        return [
            'receipt' => [
                'number' =>
                    $donation->receipt_number,

                'date' =>
                    $donation->donated_at ? \Carbon\Carbon::parse($donation->donated_at)->format('Y-m-d H:i:s') : null,
            ],

            'organization' => [
                'id' =>
                    $donation->organization->id,

                'name' =>
                    $donation->organization->name,

                'address' =>
                    $donation->organization->address ?? null,

                'mobile' =>
                    $donation->organization->mobile ?? null,
            ],

            'donor' => [
                'household_id' =>
                    $donation->household->id,

                'house_number' =>
                    $donation->household->house_number,

                'name' =>
                    $donation->household->name,

                'mobile' =>
                    $donation->household->mobile,

                'address' =>
                    $donation->household->address,
            ],

            'event' => [
                'id' =>
                    $donation->event->id,

                'name' =>
                    $donation->event->name,

                'type' =>
                    $donation->event->type,
            ],

            'payment' => [
                'amount' => (float) ($donation->paid_amount > 0 ? $donation->paid_amount : $donation->amount),
                'total_amount' => (float) ($donation->pledged_amount > 0 ? $donation->pledged_amount : $donation->amount),
                'pledged_amount' => (float) ($donation->pledged_amount > 0 ? $donation->pledged_amount : $donation->amount),
                'paid_amount' => (float) $donation->paid_amount,
                'remaining_amount' => (float) $donation->remaining_amount,
                'payment_status' => $donation->payment_status ?? ($donation->paid_amount >= $donation->pledged_amount ? 'paid' : ($donation->paid_amount > 0 ? 'partially_paid' : 'unpaid')),
                'payment_method' => $donation->payment_method,
                'status' => $donation->status,
                'payments' => $donation->payments,
            ],

            'collector' => [
                'id' =>
                    $donation->collector->id,

                'name' =>
                    $donation->collector->name,

                'mobile' =>
                    $donation->collector->mobile,
            ],

            'notes' =>
                $donation->notes,
        ];
    }
}