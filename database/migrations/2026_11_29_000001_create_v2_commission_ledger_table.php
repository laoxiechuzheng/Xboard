<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('v2_commission_ledger')) {
            return;
        }

        Schema::create('v2_commission_ledger', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('user_id');
            $table->string('type', 32);
            $table->string('balance_account', 24)->default('commission_balance');
            $table->bigInteger('amount');
            $table->bigInteger('before_balance');
            $table->bigInteger('after_balance');
            $table->string('source', 32);
            $table->unsignedInteger('admin_id')->nullable();
            $table->unsignedInteger('ticket_id')->nullable();
            $table->unsignedInteger('order_id')->nullable();
            $table->string('trade_no', 36)->nullable();
            $table->unsignedInteger('related_user_id')->nullable();
            $table->unsignedTinyInteger('distribution_level')->nullable();
            $table->string('withdraw_method', 64)->nullable();
            $table->string('withdraw_account', 255)->nullable();
            $table->string('user_note', 255)->nullable();
            $table->string('admin_note', 500)->nullable();
            $table->string('idempotency_key', 128)->nullable();
            $table->json('metadata')->nullable();
            $table->unsignedInteger('created_at');
            $table->unsignedInteger('updated_at');

            $table->unique('idempotency_key', 'uk_commission_ledger_idempotency');
            $table->index(['user_id', 'created_at', 'id'], 'idx_commission_ledger_user_time');
            $table->index(['user_id', 'type', 'created_at'], 'idx_commission_ledger_user_type_time');
            $table->index(['user_id', 'balance_account', 'created_at', 'id'], 'idx_commission_ledger_user_acct_time');
            $table->index(['type', 'created_at'], 'idx_commission_ledger_type_time');
            $table->index(['ticket_id', 'type'], 'idx_commission_ledger_ticket_type');
            $table->index(['admin_id', 'created_at'], 'idx_commission_ledger_admin_time');
            $table->index(['order_id', 'user_id'], 'idx_commission_ledger_order_user');
            $table->index('trade_no', 'idx_commission_ledger_trade_no');
            $table->index('created_at', 'idx_commission_ledger_created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('v2_commission_ledger');
    }
};
