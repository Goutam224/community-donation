<?php

namespace App\Services;

use App\Models\CashHandover;
use App\Models\DonationPayment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CashHandoverService
{
    /**
     * Get list of cash handovers with filters.
     */
    public function getHandovers(int $organizationId, array $filters = []): array
    {
        $query = CashHandover::query()
            ->where('organization_id', $organizationId)
            ->with(['collector', 'receiver', 'event'])
            ->orderBy('handover_date', 'desc')
            ->orderBy('id', 'desc');

        if (!empty($filters['collector_id'])) {
            $query->where('collector_id', $filters['collector_id']);
        }

        if (!empty($filters['received_by'])) {
            $query->where('received_by', $filters['received_by']);
        }

        if (!empty($filters['event_id'])) {
            $query->where('event_id', $filters['event_id']);
        }

        if (!empty($filters['date_from'])) {
            $query->whereDate('handover_date', '>=', $filters['date_from']);
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate('handover_date', '<=', $filters['date_to']);
        }

        $handovers = $query->get();

        $totalHandedOver = (float) $handovers->sum('amount');
        $count = $handovers->count();

        return [
            'total_amount' => $totalHandedOver,
            'total_count' => $count,
            'data' => $handovers,
        ];
    }

    /**
     * Record a new cash handover from a collector to an admin/treasurer.
     */
    public function recordHandover(int $organizationId, array $data, ?int $currentUserId = null): CashHandover
    {
        return DB::transaction(function () use ($organizationId, $data, $currentUserId) {
            $collectorId = (int) $data['collector_id'];
            $amount = (float) $data['amount'];
            $receivedBy = !empty($data['received_by']) ? (int) $data['received_by'] : $currentUserId;
            $eventId = !empty($data['event_id']) ? (int) $data['event_id'] : null;
            $handoverDate = !empty($data['handover_date']) ? $data['handover_date'] : now();
            $notes = $data['notes'] ?? null;

            // 1. Calculate all-time cash collected by this collector
            $totalCollected = (float) DonationPayment::query()
                ->where('organization_id', $organizationId)
                ->where('collected_by', $collectorId)
                ->where('payment_method', 'cash')
                ->sum('amount');

            // 2. Calculate all-time cash already handed over
            $totalHandedOver = (float) CashHandover::query()
                ->where('organization_id', $organizationId)
                ->where('collector_id', $collectorId)
                ->where('status', 'completed')
                ->sum('amount');

            $currentCashInHand = max(0.0, round($totalCollected - $totalHandedOver, 2));

            if ($currentCashInHand <= 0.001) {
                throw ValidationException::withMessages([
                    'amount' => ['इस कार्यकर्ता के पास कोई शेष नकद नहीं है (₹0 रोकड़)। संपूर्ण संग्रह पहले ही जमा हो चुका है। (This collector has ₹0 cash in hand. All collected cash has already been handed over.)'],
                ]);
            }

            if ($amount > ($currentCashInHand + 0.01)) {
                throw ValidationException::withMessages([
                    'amount' => [
                        sprintf(
                            'सुपुर्दगी राशि (₹%s) हाथ में उपलब्ध नकद (₹%s) से अधिक नहीं हो सकती। (Handover amount ₹%s exceeds available cash in hand ₹%s.)',
                            number_format($amount, 2),
                            number_format($currentCashInHand, 2),
                            number_format($amount, 2),
                            number_format($currentCashInHand, 2)
                        ),
                    ],
                ]);
            }

            // Generate unique voucher / reference number
            $count = CashHandover::where('organization_id', $organizationId)->count() + 1;
            $refNumber = sprintf("HND-%s-%04d", date('Ymd'), $count);

            $handover = CashHandover::create([
                'organization_id' => $organizationId,
                'collector_id' => $collectorId,
                'received_by' => $receivedBy,
                'event_id' => $eventId,
                'amount' => $amount,
                'handover_date' => $handoverDate,
                'payment_method' => 'cash',
                'reference_number' => $refNumber,
                'status' => 'completed',
                'notes' => $notes,
            ]);

            return $handover->load(['collector', 'receiver', 'event']);
        });
    }

    /**
     * Get live collector-wise cash in hand and status.
     */
    public function getCollectorsCashSummary(int $organizationId): array
    {
        // 1. All cash collected by each collector
        $cashPayments = DonationPayment::query()
            ->where('organization_id', $organizationId)
            ->where('payment_method', 'cash')
            ->select('collected_by', DB::raw('SUM(amount) as total_cash_collected'), DB::raw('COUNT(id) as cash_transactions_count'))
            ->groupBy('collected_by')
            ->get()
            ->keyBy('collected_by');

        // 2. All cash handed over by each collector
        $cashHandovers = CashHandover::query()
            ->where('organization_id', $organizationId)
            ->where('status', 'completed')
            ->select('collector_id', DB::raw('SUM(amount) as total_cash_handed_over'), DB::raw('COUNT(id) as handovers_count'))
            ->groupBy('collector_id')
            ->get()
            ->keyBy('collector_id');

        // 3. All collectors and users in organization
        $allUserIds = $cashPayments->keys()->merge($cashHandovers->keys())->filter()->unique();
        $users = User::whereIn('id', $allUserIds)->get()->keyBy('id');

        $collectors = [];
        $overallCollected = 0.0;
        $overallHandedOver = 0.0;
        $overallInHand = 0.0;

        foreach ($allUserIds as $userId) {
            $user = $users->get($userId);
            $collected = (float) ($cashPayments->get($userId)->total_cash_collected ?? 0);
            $handedOver = (float) ($cashHandovers->get($userId)->total_cash_handed_over ?? 0);

            // If collector has no collections left, sync/remove orphan handovers
            if ($collected <= 0.001 && $handedOver > 0) {
                $this->syncCollectorHandovers($organizationId, $userId);
                $handedOver = 0.0;
            }

            // Only list collectors who have collections or active balance
            if ($collected <= 0.001 && $handedOver <= 0.001) {
                continue;
            }

            $inHand = max(0.0, $collected - $handedOver);

            $status = 'no_cash';
            if ($collected > 0) {
                if ($inHand <= 0.001) {
                    $status = 'settled'; // All cash handed over
                } elseif ($handedOver > 0) {
                    $status = 'partial'; // Some handed over, some remaining in hand
                } else {
                    $status = 'pending'; // Entire cash pending in hand
                }
            }

            $overallCollected += $collected;
            $overallHandedOver += $handedOver;
            $overallInHand += $inHand;

            $collectors[] = [
                'collector_id' => $userId,
                'collector_name' => $user->name ?? "User #{$userId}",
                'collector_mobile' => $user->mobile ?? $user->email ?? '—',
                'total_cash_collected' => $collected,
                'total_cash_handed_over' => $handedOver,
                'cash_in_hand' => $inHand,
                'handover_status' => $status,
                'transactions_count' => (int) ($cashPayments->get($userId)->cash_transactions_count ?? 0),
                'handovers_count' => (int) ($cashHandovers->get($userId)->handovers_count ?? 0),
            ];
        }

        usort($collectors, fn($a, $b) => $b['cash_in_hand'] <=> $a['cash_in_hand']);

        return [
            'overall_total_cash_collected' => $overallCollected,
            'overall_total_cash_handed_over' => $overallHandedOver,
            'overall_total_cash_in_hand' => $overallInHand,
            'collectors' => $collectors,
        ];
    }

    /**
     * Synchronize and clean up orphan or excess handovers when donations/households are deleted.
     */
    public function syncCollectorHandovers(int $organizationId, int $collectorId): void
    {
        $totalCollected = (float) DonationPayment::query()
            ->where('organization_id', $organizationId)
            ->where('collected_by', $collectorId)
            ->where('payment_method', 'cash')
            ->sum('amount');

        // If total collected is 0, soft-delete all handovers for this collector
        if ($totalCollected <= 0.001) {
            CashHandover::query()
                ->where('organization_id', $organizationId)
                ->where('collector_id', $collectorId)
                ->delete();
            return;
        }

        // If total handed over exceeds total active collections, soft-delete excess handovers
        $handovers = CashHandover::query()
            ->where('organization_id', $organizationId)
            ->where('collector_id', $collectorId)
            ->orderBy('id', 'desc')
            ->get();

        $currentHandedOver = (float) $handovers->sum('amount');
        if ($currentHandedOver > ($totalCollected + 0.001)) {
            $excess = $currentHandedOver - $totalCollected;
            foreach ($handovers as $h) {
                if ($excess <= 0.001) break;
                if ($h->amount <= $excess) {
                    $excess -= $h->amount;
                    $h->delete();
                } else {
                    $h->amount -= $excess;
                    $h->save();
                    $excess = 0;
                }
            }
        }
    }

    /**
     * Delete an individual handover record.
     */
    public function deleteHandover(int $organizationId, int $handoverId): void
    {
        $handover = CashHandover::query()
            ->where('organization_id', $organizationId)
            ->findOrFail($handoverId);

        $handover->delete();
    }
}
