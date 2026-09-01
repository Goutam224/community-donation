<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Add fields to expenses table
        Schema::table('expenses', function (Blueprint $table) {
            if (!Schema::hasColumn('expenses', 'vendor_name')) {
                $table->string('vendor_name', 150)->nullable()->after('category');
            }
            if (!Schema::hasColumn('expenses', 'total_amount')) {
                $table->decimal('total_amount', 12, 2)->default(0)->after('description');
            }
            if (!Schema::hasColumn('expenses', 'paid_amount')) {
                $table->decimal('paid_amount', 12, 2)->default(0)->after('total_amount');
            }
            if (!Schema::hasColumn('expenses', 'payment_status')) {
                $table->enum('payment_status', ['unpaid', 'partially_paid', 'fully_paid'])
                    ->default('fully_paid')
                    ->after('paid_amount');
            }
        });

        // 2. Create expense_payments table
        if (!Schema::hasTable('expense_payments')) {
            Schema::create('expense_payments', function (Blueprint $table) {
                $table->id();

                $table->foreignId('organization_id')
                    ->constrained('organizations')
                    ->cascadeOnDelete();

                $table->foreignId('expense_id')
                    ->constrained('expenses')
                    ->cascadeOnDelete();

                $table->decimal('amount', 12, 2);

                $table->enum('payment_method', [
                    'cash',
                    'upi',
                    'bank_transfer',
                    'other',
                ])->default('cash');

                $table->foreignId('paid_by')
                    ->constrained('users')
                    ->restrictOnDelete();

                $table->dateTime('payment_date');

                $table->string('reference_number', 100)->nullable();
                $table->text('notes')->nullable();
                $table->json('receipt_images')->nullable();

                $table->timestamps();
                $table->softDeletes();

                $table->index(['organization_id', 'expense_id']);
                $table->index(['organization_id', 'payment_date']);
            });
        }

        // 3. Backfill existing expenses
        $existingExpenses = DB::table('expenses')->whereNull('deleted_at')->get();
        foreach ($existingExpenses as $exp) {
            $total = $exp->total_amount > 0 ? $exp->total_amount : $exp->amount;
            $paid = $exp->paid_amount > 0 ? $exp->paid_amount : $exp->amount;
            $status = ($paid >= $total && $total > 0) ? 'fully_paid' : (($paid > 0) ? 'partially_paid' : 'unpaid');

            DB::table('expenses')->where('id', $exp->id)->update([
                'total_amount' => $total,
                'paid_amount' => $paid,
                'payment_status' => $status,
            ]);

            // Check if payment record already exists
            $paymentCount = DB::table('expense_payments')->where('expense_id', $exp->id)->count();
            if ($paymentCount === 0 && $paid > 0) {
                DB::table('expense_payments')->insert([
                    'organization_id' => $exp->organization_id,
                    'expense_id' => $exp->id,
                    'amount' => $paid,
                    'payment_method' => $exp->payment_method ?? 'cash',
                    'paid_by' => $exp->paid_by,
                    'payment_date' => $exp->expense_date ?? now(),
                    'reference_number' => $exp->reference_number,
                    'notes' => $exp->notes ?? 'Initial payment / disbursement',
                    'receipt_images' => $exp->receipt_images,
                    'created_at' => $exp->created_at ?? now(),
                    'updated_at' => $exp->updated_at ?? now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('expense_payments');

        Schema::table('expenses', function (Blueprint $table) {
            $table->dropColumn(['vendor_name', 'total_amount', 'paid_amount', 'payment_status']);
        });
    }
};
