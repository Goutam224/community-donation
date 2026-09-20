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
            $cleanSearch = preg_replace('/\s+/', ' ', $search);
            $terms = array_filter(explode(' ', $cleanSearch));

            $query->where(function ($q) use ($search, $terms) {
                $q->where(
                    'receipt_number',
                    'like',
                    "%{$search}%"
                )
                ->orWhere('payment_method', 'like', "%{$search}%")
                ->orWhereHas('household', function ($householdQuery) use ($search, $terms) {
                    $householdQuery
                        ->where('name', 'like', "%{$search}%")
                        ->orWhere('mobile', 'like', "%{$search}%")
                        ->orWhere('house_number', 'like', "%{$search}%");

                    if (count($terms) > 1) {
                        $householdQuery->orWhere(function ($sub) use ($terms) {
                            foreach ($terms as $term) {
                                $sub->where('name', 'like', "%{$term}%");
                            }
                        });
                    }
                })
                ->orWhereHas('event', function ($eventQuery) use ($search) {
                    $eventQuery->where('name', 'like', "%{$search}%");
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

        // Handle payment_status filter (paid, partially_paid, unpaid)
        $paymentStatus = $filters['payment_status'] ?? (in_array($filters['status'] ?? '', ['paid', 'partially_paid', 'unpaid']) ? $filters['status'] : null);
        if (!empty($paymentStatus)) {
            $query->where(
                'payment_status',
                $paymentStatus
            );
        }

        // Handle general record status filter (completed, cancelled, etc.)
        if (!empty($filters['status']) && !in_array($filters['status'], ['paid', 'partially_paid', 'unpaid', 'all'])) {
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

        $perPage = 20;
        if (!empty($filters['per_page'])) {
            if ($filters['per_page'] === 'all' || (int) $filters['per_page'] === -1) {
                $perPage = 1000;
            } elseif (is_numeric($filters['per_page'])) {
                $perPage = max(1, min((int) $filters['per_page'], 200));
            }
        }

        $sort = $filters['sort_by'] ?? $filters['order_by'] ?? 'latest_entry';
        if ($sort === 'donated_at') {
            $query->orderBy('donated_at', 'desc')->orderBy('id', 'desc');
        } else {
            // Default: newest entered donation on top (descending by entry id and created_at)
            $query->orderBy('id', 'desc');
        }

        return $query->paginate($perPage);
    }

    /**
     * Get aggregate summary metrics for donations belonging to an organization.
     */
    public function getSummary(int $organizationId, array $filters = []): array
    {
        $query = Donation::query()->where('organization_id', $organizationId);

        if (!empty($filters['event_id'])) {
            $query->where('event_id', $filters['event_id']);
        }

        if (!empty($filters['household_id'])) {
            $query->where('household_id', $filters['household_id']);
        }

        $row = (clone $query)
            ->selectRaw("
                COUNT(*) as total_count,
                COALESCE(SUM(CASE WHEN pledged_amount > 0 THEN pledged_amount ELSE amount END), 0) as pledged,
                COALESCE(SUM(paid_amount), 0) as paid,
                SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) as fully_paid_count,
                SUM(CASE WHEN payment_status = 'partially_paid' THEN 1 ELSE 0 END) as partial_count,
                SUM(CASE WHEN payment_status = 'unpaid' THEN 1 ELSE 0 END) as unpaid_count
            ")
            ->first();

        $pledged = (float) ($row->pledged ?? 0);
        $paid = (float) ($row->paid ?? 0);
        $due = max(0.0, round($pledged - $paid, 2));

        return [
            'pledged' => $pledged,
            'paid' => $paid,
            'due' => $due,
            'totalCount' => (int) ($row->total_count ?? 0),
            'fullyPaidCount' => (int) ($row->fully_paid_count ?? 0),
            'partialCount' => (int) ($row->partial_count ?? 0),
            'unpaidCount' => (int) ($row->unpaid_count ?? 0),
        ];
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
                $household = null;
                $cleanName = preg_replace('/\s+/', ' ', trim($data['name'] ?? ''));
                $hasMobile = !empty($data['mobile']);
                $createNew = !empty($data['create_new_household']);

                // 1. If explicit household_id was passed, verify it belongs to this organization
                if (!empty($data['household_id'])) {
                    $household = Household::query()
                        ->where('organization_id', $organizationId)
                        ->where('id', $data['household_id'])
                        ->first();
                }

                // 2. If no household by ID, check by mobile if mobile is provided
                if (!$household && $hasMobile) {
                    $household = Household::query()
                        ->where('organization_id', $organizationId)
                        ->where('mobile', $data['mobile'])
                        ->latest('id')
                        ->first();

                    if (!$household) {
                        // If a soft-deleted household exists with this mobile number, release its mobile
                        $trashed = Household::onlyTrashed()
                            ->where('organization_id', $organizationId)
                            ->where('mobile', $data['mobile'])
                            ->first();
                        if ($trashed) {
                            $trashed->mobile = "{$trashed->mobile}-DEL-{$trashed->id}-" . time();
                            if ($trashed->alternate_mobile && !str_contains($trashed->alternate_mobile, '-DEL-')) {
                                $trashed->alternate_mobile = "{$trashed->alternate_mobile}-DEL-{$trashed->id}-" . time();
                            }
                            $trashed->saveQuietly();
                        }

                        $household = Household::create([
                            'organization_id' => $organizationId,
                            'name' => $cleanName,
                            'mobile' => $data['mobile'],
                            'address' => $data['address'] ?? null,
                            'status' => 'active',
                        ]);
                    }
                } elseif (!$household) {
                    // 3. No mobile number provided
                    // If user did not explicitly request a new household, check if one exists by name (case-insensitive)
                    if (!$createNew && !empty($cleanName)) {
                        $household = Household::query()
                            ->where('organization_id', $organizationId)
                            ->whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($cleanName)])
                            ->latest('id')
                            ->first();
                    }

                    if (!$household) {
                        $household = Household::create([
                            'organization_id' => $organizationId,
                            'name' => $cleanName,
                            'mobile' => null,
                            'address' => $data['address'] ?? null,
                            'status' => 'active',
                        ]);
                    }
                }

                // If existing household has no address, update it if provided
                if ($household && empty($household->address) && !empty($data['address'])) {
                    $household->address = $data['address'];
                    $household->saveQuietly();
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
                | Calculate New Pledged & Paid Amounts
                |--------------------------------------------------------------------------
                */
                $oldAmount = (float) $donation->amount;
                $oldPaid = (float) $donation->paid_amount;
                $wasFullyPaid = ($donation->payment_status === 'paid' || $oldPaid >= $oldAmount);

                $newAmount = isset($data['amount'])
                    ? (float) $data['amount']
                    : (isset($data['pledged_amount']) ? (float) $data['pledged_amount'] : $oldAmount);

                $data['amount'] = $newAmount;
                $data['pledged_amount'] = $newAmount;

                // Determine new paid amount
                if (isset($data['paid_amount'])) {
                    $newPaid = min($newAmount, max(0.0, (float) $data['paid_amount']));
                } elseif ($wasFullyPaid) {
                    $newPaid = $newAmount;
                } else {
                    $newPaid = min($newAmount, $oldPaid);
                }

                $data['paid_amount'] = $newPaid;

                if ($newPaid <= 0) {
                    $data['payment_status'] = 'unpaid';
                } elseif ($newPaid >= $newAmount) {
                    $data['payment_status'] = 'paid';
                } else {
                    $data['payment_status'] = 'partially_paid';
                }

                /*
                |--------------------------------------------------------------------------
                | Synchronize Linked Payment Records in donation_payments table
                |--------------------------------------------------------------------------
                */
                $payments = $donation->payments()->orderBy('id')->get();
                $newPaymentMethod = $data['payment_method'] ?? $donation->payment_method ?? 'cash';
                $newPaymentDate = !empty($data['donated_at']) ? $data['donated_at'] : $donation->donated_at;

                if ($payments->isEmpty()) {
                    if ($newPaid > 0) {
                        DonationPayment::create([
                            'organization_id' => $organizationId,
                            'donation_id' => $donation->id,
                            'amount' => $newPaid,
                            'is_initial' => true,
                            'payment_method' => $newPaymentMethod,
                            'collected_by' => $donation->collected_by,
                            'payment_date' => $newPaymentDate,
                            'reference_number' => $data['reference_number'] ?? null,
                            'notes' => $newPaid < $newAmount ? 'Initial advance / partial payment' : 'Full donation payment',
                        ]);
                    }
                } elseif ($payments->count() === 1) {
                    $singlePayment = $payments->first();
                    if ($newPaid > 0) {
                        $singlePayment->update([
                            'amount' => $newPaid,
                            'payment_method' => $newPaymentMethod,
                            'payment_date' => $newPaymentDate,
                            'notes' => $data['notes'] ?? $singlePayment->notes,
                        ]);
                    } else {
                        $singlePayment->delete();
                    }
                } else {
                    // Multiple installment payments exist
                    $initialPayment = $payments->where('is_initial', true)->first() ?? $payments->first();
                    $otherPaymentsSum = (float) $payments->where('id', '!=', $initialPayment->id)->sum('amount');
                    $initialNewAmount = max(0.0, round($newPaid - $otherPaymentsSum, 2));

                    $initialPayment->update([
                        'amount' => $initialNewAmount,
                        'payment_method' => $newPaymentMethod,
                        'payment_date' => $newPaymentDate,
                    ]);
                }

                unset(
                    $data['organization_id'],
                    $data['collected_by'],
                    $data['receipt_number'],
                    $data['status']
                );

                $donation->update($data);

                // Re-sync collector's cash handovers so cash-in-hand is recalculated
                if ($donation->collected_by) {
                    $handoverService = app(CashHandoverService::class);
                    $handoverService->syncCollectorHandovers($organizationId, (int) $donation->collected_by);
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

                // Re-sync collector's cash handovers so cash-in-hand is recalculated
                if ($donation->collected_by) {
                    $handoverService = app(CashHandoverService::class);
                    $handoverService->syncCollectorHandovers($organizationId, (int) $donation->collected_by);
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

                // Re-sync collector's cash handovers so cash-in-hand is recalculated
                if ($donation->collected_by) {
                    $handoverService = app(CashHandoverService::class);
                    $handoverService->syncCollectorHandovers($organizationId, (int) $donation->collected_by);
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
     * Soft delete a donation, cascade soft-deleting its payments,
     * and releasing its receipt number so future donations will never collide.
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
            function () use ($organizationId, $donation) {
                $collectorId = $donation->collected_by;

                // 1. Cascade soft-delete all associated payment records
                $donation->payments()->delete();

                // 2. Rename the receipt number of the deleted record so unique index is freed
                $originalReceipt = $donation->receipt_number;
                if (!str_contains($originalReceipt, '-DEL-')) {
                    $donation->receipt_number = "{$originalReceipt}-DEL-" . time() . '-' . rand(100, 999);
                }
                $donation->status = 'cancelled';
                $donation->save();

                // 3. Soft delete the donation record itself
                $donation->delete();

                // 4. Synchronize handovers for this collector to remove orphan/excess handovers
                if ($collectorId) {
                    app(CashHandoverService::class)->syncCollectorHandovers($organizationId, (int) $collectorId);
                }
            }
        );
    }

    /**
     * Generate a unique, collision-proof receipt number.
     */
    private function generateReceiptNumber(
        int $organizationId
    ): string {
        $year = date('Y');
        $prefix = "DON-{$year}-";

        // Fetch highest numeric sequence for current year in organization
        $latestReceipt = Donation::withTrashed()
            ->where('organization_id', $organizationId)
            ->where('receipt_number', 'like', "{$prefix}%")
            ->orderByRaw('CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(receipt_number, "-", 3), "-", -1) AS UNSIGNED) DESC')
            ->value('receipt_number');

        $nextSeq = 1;
        if ($latestReceipt && preg_match('/^DON-\d{4}-(\d+)/', $latestReceipt, $matches)) {
            $nextSeq = ((int) $matches[1]) + 1;
        }

        // Safety verification: Ensure generated receipt_number does not exist in active OR trashed rows
        do {
            $receiptNumber = sprintf("DON-%s-%06d", $year, $nextSeq);
            $exists = Donation::withTrashed()
                ->where('receipt_number', $receiptNumber)
                ->exists();

            if ($exists) {
                $nextSeq++;
            }
        } while ($exists);

        return $receiptNumber;
    }
}