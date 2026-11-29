<?php

namespace App\Console\Commands;

use App\Models\CommissionLog;
use App\Models\CommissionLedger;
use Illuminate\Console\Command;
use App\Models\Order;
use App\Models\User;
use App\Services\CommissionLedgerService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class CheckCommission extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'check:commission';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = '返佣服务';

    /**
     * Create a new command instance.
     *
     * @return void
     */
    public function __construct()
    {
        parent::__construct();
    }

    /**
     * Execute the console command.
     *
     * @return mixed
     */
    public function handle()
    {
        $this->autoCheck();
        $this->autoPayCommission();
    }

    public function autoCheck()
    {
        if ((int)admin_setting('commission_auto_check_enable', 1)) {
            Order::where('commission_status', 0)
                ->whereNotNull('invite_user_id')
                ->where('status', Order::STATUS_COMPLETED)
                ->where('commission_balance', '>', 0)
                ->where('updated_at', '<=', time() - 3 * 86400)
                ->update([
                    'commission_status' => 1
                ]);
        }
    }

    public function autoPayCommission()
    {
        $orderIds = Order::where('commission_status', 1)->whereNotNull('invite_user_id')->orderBy('id')->pluck('id');
        foreach ($orderIds as $orderId) {
            try {
                DB::transaction(function () use ($orderId) {
                    $order = Order::whereKey($orderId)->where('commission_status', 1)->lockForUpdate()->first();
                    if (!$order || !$order->invite_user_id) {
                        return;
                    }
                    $this->payHandle((int) $order->invite_user_id, $order);
                    $order->commission_status = 2;
                    if (!$order->save()) {
                        throw new RuntimeException('Failed to update order commission status');
                    }
                });
            } catch (Throwable $e) {
                Log::error('CheckCommission order payout failed', ['order_id' => $orderId, 'exception' => $e->getMessage()]);
            }
        }
    }

    public function payHandle(int $inviteUserId, Order $order): bool
    {
        $rates = (int) admin_setting('commission_distribution_enable', 0) === 1
            ? [
                1 => (int) admin_setting('commission_distribution_l1', 0),
                2 => (int) admin_setting('commission_distribution_l2', 0),
                3 => (int) admin_setting('commission_distribution_l3', 0),
            ]
            : [1 => 100];
        $account = (int) admin_setting('withdraw_close_enable', 0)
            ? CommissionLedger::ACCOUNT_BALANCE
            : CommissionLedger::ACCOUNT_COMMISSION;
        $ledger = app(CommissionLedgerService::class);
        $visited = [];

        foreach ($rates as $level => $rate) {
            if (!$inviteUserId || isset($visited[$inviteUserId])) {
                break;
            }
            $inviter = User::whereKey($inviteUserId)->lockForUpdate()->first();
            if (!$inviter) {
                break;
            }
            $visited[$inviteUserId] = true;
            $nextInviteUserId = $inviter->invite_user_id ? (int) $inviter->invite_user_id : null;
            $inviteUserId = $nextInviteUserId;

            if ((int) $inviter->id === (int) $order->user_id) {
                continue;
            }
            $amount = CommissionLedgerService::calculateCommissionShare((int) $order->commission_balance, max(0, min(100, $rate)));
            if ($amount <= 0) {
                continue;
            }
            $key = "order_commission:{$order->trade_no}:L{$level}:{$inviter->id}";
            if (CommissionLedger::where('idempotency_key', $key)->lockForUpdate()->first(['id'])
                || CommissionLog::where('trade_no', $order->trade_no)->where('invite_user_id', $inviter->id)->where('get_amount', '>', 0)->exists()) {
                continue;
            }

            $before = (int) $inviter->{$account};
            $after = $before + $amount;
            $inviter->{$account} = $after;
            if (!$inviter->save()) {
                throw new RuntimeException('Failed to save inviter commission');
            }
            $log = new CommissionLog([
                'invite_user_id' => $inviter->id,
                'user_id' => $order->user_id,
                'trade_no' => $order->trade_no,
                'order_amount' => $order->total_amount,
                'get_amount' => $amount,
            ]);
            if (!$log->save()) {
                throw new RuntimeException('Failed to save legacy commission log');
            }
            $ledger->recordOrderCommissionCredit($inviter, $order, $amount, $before, $after, $level, $account, $key);
            $order->actual_commission_balance = (int) $order->actual_commission_balance + $amount;
        }

        return true;
    }

}
