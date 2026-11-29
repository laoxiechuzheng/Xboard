<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommissionWithdrawRequest extends Model
{
    protected $table = 'v2_commission_withdraw_request';
    protected $dateFormat = 'U';
    protected $guarded = ['id'];
    protected $hidden = ['withdraw_account'];
    protected $casts = [
        'user_id' => 'integer',
        'ticket_id' => 'integer',
        'requested_amount' => 'integer',
        'balance_snapshot' => 'integer',
        'created_at' => 'timestamp',
        'updated_at' => 'timestamp',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class, 'ticket_id');
    }
}
