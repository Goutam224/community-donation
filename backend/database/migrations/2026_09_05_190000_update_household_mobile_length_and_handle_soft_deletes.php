<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\Household;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('households', function (Blueprint $table) {
            $table->string('mobile', 50)->change();
            $table->string('alternate_mobile', 50)->nullable()->change();
        });

        // Release unique mobile conflict on any already soft-deleted households
        if (Schema::hasColumn('households', 'deleted_at')) {
            $trashed = Household::onlyTrashed()
                ->where('mobile', 'not like', '%-DEL-%')
                ->get();

            foreach ($trashed as $item) {
                $item->mobile = "{$item->mobile}-DEL-{$item->id}-" . time();
                if ($item->alternate_mobile && !str_contains($item->alternate_mobile, '-DEL-')) {
                    $item->alternate_mobile = "{$item->alternate_mobile}-DEL-{$item->id}-" . time();
                }
                $item->saveQuietly();
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('households', function (Blueprint $table) {
            $table->string('mobile', 20)->change();
            $table->string('alternate_mobile', 20)->nullable()->change();
        });
    }
};
