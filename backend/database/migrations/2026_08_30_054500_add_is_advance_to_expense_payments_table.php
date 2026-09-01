<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('expense_payments') && !Schema::hasColumn('expense_payments', 'is_advance')) {
            Schema::table('expense_payments', function (Blueprint $table) {
                $table->boolean('is_advance')->default(false)->after('amount');
            });
        }

        // Mark the earliest payment for each expense as advance
        $expenseIds = DB::table('expense_payments')->select('expense_id')->distinct()->pluck('expense_id');
        foreach ($expenseIds as $expId) {
            $firstPaymentId = DB::table('expense_payments')
                ->where('expense_id', $expId)
                ->whereNull('deleted_at')
                ->orderBy('payment_date', 'asc')
                ->orderBy('id', 'asc')
                ->value('id');

            if ($firstPaymentId) {
                DB::table('expense_payments')->where('id', $firstPaymentId)->update(['is_advance' => true]);
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('expense_payments') && Schema::hasColumn('expense_payments', 'is_advance')) {
            Schema::table('expense_payments', function (Blueprint $table) {
                $table->dropColumn('is_advance');
            });
        }
    }
};
