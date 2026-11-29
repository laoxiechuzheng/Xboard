<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('v2_commission_withdraw_request')) {
            return;
        }

        Schema::create('v2_commission_withdraw_request', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('user_id');
            $table->unsignedInteger('ticket_id');
            $table->string('withdraw_method', 64);
            $table->string('withdraw_account', 255);
            $table->unsignedBigInteger('requested_amount')->nullable();
            $table->bigInteger('balance_snapshot')->default(0);
            $table->unsignedInteger('created_at');
            $table->unsignedInteger('updated_at');

            $table->unique('ticket_id', 'uk_withdraw_req_ticket');
            $table->index(['user_id', 'created_at', 'id'], 'idx_withdraw_req_user_time');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('v2_commission_withdraw_request');
    }
};
