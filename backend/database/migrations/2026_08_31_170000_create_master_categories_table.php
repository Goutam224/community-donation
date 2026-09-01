<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('master_categories', function (Blueprint $table) {
            $table->id();

            $table->foreignId('organization_id')
                ->nullable()
                ->constrained('organizations')
                ->cascadeOnDelete();

            $table->string('type', 50)->index(); // 'event_type', 'expense_category', 'expense_cause'

            $table->string('key', 100);

            $table->string('name_en', 150);

            $table->string('name_hi', 150);

            $table->string('icon', 50)->nullable();

            $table->string('color', 50)->nullable();

            $table->boolean('is_active')->default(true);

            $table->integer('sort_order')->default(0);

            $table->timestamps();

            $table->index(['organization_id', 'type', 'is_active']);
            $table->unique(['organization_id', 'type', 'key'], 'uniq_org_type_key');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('master_categories');
    }
};

