<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Enhance donations table
        Schema::table('donations', function (Blueprint $table) {
            if (!Schema::hasColumn('donations', 'pledged_amount')) {
                $table->decimal('pledged_amount', 12, 2)->nullable()->after('amount');
            }
            if (!Schema::hasColumn('donations', 'paid_amount')) {
                $table->decimal('paid_amount', 12, 2)->default(0)->after('pledged_amount');
            }
            if (!Schema::hasColumn('donations', 'payment_status')) {
                $table->enum('payment_status', ['paid', 'partially_paid', 'unpaid'])
                    ->default('paid')
                    ->after('paid_amount');
            }
        });

        // 2. Backfill existing donations
        DB::table('donations')->whereNull('pledged_amount')->update([
            'pledged_amount' => DB::raw('amount'),
            'paid_amount' => DB::raw('amount'),
            'payment_status' => 'paid',
        ]);

        // 3. Create donation_payments table
        if (!Schema::hasTable('donation_payments')) {
            Schema::create('donation_payments', function (Blueprint $table) {
                $table->id();

                $table->foreignId('organization_id')
                    ->constrained('organizations')
                    ->cascadeOnDelete();

                $table->foreignId('donation_id')
                    ->constrained('donations')
                    ->cascadeOnDelete();

                $table->decimal('amount', 12, 2);

                $table->boolean('is_initial')->default(false);

                $table->enum('payment_method', [
                    'cash',
                    'upi',
                    'bank_transfer',
                    'other',
                ])->default('cash');

                $table->foreignId('collected_by')
                    ->nullable()
                    ->constrained('users')
                    ->nullOnDelete();

                $table->dateTime('payment_date');

                $table->string('reference_number', 100)->nullable();

                $table->text('notes')->nullable();

                $table->json('receipt_images')->nullable();

                $table->timestamps();
                $table->softDeletes();

                $table->index(['organization_id', 'donation_id']);
                $table->index(['organization_id', 'payment_date']);
                $table->index(['organization_id', 'collected_by']);
            });
        }

        // 4. Backfill initial payment records for existing donations
        $existingDonations = DB::table('donations')->whereNull('deleted_at')->get();
        foreach ($existingDonations as $donation) {
            $hasPayment = DB::table('donation_payments')
                ->where('donation_id', $donation->id)
                ->exists();

            if (!$hasPayment && (float) $donation->paid_amount > 0) {
                DB::table('donation_payments')->insert([
                    'organization_id' => $donation->organization_id,
                    'donation_id' => $donation->id,
                    'amount' => $donation->paid_amount,
                    'is_initial' => true,
                    'payment_method' => $donation->payment_method ?? 'cash',
                    'collected_by' => $donation->collected_by,
                    'payment_date' => $donation->donated_at ?? $donation->created_at,
                    'reference_number' => null,
                    'notes' => 'Initial payment',
                    'receipt_images' => null,
                    'created_at' => $donation->created_at,
                    'updated_at' => $donation->updated_at,
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('donation_payments');

        Schema::table('donations', function (Blueprint $table) {
            if (Schema::hasColumn('donations', 'payment_status')) {
                $table->dropColumn('payment_status');
            }
            if (Schema::hasColumn('donations', 'paid_amount')) {
                $table->dropColumn('paid_amount');
            }
            if (Schema::hasColumn('donations', 'pledged_amount')) {
                $table->dropColumn('pledged_amount');
            }
        });
    }
};
