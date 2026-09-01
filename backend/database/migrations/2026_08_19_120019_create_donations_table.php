<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('donations', function (Blueprint $table) {
            $table->id();

            /*
            |--------------------------------------------------------------------------
            | Organization
            |--------------------------------------------------------------------------
            */

            $table->foreignId('organization_id')
                ->constrained('organizations')
                ->cascadeOnDelete();

            /*
            |--------------------------------------------------------------------------
            | Household
            |--------------------------------------------------------------------------
            */

            $table->foreignId('household_id')
                ->constrained('households')
                ->restrictOnDelete();

            /*
            |--------------------------------------------------------------------------
            | Event
            |--------------------------------------------------------------------------
            */

            $table->foreignId('event_id')
                ->constrained('events')
                ->restrictOnDelete();

            /*
            |--------------------------------------------------------------------------
            | Donation Amount
            |--------------------------------------------------------------------------
            */

            $table->decimal(
                'amount',
                12,
                2
            );

            /*
            |--------------------------------------------------------------------------
            | Payment Method
            |--------------------------------------------------------------------------
            */

            $table->enum('payment_method', [
                'cash',
                'upi',
                'bank_transfer',
                'other',
            ])->default('cash');

            /*
            |--------------------------------------------------------------------------
            | Collector
            |--------------------------------------------------------------------------
            */

            $table->foreignId('collected_by')
                ->constrained('users')
                ->restrictOnDelete();

            /*
            |--------------------------------------------------------------------------
            | Donation Date
            |--------------------------------------------------------------------------
            */

            $table->dateTime('donated_at');

            /*
            |--------------------------------------------------------------------------
            | Receipt
            |--------------------------------------------------------------------------
            */

            $table->string(
                'receipt_number',
                100
            )->unique();

            /*
            |--------------------------------------------------------------------------
            | Notes
            |--------------------------------------------------------------------------
            */

            $table->text('notes')
                ->nullable();

            /*
            |--------------------------------------------------------------------------
            | Status
            |--------------------------------------------------------------------------
            */

            $table->enum('status', [
                'completed',
                'cancelled',
            ])->default('completed');

            $table->timestamps();

            /*
            |--------------------------------------------------------------------------
            | Soft Delete
            |--------------------------------------------------------------------------
            */

            $table->softDeletes();

            /*
            |--------------------------------------------------------------------------
            | Indexes
            |--------------------------------------------------------------------------
            */

            $table->index([
                'organization_id',
                'household_id',
            ]);

            $table->index([
                'organization_id',
                'event_id',
            ]);

            $table->index([
                'organization_id',
                'collected_by',
            ]);

            $table->index([
                'organization_id',
                'donated_at',
            ]);

            $table->index([
                'event_id',
                'status',
            ]);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('donations');
    }
};