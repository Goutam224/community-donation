<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
   public function up(): void
{
    Schema::create('households', function (Blueprint $table) {
        $table->id();

        $table->foreignId('organization_id')
            ->constrained('organizations')
            ->cascadeOnDelete();

        $table->string('house_number')->nullable();

        $table->string('name');

        $table->string('mobile', 20);

        $table->string('alternate_mobile', 20)->nullable();

        $table->text('address')->nullable();

        $table->string('area')->nullable();

        $table->string('city')->nullable();

        $table->string('state')->nullable();

        $table->string('pincode', 10)->nullable();

        $table->text('notes')->nullable();

        $table->enum('status', ['active', 'inactive'])
            ->default('active');

        $table->timestamps();

        $table->softDeletes();

        $table->index([
            'organization_id',
            'mobile'
        ]);

        $table->index([
            'organization_id',
            'house_number'
        ]);

        $table->index([
            'organization_id',
            'name'
        ]);
    });
}
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('households');
    }
};
