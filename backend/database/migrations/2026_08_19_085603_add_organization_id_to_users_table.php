<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('organization_id')
                ->nullable()
                ->after('id')
                ->constrained('organizations')
                ->nullOnDelete();

            $table->string('mobile', 20)
                ->nullable()
                ->after('email');

            $table->string('status')
                ->default('active')
                ->after('password');

            $table->index([
                'organization_id',
                'mobile',
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign([
                'organization_id',
            ]);

            $table->dropIndex([
                'users_organization_id_mobile_index',
            ]);

            $table->dropColumn([
                'organization_id',
                'mobile',
                'status',
            ]);
        });
    }
};