<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->id();

            $table->foreignId('organization_id')
                ->constrained('organizations')
                ->cascadeOnDelete();

            $table->string('name', 255);

            $table->string('type', 50);

            $table->text('description')
                ->nullable();

            $table->date('start_date')
                ->nullable();

            $table->date('end_date')
                ->nullable();

            $table->decimal('target_amount', 12, 2)
                ->nullable();

            $table->enum('status', [
                'draft',
                'active',
                'completed',
                'cancelled',
            ])->default('draft');

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->softDeletes();

            $table->index([
                'organization_id',
                'status',
            ]);

            $table->index([
                'organization_id',
                'type',
            ]);

            $table->index([
                'organization_id',
                'start_date',
            ]);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};