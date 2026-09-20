<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExpenseRequest;
use App\Http\Requests\StoreExpensePaymentRequest;
use App\Http\Requests\UpdateExpenseRequest;
use App\Models\Expense;
use App\Services\ExpenseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function __construct(
        private ExpenseService $expenseService
    ) {
    }

    /**
     * List expenses.
     */
    public function index(
        Request $request
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('expenses.view')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to view expenses.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $filters = $request->only([
            'search',
            'event_id',
            'vendor_name',
            'category',
            'payment_status',
            'payment_method',
            'status',
            'date_from',
            'date_to',
            'per_page',
        ]);

        $expenses = $this->expenseService->list(
            $organizationId,
            $filters
        );

        $summary = $this->expenseService->getSummary(
            $organizationId,
            $filters
        );

        return response()->json([
            'success' => true,
            'message' => 'Expenses retrieved successfully.',
            'data' => $expenses,
            'summary' => $summary,
        ]);
    }

    /**
     * Download or stream PDF statement for expenses with vendor breakdown and event summary.
     */
    public function downloadPdf(
        Request $request
    ) {
        $user = $request->user();

        if (!$user->hasPermission('expenses.view')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to view expenses.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $filters = $request->only([
            'search',
            'event_id',
            'category',
            'payment_status',
            'payment_method',
            'status',
            'date_from',
            'date_to',
            'vendor_name',
        ]);

        $pdf = $this->expenseService->expenseStatementPdf(
            $organizationId,
            $filters
        );

        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        $dateSuffix = $dateFrom && $dateTo
            ? ($dateFrom === $dateTo ? "_{$dateFrom}" : "_{$dateFrom}_to_{$dateTo}")
            : "_" . date('Y-m-d');

        return $pdf->download("expenses_statement{$dateSuffix}.pdf");
    }

    /**
     * Create expense.
     */
    public function store(
        StoreExpenseRequest $request
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('expenses.create')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to create expenses.',
            ], 403);
        }

        $expense = $this->expenseService->create(
            $user->organization_id,
            $user->id,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Expense created successfully.',
            'data' => $expense,
        ], 201);
    }

    /**
     * Show expense.
     */
    public function show(
        Request $request,
        $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('expenses.view')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to view expenses.',
            ], 403);
        }

        $expense = $this->expenseService->find(
            $user->organization_id,
            (int) $id
        );

        return response()->json([
            'success' => true,
            'message' => 'Expense retrieved successfully.',
            'data' => $expense,
        ]);
    }

    /**
     * Update expense.
     */
    public function update(
        UpdateExpenseRequest $request,
        $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('expenses.create')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to update expenses.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $expense = $this->expenseService->find(
            $organizationId,
            (int) $id
        );

        $expense = $this->expenseService->update(
            $organizationId,
            $expense,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Expense updated successfully.',
            'data' => $expense,
        ]);
    }

    /**
     * Add installment payment to expense.
     */
    public function addPayment(
        StoreExpensePaymentRequest $request,
        $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('expenses.create')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to record expense payments.',
            ], 403);
        }

        $expense = $this->expenseService->addPayment(
            $user->organization_id,
            $user->id,
            (int) $id,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Installment payment recorded successfully.',
            'data' => $expense,
        ]);
    }

    /**
     * Delete installment payment from expense.
     */
    public function deletePayment(
        Request $request,
        $id,
        $paymentId
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('expenses.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to delete payments.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $expense = $this->expenseService->deletePayment(
            $organizationId,
            (int) $id,
            (int) $paymentId
        );

        return response()->json([
            'success' => true,
            'message' => 'Installment payment deleted successfully.',
            'data' => $expense,
        ]);
    }

    /**
     * Delete expense.
     */
    public function destroy(
        Request $request,
        $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('expenses.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to delete expenses.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $expense = $this->expenseService->find(
            $organizationId,
            (int) $id
        );

        $this->expenseService->delete(
            $organizationId,
            $expense
        );

        return response()->json([
            'success' => true,
            'message' => 'Expense deleted successfully.',
        ]);
    }
}
