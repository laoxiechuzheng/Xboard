<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommissionLedger extends Model
{
    public const TYPE_WITHDRAW_PAYOUT = 'withdraw_payout';
    public const TYPE_ADMIN_DEDUCT = 'admin_deduct';
    public const TYPE_ADMIN_ADD = 'admin_add';
    public const TYPE_TRANSFER_TO_BALANCE = 'transfer_to_balance';
    public const TYPE_COMMISSION_CREDIT = 'commission_credit';

    public const TYPES = [
        self::TYPE_WITHDRAW_PAYOUT,
        self::TYPE_ADMIN_DEDUCT,
        self::TYPE_ADMIN_ADD,
        self::TYPE_TRANSFER_TO_BALANCE,
        self::TYPE_COMMISSION_CREDIT,
    ];

    public const ACCOUNT_COMMISSION = 'commission_balance';
    public const ACCOUNT_BALANCE = 'balance';

    public const SOURCE_ADMIN_USER_UPDATE = 'admin_user_update';
    public const SOURCE_LEGACY_USER_UPDATE = 'legacy_user_update';
    public const SOURCE_USER_TRANSFER = 'user_transfer';
    public const SOURCE_CRON_COMMISSION = 'cron_commission';

    protected $table = 'v2_commission_ledger';
    protected $dateFormat = 'U';
    protected $guarded = ['id'];
    protected $hidden = ['withdraw_account', 'admin_note', 'idempotency_key', 'metadata'];
    protected $casts = [
        'user_id' => 'integer',
        'admin_id' => 'integer',
        'ticket_id' => 'integer',
        'order_id' => 'integer',
        'related_user_id' => 'integer',
        'distribution_level' => 'integer',
        'amount' => 'integer',
        'before_balance' => 'integer',
        'after_balance' => 'integer',
        'metadata' => 'array',
        'created_at' => 'timestamp',
        'updated_at' => 'timestamp',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id');
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class, 'ticket_id');
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'order_id');
    }

    public function relatedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'related_user_id');
    }
}
