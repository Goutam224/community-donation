<?php

namespace App\Services;

use App\Models\Donation;
use App\Models\DonationPayment;
use App\Models\Event;
use App\Models\Household;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DonationService
{
    /**
     * Get donations belonging to an organization.
     */
    public function list(
        int $organizationId,
        array $filters = []
    ): LengthAwarePaginator {
        $query = Donation::query()
            ->where('organization_id', $organizationId)
            ->with([
                'household',
                'event',
                'collector',
                'payments.collector',
            ]);

        if (!empty($filters['search'])) {
            $search = trim($filters['search']);

            $query->where(function ($q) use ($search) {
                $q->where(
                    'receipt_number',
                    'like',
                    "%{$search}%"
                )
                ->orWhereHas('household', function ($householdQuery) use ($search) {
                    $householdQuery
                        ->where('name', 'like', "%{$search}%")
                        ->orWhere('mobile', 'like', "%{$search}%")
                        ->orWhere('house_number', 'like', "%{$search}%");
                });
            });
        }

        if (!empty($filters['event_id'])) {
            $query->where(
                'event_id',
                $filters['event_id']
            );
        }

        if (!empty($filters['household_id'])) {
            $query->where(
                'household_id',
                $filters['household_id']
            );
        }

        if (!empty($filters['payment_method'])) {
            $query->where(
                'payment_method',
                $filters['payment_method']
            );
        }

        if (!empty($filters['payment_status'])) {
            $query->where(
                'payment_status',
                $filters['payment_status']
            );
        }

        if (!empty($filters['status'])) {
            $query->where(
                'status',
                $filters['status']
            );
        }

        if (!empty($filters['date_from'])) {
            $query->whereDate(
                'donated_at',
                '>=',
                $filters['date_from']
            );
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate(
                'donated_at',
                '<=',
                $filters['date_to']
            );
        }

        return $query
            ->latest('donated_at')
            ->paginate(
                $filters['per_page'] ?? 20
            );
    }

    /**
     * Create a donation.
     */
    public function create(
        int $organizationId,
        int $userId,
        array $data
    ): Donation {
        return DB::transaction(
            function () use (
                $organizationId,
                $userId,
                $data
            ) {
                /*
                |--------------------------------------------------------------------------
                | Get Household
                |--------------------------------------------------------------------------
                */

           $household = Household::query()
    ->where('organization_id', $organizationId)
    ->where('mobile', $data['mobile'])
    ->first();

if (!$household) {

    $household = Household::create([
        'organization_id' => $organizationId,
        'name' => $data['name'],
        'mobile' => $data['mobile'],
        'status' => 'active',
    ]);
}

$data['household_id'] = $household->id;

                /*
                |--------------------------------------------------------------------------
                | Get Event
                |--------------------------------------------------------------------------
                */

                $event = Event::query()
                    ->where('id', $data['event_id'])
                    ->where(
                        'organization_id',
                        $organizationId
                    )
                    ->first();

                if (!$event) {
                    throw ValidationException::withMessages([
                        'event_id' => [
                            'The selected event does not belong to your organization.',
                        ],
                    ]);
                }

                /*
                |--------------------------------------------------------------------------
                | Prevent donations to cancelled events
                |--------------------------------------------------------------------------
                */

                if ($event->status === 'cancelled') {
                    throw ValidationException::withMessages([
                        'event_id' => [
                            'Donations cannot be added to a cancelled event.',
                        ],
                    ]);
                }

                /*
                |--------------------------------------------------------------------------
                | Calculate Pledged & Paid Amounts
                |--------------------------------------------------------------------------
                */
                $rawPledged = isset($data['pledged_amount']) && (float) $data['pledged_amount'] > 0
                    ? (float) $data['pledged_amount']
                    : (float) ($data['amount'] ?? 0);

                if ($rawPledged <= 0) {
                    throw ValidationException::withMessages([
                        'amount' => ['Donation amount must be greater than 0.'],
                    ]);
                }

                $isUnpaid = !empty($data['is_unpaid']) || (isset($data['payment_status']) && $data['payment_status'] === 'unpaid');

                if ($isUnpaid) {
                    $rawPaid = 0.0;
                } elseif (isset($data['paid_amount'])) {
                    $rawPaid = min($rawPledged, max(0.0, (float) $data['paid_amount']));
                } else {
                    $rawPaid = $rawPledged;
                }

                $paymentStatus = 'paid';
                if ($rawPaid <= 0) {
                    $paymentStatus = 'unpaid';
                } elseif ($rawPaid < $rawPledged) {
                    $paymentStatus = 'partially_paid';
                }

                $data['organization_id'] = $organizationId;
                $data['collected_by'] = $userId;
                $data['donated_at'] = $data['donated_at'] ?? now();
                $data['status'] = 'completed';
                $data['pledged_amount'] = $rawPledged;
                $data['paid_amount'] = $rawPaid;
                $data['amount'] = $rawPledged;
                $data['payment_status'] = $paymentStatus;
                $data['receipt_number'] = $this->generateReceiptNumber($organizationId);

                $donation = Donation::create($data);

                /*
                |--------------------------------------------------------------------------
                | Create Initial Payment Record (if paid > 0)
                |--------------------------------------------------------------------------
                */
                if ($rawPaid > 0) {
                    DonationPayment::create([
                        'organization_id' => $organizationId,
                        'donation_id' => $donation->id,
                        'amount' => $rawPaid,
                        'is_initial' => true,
                        'payment_method' => $data['payment_method'] ?? 'cash',
                        'collected_by' => $userId,
                        'payment_date' => $donation->donated_at,
                        'reference_number' => $data['reference_number'] ?? null,
                        'notes' => $rawPaid < $rawPledged ? 'Initial advance / partial donation' : 'Full donation payment',
                    ]);
                }

                return $donation
                    ->fresh()
                    ->load([
                        'organization',
                        'household',
                        'event',
                        'collector',
                        'payments.collector',
                    ]);
            }
        );
    }

    /**
     * Find a donation belonging to an organization.
     */
    public function find(
        int $organizationId,
        int $id
    ): Donation {
        return Donation::query()
            ->where('organization_id', $organizationId)
            ->with([
                'organization',
                'household',
                'event',
                'collector',
                'payments.collector',
            ])
            ->findOrFail($id);
    }

    /**
     * Update a donation / pledge.
     */
    public function update(
        int $organizationId,
        Donation $donation,
        array $data
    ): Donation {
        if ((int) $donation->organization_id !== $organizationId) {
            abort(404);
        }

        return DB::transaction(
            function () use (
                $donation,
                $data,
                $organizationId
            ) {
                if (isset($data['household_id'])) {
                    $householdExists = Household::query()
                        ->where('id', $data['household_id'])
                        ->where('organization_id', $organizationId)
                        ->exists();

                    if (!$householdExists) {
                        throw ValidationException::withMessages([
                            'household_id' => ['The selected household does not belong to your organization.'],
                        ]);
                    }
                }

                if (isset($data['event_id'])) {
                    $event = Event::query()
                        ->where('id', $data['event_id'])
                        ->where('organization_id', $organizationId)
                        ->first();

                    if (!$event) {
                        throw ValidationException::withMessages([
                            'event_id' => ['The selected event does not belong to your organization.'],
                        ]);
                    }

                    if ($event->status === 'cancelled') {
                        throw ValidationException::withMessages([
                            'event_id' => ['Donations cannot be moved to a cancelled event.'],
                        ]);
                    }
                }

                /*
                |--------------------------------------------------------------------------
                | Update Total Pledged & Adjust Status
                |--------------------------------------------------------------------------
                */
                if (isset($data['pledged_amount']) || isset($data['amount'])) {
                    $newPledged = isset($data['pledged_amount']) && (float) $data['pledged_amount'] > 0
                        ? (float) $data['pledged_amount']
                        : (float) ($data['amount'] ?? $donation->pledged_amount);

                    $currentPaid = (float) $donation->payments()->sum('amount');
                    if ($currentPaid == 0 && (float) $donation->paid_amount > 0) {
                        $currentPaid = (float) $donation->paid_amount;
                    }

                    // If user settles pledged down to what was actually paid
                    if ($newPledged < $currentPaid) {
                        $newPledged = $currentPaid;
                    }

                    $data['pledged_amount'] = $newPledged;
                    $data['amount'] = $newPledged;

                    if ($currentPaid <= 0) {
                        $data['payment_status'] = 'unpaid';
                    } elseif ($currentPaid >= $newPledged) {
                        $data['payment_status'] = 'paid';
                    } else {
                        $data['payment_status'] = 'partially_paid';
                    }
                }

                unset(
                    $data['organization_id'],
                    $data['collected_by'],
                    $data['receipt_number'],
                    $data['status']
                );

                $donation->update($data);

                return $donation
                    ->fresh()
                    ->load([
                        'organization',
                        'household',
                        'event',
                        'collector',
                        'payments.collector',
                    ]);
            }
        );
    }

    /**
     * Add an installment payment towards a pledge.
     */
    public function addPayment(
        int $organizationId,
        int $userId,
        int $donationId,
        array $data
    ): Donation {
        return DB::transaction(
            function () use (
                $organizationId,
                $userId,
                $donationId,
                $data
            ) {
                $donation = $this->find($organizationId, $donationId);

                $paymentAmount = (float) $data['amount'];
                if ($paymentAmount <= 0) {
                    throw ValidationException::withMessages([
                        'amount' => ['Payment amount must be greater than 0.'],
                    ]);
                }

                /*
                |--------------------------------------------------------------------------
                | Validate Against Remaining Balance
                |--------------------------------------------------------------------------
                */
                $totalPledged = (float) ($donation->pledged_amount > 0 ? $donation->pledged_amount : $donation->amount);
                $currentPaid = (float) $donation->payments()->sum('amount');
                $remainingBalance = max(0.0, round($totalPledged - $currentPaid, 2));

                if ($totalPledged > 0 && $paymentAmount > $remainingBalance) {
                    throw ValidationException::withMessages([
                        'amount' => [
                            "Installment amount (₹" . number_format($paymentAmount, 2) . ") cannot exceed the remaining balance of ₹" . number_format($remainingBalance, 2) . ".",
                        ],
                    ]);
                }

                /*
                |--------------------------------------------------------------------------
                | Create Payment Record
                |--------------------------------------------------------------------------
                */
                DonationPayment::create([
                    'organization_id' => $organizationId,
                    'donation_id' => $donation->id,
                    'amount' => $paymentAmount,
                    'is_initial' => false,
                    'payment_method' => $data['payment_method'] ?? 'cash',
                    'collected_by' => $userId,
                    'payment_date' => $data['payment_date'] ?? now(),
                    'reference_number' => $data['reference_number'] ?? null,
                    'notes' => $data['notes'] ?? null,
                ]);

                /*
                |--------------------------------------------------------------------------
                | Recalculate Donation Paid Amount & Payment Status
                |--------------------------------------------------------------------------
                */
                $newPaidTotal = (float) $donation->payments()->sum('amount');

                $status = 'unpaid';
                if ($newPaidTotal >= $totalPledged && $totalPledged > 0) {
                    $status = 'paid';
                } elseif ($newPaidTotal > 0) {
                    $status = 'partially_paid';
                }

                $donation->update([
                    'paid_amount' => $newPaidTotal,
                    'payment_status' => $status,
                ]);

                return $donation
                    ->fresh()
                    ->load([
                        'organization',
                        'household',
                        'event',
                        'collector',
                        'payments.collector',
                    ]);
            }
        );
    }

    /**
     * Delete an installment payment.
     */
    public function deletePayment(
        int $organizationId,
        int $donationId,
        int $paymentId
    ): Donation {
        return DB::transaction(
            function () use (
                $organizationId,
                $donationId,
                $paymentId
            ) {
                $donation = $this->find($organizationId, $donationId);

                $payment = DonationPayment::query()
                    ->where('organization_id', $organizationId)
                    ->where('donation_id', $donationId)
                    ->findOrFail($paymentId);

                $payment->delete();

                $newPaidTotal = (float) $donation->payments()->sum('amount');
                $totalPledged = (float) ($donation->pledged_amount > 0 ? $donation->pledged_amount : $donation->amount);

                $status = 'unpaid';
                if ($newPaidTotal >= $totalPledged && $totalPledged > 0) {
                    $status = 'paid';
                } elseif ($newPaidTotal > 0) {
                    $status = 'partially_paid';
                }

                $donation->update([
                    'paid_amount' => $newPaidTotal,
                    'payment_status' => $status,
                ]);

                return $donation
                    ->fresh()
                    ->load([
                        'organization',
                        'household',
                        'event',
                        'collector',
                        'payments.collector',
                    ]);
            }
        );
    }

    /**
     * Soft delete a donation.
     */
    public function delete(
        int $organizationId,
        Donation $donation
    ): void {
        if (
            (int) $donation->organization_id !==
            $organizationId
        ) {
            abort(404);
        }

        DB::transaction(
            function () use ($donation) {
                $donation->delete();
            }
        );
    }

    /**
     * Generate a unique receipt number.
     */
    private function generateReceiptNumber(
        int $organizationId
    ): string {
        do {
            $number = Donation::where(
                'organization_id',
                $organizationId
            )->count() + 1;

            $receiptNumber =
                'DON-' .
                date('Y') .
                '-' .
                str_pad(
                    $number,
                    6,
                    '0',
                    STR_PAD_LEFT
                );
        } while (
            Donation::where(
                'receipt_number',
                $receiptNumber
            )->exists()
        );

        return $receiptNumber;
    }
}