<?php

namespace App\Services;

use App\Models\Event;
use App\Models\Expense;
use App\Models\ExpensePayment;
use App\Models\Organization;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ExpenseService
{
    /**
     * Get expenses for an organization.
     */
    public function list(
        int $organizationId,
        array $filters = []
    ): LengthAwarePaginator {
        $query = Expense::query()
            ->where(
                'organization_id',
                $organizationId
            )
            ->with([
                'event',
                'payer',
                'payments.payer',
            ]);

        /*
        |--------------------------------------------------------------------------
        | Search
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['search'])) {
            $search = trim($filters['search']);

            $query->where(function ($q) use ($search) {
                $q->where(
                    'category',
                    'like',
                    "%{$search}%"
                )
                ->orWhere(
                    'vendor_name',
                    'like',
                    "%{$search}%"
                )
                ->orWhere(
                    'description',
                    'like',
                    "%{$search}%"
                )
                ->orWhere(
                    'reference_number',
                    'like',
                    "%{$search}%"
                );
            });
        }

        /*
        |--------------------------------------------------------------------------
        | Event Filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['event_id'])) {
            $query->where(
                'event_id',
                $filters['event_id']
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Category Filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['category'])) {
            $query->where(
                'category',
                $filters['category']
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Payment Status Filter (fully_paid, partially_paid, unpaid)
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['payment_status'])) {
            $query->where(
                'payment_status',
                $filters['payment_status']
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Payment Method Filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['payment_method'])) {
            $query->where(
                'payment_method',
                $filters['payment_method']
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Status Filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['status'])) {
            $query->where(
                'status',
                $filters['status']
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Date Filters
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['date_from'])) {
            $query->whereDate(
                'expense_date',
                '>=',
                $filters['date_from']
            );
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate(
                'expense_date',
                '<=',
                $filters['date_to']
            );
        }

        if (!empty($filters['vendor_name'])) {
            $query->where('vendor_name', $filters['vendor_name']);
        }

        $perPage = 20;
        if (!empty($filters['per_page'])) {
            if ($filters['per_page'] === 'all' || (int) $filters['per_page'] === -1) {
                $perPage = 1000;
            } elseif (is_numeric($filters['per_page'])) {
                $perPage = max(1, min((int) $filters['per_page'], 200));
            }
        }

        return $query
            ->orderBy('expense_date', 'desc')
            ->orderBy('id', 'desc')
            ->paginate($perPage);
    }

    /**
     * Get aggregate summary metrics for expenses belonging to an organization.
     */
    public function getSummary(int $organizationId, array $filters = []): array
    {
        $query = Expense::query()->where('organization_id', $organizationId);

        if (!empty($filters['event_id'])) {
            $query->where('event_id', $filters['event_id']);
        }
        if (!empty($filters['date_from'])) {
            $query->whereDate('expense_date', '>=', $filters['date_from']);
        }
        if (!empty($filters['date_to'])) {
            $query->whereDate('expense_date', '<=', $filters['date_to']);
        }
        if (!empty($filters['payment_status'])) {
            $query->where('payment_status', $filters['payment_status']);
        }
        if (!empty($filters['category'])) {
            $query->where('category', $filters['category']);
        }
        if (!empty($filters['vendor_name'])) {
            $query->where('vendor_name', $filters['vendor_name']);
        }

        $row = (clone $query)
            ->selectRaw("
                COUNT(*) as total_count,
                COALESCE(SUM(CASE WHEN total_amount > 0 THEN total_amount ELSE amount END), 0) as total_agreed,
                COALESCE(SUM(CASE WHEN paid_amount > 0 THEN paid_amount ELSE amount END), 0) as total_paid
            ")
            ->first();

        $agreed = (float) ($row->total_agreed ?? 0);
        $paid = (float) ($row->total_paid ?? 0);
        $remaining = max(0.0, round($agreed - $paid, 2));

        $vendors = $this->getVendorSummary($organizationId, $filters);
        $events = $this->getEventSummary($organizationId, $filters);

        return [
            'totalAgreed' => $agreed,
            'totalPaid' => $paid,
            'totalRemaining' => $remaining,
            'totalCount' => (int) ($row->total_count ?? 0),
            'vendors' => $vendors,
            'events' => $events,
        ];
    }

    /**
     * Get vendor-wise summary of expenses (how much contracted, how much paid, how much remaining).
     */
    public function getVendorSummary(int $organizationId, array $filters = []): array
    {
        $query = Expense::query()
            ->where('organization_id', $organizationId)
            ->with('event');

        if (!empty($filters['event_id'])) {
            $query->where('event_id', $filters['event_id']);
        }
        if (!empty($filters['date_from'])) {
            $query->whereDate('expense_date', '>=', $filters['date_from']);
        }
        if (!empty($filters['date_to'])) {
            $query->whereDate('expense_date', '<=', $filters['date_to']);
        }
        if (!empty($filters['category'])) {
            $query->where('category', $filters['category']);
        }
        if (!empty($filters['payment_status'])) {
            $query->where('payment_status', $filters['payment_status']);
        }

        $expenses = $query->get();

        $grouped = $expenses->groupBy(function ($e) {
            $name = trim($e->vendor_name ?? '');
            return $name !== '' ? $name : 'Direct / Counter';
        });

        $vendorList = [];
        foreach ($grouped as $vendorName => $items) {
            $totalBilled = (float) $items->sum(function ($e) {
                return (float) ($e->total_amount > 0 ? $e->total_amount : $e->amount);
            });
            $totalPaid = (float) $items->sum(function ($e) {
                return (float) ($e->paid_amount > 0 ? $e->paid_amount : $e->amount);
            });
            $totalDue = max(0.0, round($totalBilled - $totalPaid, 2));
            $eventNames = $items->pluck('event.name')->filter()->unique()->values()->all();

            $status = 'unpaid';
            if ($totalPaid >= $totalBilled && $totalBilled > 0) {
                $status = 'fully_paid';
            } elseif ($totalPaid > 0) {
                $status = 'partial';
            }

            $vendorList[] = [
                'vendor_name' => $vendorName,
                'count' => $items->count(),
                'total_amount' => $totalBilled,
                'paid_amount' => $totalPaid,
                'remaining_amount' => $totalDue,
                'payment_progress_percentage' => $totalBilled > 0 ? round(($totalPaid / $totalBilled) * 100, 1) : 100.0,
                'status' => $status,
                'events' => $eventNames,
                'latest_expense_date' => $items->max('expense_date'),
            ];
        }

        usort($vendorList, function ($a, $b) {
            return $b['total_amount'] <=> $a['total_amount'];
        });

        return $vendorList;
    }

    /**
     * Get event-wise summary of expenses.
     */
    public function getEventSummary(int $organizationId, array $filters = []): array
    {
        $query = Expense::query()
            ->where('organization_id', $organizationId)
            ->with('event');

        if (!empty($filters['date_from'])) {
            $query->whereDate('expense_date', '>=', $filters['date_from']);
        }
        if (!empty($filters['date_to'])) {
            $query->whereDate('expense_date', '<=', $filters['date_to']);
        }
        if (!empty($filters['payment_status'])) {
            $query->where('payment_status', $filters['payment_status']);
        }

        $expenses = $query->get();

        $grouped = $expenses->groupBy('event_id');
        $eventList = [];

        foreach ($grouped as $eventId => $items) {
            $first = $items->first();
            $eventName = $first->event->name ?? 'General / Non-Event';

            $totalBilled = (float) $items->sum(function ($e) {
                return (float) ($e->total_amount > 0 ? $e->total_amount : $e->amount);
            });
            $totalPaid = (float) $items->sum(function ($e) {
                return (float) ($e->paid_amount > 0 ? $e->paid_amount : $e->amount);
            });
            $totalDue = max(0.0, round($totalBilled - $totalPaid, 2));

            $eventList[] = [
                'event_id' => $eventId,
                'event_name' => $eventName,
                'count' => $items->count(),
                'total_amount' => $totalBilled,
                'paid_amount' => $totalPaid,
                'remaining_amount' => $totalDue,
                'payment_progress_percentage' => $totalBilled > 0 ? round(($totalPaid / $totalBilled) * 100, 1) : 100.0,
            ];
        }

        usort($eventList, function ($a, $b) {
            return $b['total_amount'] <=> $a['total_amount'];
        });

        return $eventList;
    }

    /**
     * Generate PDF statement for expenses with vendor breakdown and event summary.
     */
    public function expenseStatementPdf(
        int $organizationId,
        array $filters = []
    ) {
        $organization = Organization::find($organizationId);

        // Fetch full query for PDF statement (no pagination)
        $query = Expense::query()
            ->where('organization_id', $organizationId)
            ->with(['event', 'payer', 'payments']);

        if (!empty($filters['search'])) {
            $search = trim($filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('category', 'like', "%{$search}%")
                    ->orWhere('vendor_name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('reference_number', 'like', "%{$search}%");
            });
        }
        if (!empty($filters['event_id'])) {
            $query->where('event_id', $filters['event_id']);
        }
        if (!empty($filters['vendor_name'])) {
            $query->where('vendor_name', $filters['vendor_name']);
        }
        if (!empty($filters['category'])) {
            $query->where('category', $filters['category']);
        }
        if (!empty($filters['payment_status'])) {
            $query->where('payment_status', $filters['payment_status']);
        }
        if (!empty($filters['date_from'])) {
            $query->whereDate('expense_date', '>=', $filters['date_from']);
        }
        if (!empty($filters['date_to'])) {
            $query->whereDate('expense_date', '<=', $filters['date_to']);
        }

        $expenses = $query
            ->orderBy('expense_date', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        $summary = $this->getSummary($organizationId, $filters);
        $vendors = $this->getVendorSummary($organizationId, $filters);
        $events = $this->getEventSummary($organizationId, $filters);

        $eventName = null;
        if (!empty($filters['event_id'])) {
            $evt = Event::where('organization_id', $organizationId)->find($filters['event_id']);
            $eventName = $evt ? $evt->name : null;
        }

        $pdf = Pdf::loadView(
            'pdf.expense_statement',
            [
                'organization' => $organization,
                'expenses' => $expenses,
                'summary' => $summary,
                'vendors' => $vendors,
                'events' => $events,
                'filters' => $filters,
                'eventName' => $eventName,
            ]
        );

        $pdf->setPaper('A4', 'portrait');

        return $pdf;
    }

    /**
     * Store uploaded receipt images and return relative paths.
     */
    private function handleUploadedReceiptImages(int $organizationId, array &$data, ?Expense $existingExpense = null): void
    {
        $storedPaths = [];

        // 1. Handle retained existing images (explicitly sent from frontend)
        if (isset($data['existing_receipt_images']) && is_array($data['existing_receipt_images'])) {
            foreach ($data['existing_receipt_images'] as $pathOrUrl) {
                if (is_string($pathOrUrl) && !empty($pathOrUrl)) {
                    $relPath = $pathOrUrl;
                    if (str_contains($pathOrUrl, '/storage/')) {
                        $parts = explode('/storage/', $pathOrUrl);
                        $relPath = end($parts);
                    }
                    $relPath = ltrim($relPath, '/');
                    if (!empty($relPath) && !in_array($relPath, $storedPaths, true)) {
                        $storedPaths[] = $relPath;
                    }
                }
            }
        } elseif ($existingExpense && !array_key_exists('sync_receipt_images', $data) && !array_key_exists('receipt_images', $data) && !array_key_exists('receipt_image', $data)) {
            // Only keep existing if sync was not requested
            if (!empty($existingExpense->receipt_images) && is_array($existingExpense->receipt_images)) {
                $storedPaths = $existingExpense->receipt_images;
            }
        }

        // 2. Handle new multiple uploaded files
        if (isset($data['receipt_images']) && is_array($data['receipt_images'])) {
            foreach ($data['receipt_images'] as $file) {
                if ($file instanceof UploadedFile) {
                    $storedPaths[] = $file->store("expenses/{$organizationId}", 'public');
                } elseif (is_string($file) && !empty($file)) {
                    $relPath = $file;
                    if (str_contains($file, '/storage/')) {
                        $parts = explode('/storage/', $file);
                        $relPath = end($parts);
                    }
                    $relPath = ltrim($relPath, '/');
                    if (!empty($relPath) && !in_array($relPath, $storedPaths, true)) {
                        $storedPaths[] = $relPath;
                    }
                }
            }
        }

        // 3. Handle single uploaded file
        if (isset($data['receipt_image']) && $data['receipt_image'] instanceof UploadedFile) {
            $storedPaths[] = $data['receipt_image']->store("expenses/{$organizationId}", 'public');
            unset($data['receipt_image']);
        }

        // 4. Set final array or null in database
        $data['receipt_images'] = !empty($storedPaths) ? array_values(array_unique($storedPaths)) : null;

        // Clean up temporary control flags
        unset($data['existing_receipt_images'], $data['sync_receipt_images'], $data['receipt_image']);
    }

    /**
     * Create an expense and optional initial advance payment.
     */
    public function create(
        int $organizationId,
        int $userId,
        array $data
    ): Expense {
        return DB::transaction(
            function () use (
                $organizationId,
                $userId,
                $data
            ) {
                /*
                |--------------------------------------------------------------------------
                | Get Event
                |--------------------------------------------------------------------------
                */

                $event = Event::query()
                    ->where(
                        'id',
                        $data['event_id']
                    )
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
                | Prevent expenses on cancelled events
                |--------------------------------------------------------------------------
                */

                if ($event->status === 'cancelled') {
                    throw ValidationException::withMessages([
                        'event_id' => [
                            'Expenses cannot be added to a cancelled event.',
                        ],
                    ]);
                }

                /*
                |--------------------------------------------------------------------------
                | Total & Paid Amount Logic
                |--------------------------------------------------------------------------
                */

                $rawTotal = isset($data['total_amount']) && (float) $data['total_amount'] > 0
                    ? (float) $data['total_amount']
                    : (float) ($data['amount'] ?? 0);

                $rawPaid = isset($data['paid_amount'])
                    ? (float) $data['paid_amount']
                    : (float) ($data['amount'] ?? $rawTotal);

                // Ensure total is at least as large as initial payment if not specified
                if ($rawTotal <= 0) {
                    $rawTotal = $rawPaid;
                }

                $paymentStatus = 'unpaid';
                if ($rawPaid >= $rawTotal && $rawTotal > 0) {
                    $paymentStatus = 'fully_paid';
                } elseif ($rawPaid > 0) {
                    $paymentStatus = 'partially_paid';
                }

                $data['total_amount'] = $rawTotal;
                $data['paid_amount'] = $rawPaid;
                $data['amount'] = $rawTotal; // Base total cost
                $data['payment_status'] = $paymentStatus;

                /*
                |--------------------------------------------------------------------------
                | Set Organization & Payer
                |--------------------------------------------------------------------------
                */

                $data['organization_id'] = $organizationId;
                $data['paid_by'] = $userId;
                $data['expense_date'] = $data['expense_date'] ?? now();
                $data['status'] = 'completed';

                /*
                |--------------------------------------------------------------------------
                | Handle Receipt Invoices
                |--------------------------------------------------------------------------
                */
                $this->handleUploadedReceiptImages($organizationId, $data);

                /*
                |--------------------------------------------------------------------------
                | Create Expense
                |--------------------------------------------------------------------------
                */

                $expense = Expense::create($data);

                /*
                |--------------------------------------------------------------------------
                | Record Initial Advance / Installment Payment
                |--------------------------------------------------------------------------
                */
                if ($rawPaid > 0) {
                    ExpensePayment::create([
                        'organization_id' => $organizationId,
                        'expense_id' => $expense->id,
                        'amount' => $rawPaid,
                        'is_advance' => ($rawPaid < $rawTotal && $rawTotal > 0),
                        'payment_method' => $data['payment_method'] ?? 'cash',
                        'paid_by' => $userId,
                        'payment_date' => $data['expense_date'] ?? now(),
                        'reference_number' => $data['reference_number'] ?? null,
                        'notes' => $data['notes'] ?? ($rawPaid < $rawTotal ? 'Initial advance payment' : 'Full payment'),
                        'receipt_images' => $expense->receipt_images,
                    ]);
                }

                return $expense
                    ->fresh()
                    ->load([
                        'organization',
                        'event',
                        'payer',
                        'payments.payer',
                    ]);
            }
        );
    }

    /**
     * Find an expense belonging to an organization.
     */
    public function find(
        int $organizationId,
        int $id
    ): Expense {
        return Expense::query()
            ->where(
                'organization_id',
                $organizationId
            )
            ->with([
                'organization',
                'event',
                'payer',
                'payments.payer',
            ])
            ->findOrFail($id);
    }

    /**
     * Update an expense.
     */
    public function update(
        int $organizationId,
        Expense $expense,
        array $data
    ): Expense {
        if (
            (int) $expense->organization_id !==
            $organizationId
        ) {
            abort(404);
        }

        return DB::transaction(
            function () use (
                $organizationId,
                $expense,
                $data
            ) {
                /*
                |--------------------------------------------------------------------------
                | If event changes, verify it
                |--------------------------------------------------------------------------
                */

                if (isset($data['event_id'])) {
                    $event = Event::query()
                        ->where(
                            'id',
                            $data['event_id']
                        )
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

                    if ($event->status === 'cancelled') {
                        throw ValidationException::withMessages([
                            'event_id' => [
                                'Expenses cannot be moved to a cancelled event.',
                            ],
                        ]);
                    }
                }

                /*
                |--------------------------------------------------------------------------
                | Update Total Amount & Recalculate Status
                |--------------------------------------------------------------------------
                */

                if (isset($data['total_amount']) || isset($data['amount'])) {
                    $total = isset($data['total_amount']) && (float) $data['total_amount'] > 0
                        ? (float) $data['total_amount']
                        : (float) ($data['amount'] ?? $expense->total_amount);

                    $data['total_amount'] = $total;
                    $data['amount'] = $total;

                    $currentPaid = (float) $expense->paid_amount;
                    if ($currentPaid >= $total && $total > 0) {
                        $data['payment_status'] = 'fully_paid';
                    } elseif ($currentPaid > 0) {
                        $data['payment_status'] = 'partially_paid';
                    } else {
                        $data['payment_status'] = 'unpaid';
                    }
                }

                /*
                |--------------------------------------------------------------------------
                | Handle Receipt Invoices
                |--------------------------------------------------------------------------
                */
                if (
                    array_key_exists('sync_receipt_images', $data) ||
                    array_key_exists('receipt_images', $data) ||
                    array_key_exists('receipt_image', $data) ||
                    array_key_exists('existing_receipt_images', $data)
                ) {
                    $this->handleUploadedReceiptImages($organizationId, $data, $expense);
                }

                /*
                |--------------------------------------------------------------------------
                | Protected fields
                |--------------------------------------------------------------------------
                */

                unset(
                    $data['organization_id'],
                    $data['paid_by'],
                    $data['status'],
                    $data['existing_receipt_images'],
                    $data['sync_receipt_images']
                );

                $expense->update($data);

                return $expense
                    ->fresh()
                    ->load([
                        'organization',
                        'event',
                        'payer',
                        'payments.payer',
                    ]);
            }
        );
    }

    /**
     * Add an installment disbursement payment to an expense.
     */
    public function addPayment(
        int $organizationId,
        int $userId,
        int $expenseId,
        array $data
    ): Expense {
        return DB::transaction(
            function () use (
                $organizationId,
                $userId,
                $expenseId,
                $data
            ) {
                $expense = $this->find($organizationId, $expenseId);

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
                $totalContract = (float) ($expense->total_amount > 0 ? $expense->total_amount : $expense->amount);
                $currentPaid = (float) $expense->payments()->sum('amount');
                $remainingBalance = max(0.0, round($totalContract - $currentPaid, 2));

                if ($totalContract > 0 && $paymentAmount > $remainingBalance) {
                    throw ValidationException::withMessages([
                        'amount' => [
                            "Installment amount (₹" . number_format($paymentAmount, 2) . ") cannot exceed the remaining balance of ₹" . number_format($remainingBalance, 2) . ".",
                        ],
                    ]);
                }

                /*
                |--------------------------------------------------------------------------
                | Handle Uploaded Payment Invoices
                |--------------------------------------------------------------------------
                */
                $this->handleUploadedReceiptImages($organizationId, $data);

                /*
                |--------------------------------------------------------------------------
                | Create Payment Record
                |--------------------------------------------------------------------------
                */
                ExpensePayment::create([
                    'organization_id' => $organizationId,
                    'expense_id' => $expense->id,
                    'amount' => $paymentAmount,
                    'is_advance' => false,
                    'payment_method' => $data['payment_method'] ?? 'cash',
                    'paid_by' => $userId,
                    'payment_date' => $data['payment_date'] ?? now(),
                    'reference_number' => $data['reference_number'] ?? null,
                    'notes' => $data['notes'] ?? null,
                    'receipt_images' => $data['receipt_images'] ?? null,
                ]);

                /*
                |--------------------------------------------------------------------------
                | Recalculate Expense Total Paid & Status
                |--------------------------------------------------------------------------
                */
                $newPaidTotal = (float) $expense->payments()->sum('amount');
                $totalContract = (float) ($expense->total_amount > 0 ? $expense->total_amount : $expense->amount);

                // If payments exceed the original total, adjust total cost automatically
                if ($newPaidTotal > $totalContract && $totalContract > 0) {
                    $totalContract = $newPaidTotal;
                }

                $status = 'unpaid';
                if ($newPaidTotal >= $totalContract && $totalContract > 0) {
                    $status = 'fully_paid';
                } elseif ($newPaidTotal > 0) {
                    $status = 'partially_paid';
                }

                $expense->update([
                    'total_amount' => $totalContract,
                    'paid_amount' => $newPaidTotal,
                    'amount' => $totalContract,
                    'payment_status' => $status,
                ]);

                return $expense
                    ->fresh()
                    ->load([
                        'organization',
                        'event',
                        'payer',
                        'payments.payer',
                    ]);
            }
        );
    }

    /**
     * Delete an installment payment from an expense.
     */
    public function deletePayment(
        int $organizationId,
        int $expenseId,
        int $paymentId
    ): Expense {
        return DB::transaction(
            function () use (
                $organizationId,
                $expenseId,
                $paymentId
            ) {
                $expense = $this->find($organizationId, $expenseId);

                $payment = ExpensePayment::query()
                    ->where('organization_id', $organizationId)
                    ->where('expense_id', $expense->id)
                    ->findOrFail($paymentId);

                $payment->delete();

                /*
                |--------------------------------------------------------------------------
                | Recalculate Expense Paid & Status
                |--------------------------------------------------------------------------
                */
                $newPaidTotal = (float) $expense->payments()->sum('amount');
                $totalContract = (float) ($expense->total_amount > 0 ? $expense->total_amount : $expense->amount);

                $status = 'unpaid';
                if ($newPaidTotal >= $totalContract && $totalContract > 0) {
                    $status = 'fully_paid';
                } elseif ($newPaidTotal > 0) {
                    $status = 'partially_paid';
                }

                $expense->update([
                    'paid_amount' => $newPaidTotal,
                    'payment_status' => $status,
                ]);

                return $expense
                    ->fresh()
                    ->load([
                        'organization',
                        'event',
                        'payer',
                        'payments.payer',
                    ]);
            }
        );
    }

    /**
     * Soft delete an expense.
     */
    public function delete(
        int $organizationId,
        Expense $expense
    ): void {
        if (
            (int) $expense->organization_id !==
            $organizationId
        ) {
            abort(404);
        }

        DB::transaction(
            function () use ($expense) {
                $expense->payments()->delete();
                $expense->delete();
            }
        );
    }
}
