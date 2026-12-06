<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\CommissionLedger;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\User;
use App\Utils\Dict;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AffiliateQueryService
{
    public const COMMISSION_STATES = [
        'confirmed', 'order_cancelled', 'order_unpaid', 'invalid', 'no_commission',
        'paying', 'settled_zero', 'order_discounted', 'pending_confirm',
    ];

    private const CURRENCY = ['currency' => 'CNY', 'currency_symbol' => '¥'];
    private const PAID_STATUSES = [Order::STATUS_PROCESSING, Order::STATUS_COMPLETED, Order::STATUS_DISCOUNTED];
    private const PAID_SQL = 'COALESCE(o.status, 0) IN (1, 3, 4)';
    private const PAID_AMOUNT_SQL = '(COALESCE(o.total_amount, 0) + COALESCE(o.balance_amount, 0))';
    private const ATTRIBUTION_SQL = "CASE
        WHEN u.invite_user_id IS NULL THEN 'unassigned'
        WHEN u.register_invite_code IS NOT NULL AND u.register_invite_user_id = u.invite_user_id THEN 'invite_code'
        WHEN u.register_invite_user_id IS NOT NULL AND u.register_invite_user_id <> u.invite_user_id THEN 'reassigned'
        ELSE 'legacy_unknown' END";

    public static function maskEmail(?string $email): ?string
    {
        $email = trim($email ?? '');
        if ($email === '') {
            return null;
        }

        $separator = strrpos($email, '@');
        $local = $separator === false ? $email : substr($email, 0, $separator);
        $masked = match (mb_strlen($local, 'UTF-8')) {
            0, 1 => '*',
            2 => mb_substr($local, 0, 1, 'UTF-8') . '*',
            3 => mb_substr($local, 0, 1, 'UTF-8') . '**',
            4 => mb_substr($local, 0, 1, 'UTF-8') . '**' . mb_substr($local, -1, 1, 'UTF-8'),
            default => mb_substr($local, 0, 2, 'UTF-8') . '***' . mb_substr($local, -1, 1, 'UTF-8'),
        };

        return $separator === false ? $masked : $masked . substr($email, $separator);
    }

    public static function maskWithdrawAccount(?string $account): ?string
    {
        $account = trim($account ?? '');
        if ($account === '') {
            return null;
        }
        if (str_contains($account, '@')) {
            return self::maskEmail($account);
        }

        $length = mb_strlen($account, 'UTF-8');
        return match (true) {
            $length <= 2 => str_repeat('*', $length),
            $length <= 4 => mb_substr($account, 0, 1, 'UTF-8') . str_repeat('*', $length - 2) . mb_substr($account, -1, 1, 'UTF-8'),
            $length <= 6 => mb_substr($account, 0, 2, 'UTF-8') . '****' . mb_substr($account, -1, 1, 'UTF-8'),
            $length <= 11 => mb_substr($account, 0, 3, 'UTF-8') . '****' . mb_substr($account, -4, 4, 'UTF-8'),
            default => mb_substr($account, 0, 4, 'UTF-8') . '****' . mb_substr($account, -4, 4, 'UTF-8'),
        };
    }

    public static function cleanPayoutLine(?string $value): string
    {
        $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $value ?? '');

        return trim(preg_replace('/\r\n|\r|\n/', ' ', $value));
    }

    public static function maskPayoutWithdrawAccount(?string $account): ?string
    {
        return self::maskWithdrawAccount(self::cleanPayoutLine($account));
    }

    public static function likeEscape(string $value): string
    {
        return strtr($value, ['\\' => '\\\\', '%' => '\\%', '_' => '\\_']);
    }

    public function commissionState(object $order, bool $hasLog): string
    {
        $status = (int) ($order->status ?? 0);
        $commissionStatus = (int) ($order->commission_status ?? 0);
        $balance = (int) ($order->commission_balance ?? 0);

        return match (true) {
            $hasLog => 'confirmed',
            $status === Order::STATUS_CANCELLED => 'order_cancelled',
            $status === Order::STATUS_PENDING => 'order_unpaid',
            $commissionStatus === 3 => 'invalid',
            $balance <= 0 || $order->invite_user_id === null
                || !in_array($status, self::PAID_STATUSES, true) || !in_array($commissionStatus, [0, 1, 2], true) => 'no_commission',
            $commissionStatus === 1 => 'paying',
            $commissionStatus === 2 => 'settled_zero',
            $status === Order::STATUS_DISCOUNTED => 'order_discounted',
            default => 'pending_confirm',
        };
    }

    /** The inputs are trusted SQL fragments. Use the same precedence as commissionState(). */
    public function commissionStateSql(string $alias, string $hasLog): string
    {
        $status = "COALESCE($alias.status, 0)";
        $commissionStatus = "COALESCE($alias.commission_status, 0)";
        $balance = "COALESCE($alias.commission_balance, 0)";

        return "CASE
            WHEN $hasLog THEN 'confirmed'
            WHEN $status = 2 THEN 'order_cancelled'
            WHEN $status = 0 THEN 'order_unpaid'
            WHEN $commissionStatus = 3 THEN 'invalid'
            WHEN $balance <= 0 OR $alias.invite_user_id IS NULL
                OR $status NOT IN (1, 3, 4) OR $commissionStatus NOT IN (0, 1, 2) THEN 'no_commission'
            WHEN $commissionStatus = 1 THEN 'paying'
            WHEN $commissionStatus = 2 THEN 'settled_zero'
            WHEN $status = 4 THEN 'order_discounted'
            ELSE 'pending_confirm' END";
    }

    public function directSharePercent(): int
    {
        return (int) admin_setting('commission_distribution_enable', 0) === 1
            ? max(0, min(100, (int) admin_setting('commission_distribution_l1', 0)))
            : 100;
    }

    public function calcDirectShare(int $orderCommissionBalance): int
    {
        return CommissionLedgerService::calculateCommissionShare($orderCommissionBalance, $this->directSharePercent());
    }

    public function userInvitees(int $viewerId, array $filters): array
    {
        $query = DB::table('v2_user as u')->where('u.invite_user_id', $viewerId);
        if (isset($filters['invite_code'])) {
            $query->where('u.register_invite_user_id', $viewerId)->where('u.register_invite_code', $filters['invite_code']);
        }

        $ownedCodes = DB::table('v2_invite_code')->where('user_id', $viewerId)->pluck('code');
        $registrationCodes = DB::table('v2_user')->where('register_invite_user_id', $viewerId)
            ->whereNotNull('register_invite_code')->pluck('register_invite_code');
        $codes = array_unique($ownedCodes->concat($registrationCodes)->all());
        sort($codes, SORT_STRING);

        return $this->inviteList($query, $filters, false, self::CURRENCY + ['invite_codes' => $codes]);
    }

    public function adminInvites(array $filters): array
    {
        $users = DB::table('v2_user as u');
        $userId = $this->requestedId($filters, 'user');
        $inviterId = $this->requestedId($filters, 'invite_user');
        $source = $filters['attribution_source'] ?? 'all';
        $this->filterId($users, 'u.id', $userId);
        $this->filterId($users, 'u.invite_user_id', $inviterId);
        if ($userId === null && $source !== 'unassigned') {
            $users->whereNotNull('u.invite_user_id');
        }
        if ($source !== 'all') {
            $users->whereRaw(self::ATTRIBUTION_SQL . ' = ?', [$source]);
        }
        if (isset($filters['invite_code'])) {
            $users->where('u.register_invite_code', $filters['invite_code']);
        }

        return $this->inviteList($users, $filters, true, self::CURRENCY);
    }

    private function inviteList(Builder $users, array $filters, bool $admin, array $meta): array
    {
        $this->filterDates($users, 'u.created_at', $filters);
        $hasOrder = $filters['has_order'] ?? 'all';
        if ($hasOrder !== 'all') {
            $paid = DB::table('v2_order as o')->selectRaw('1')
                ->whereColumn('o.invite_user_id', 'u.invite_user_id')->whereColumn('o.user_id', 'u.id')
                ->whereIn('o.status', self::PAID_STATUSES);
            $users->whereExists($paid, 'and', $hasOrder === 'no');
        }

        $total = $users->count();
        $pagination = $this->pagination($filters, $admin, $total);
        $percent = $this->directSharePercent();
        $counts = $total === 0 ? null : DB::query()->fromSub($this->inviteOrderStats(clone $users, $percent), 'stats')
            ->selectRaw('SUM(CASE WHEN paid_order_count > 0 THEN 1 ELSE 0 END) AS consumed_invitees,
                SUM(paid_order_count) AS total_paid_orders, SUM(consumed_amount) AS total_consumed_amount,
                SUM(pending_commission) AS total_pending_commission')->first();
        $consumed = (int) ($counts->consumed_invitees ?? 0);
        $summary = [
            'total_invitees' => $total,
            'consumed_invitees' => $consumed,
            'unconsumed_invitees' => $total - $consumed,
            'total_paid_orders' => (int) ($counts->total_paid_orders ?? 0),
            'total_consumed_amount' => (int) ($counts->total_consumed_amount ?? 0),
            'total_pending_commission' => (int) ($counts->total_pending_commission ?? 0),
            'total_earned_commission' => $total === 0 ? 0 : (int) $this->inviteLogQuery(clone $users)->sum('c.get_amount'),
        ];
        $items = $this->hasPage($pagination) ? $this->invitePage($users, $filters, $pagination, $admin, $percent) : [];

        return ['items' => $items, 'pagination' => $pagination, 'summary' => $summary, 'meta' => $meta];
    }

    private function invitePage(Builder $users, array $filters, array $pagination, bool $admin, int $percent): array
    {
        $page = (clone $users)->select([
            'u.id', 'u.email', 'u.created_at', 'u.invite_user_id',
            'u.register_invite_user_id', 'u.register_invite_code_id', 'u.register_invite_code',
        ])->selectRaw(self::ATTRIBUTION_SQL . ' AS attribution_source');
        if ($admin) {
            $page->leftJoin('v2_user as inviter', 'inviter.id', '=', 'u.invite_user_id')
                ->leftJoin('v2_user as original', 'original.id', '=', 'u.register_invite_user_id')
                ->addSelect('inviter.email as invite_user_email', 'original.email as register_invite_user_email');
        }
        $direction = ($filters['sort'] ?? null) === 'registered_asc' ? 'asc' : 'desc';
        $rows = $page->orderBy('u.created_at', $direction)->orderBy('u.id', $direction)
            ->forPage($pagination['current_page'], $pagination['per_page'])->get();
        if ($rows->isEmpty()) {
            return [];
        }

        // Keep the original inviter filter if the buyer is reassigned between the page and its aggregates.
        $pageScope = (clone $users)->whereIn('u.id', $rows->pluck('id'));
        $orders = $this->inviteOrderStats(clone $pageScope, $percent)->get()->keyBy('invitee_id');
        $earned = $this->inviteLogQuery($pageScope)->select('c.user_id')->selectRaw('SUM(c.get_amount) AS earned_commission')
            ->groupBy('c.user_id')->pluck('earned_commission', 'user_id');

        return $rows->map(function (object $row) use ($admin, $orders, $earned) {
            $stats = $orders->get($row->id);
            $paid = (int) ($stats->paid_order_count ?? 0);
            $identity = $admin ? [
                'user_id' => (int) $row->id,
                'email' => $row->email,
                'invite_user_id' => $this->intOrNull($row->invite_user_id),
                'invite_user_email' => $row->invite_user_email,
                'register_invite_user_id' => $this->intOrNull($row->register_invite_user_id),
                'register_invite_user_email' => $row->register_invite_user_email,
                'register_invite_code_id' => $this->intOrNull($row->register_invite_code_id),
                'register_invite_code' => $row->register_invite_code,
            ] : [
                'invitee_id' => (int) $row->id,
                'masked_email' => self::maskEmail($row->email),
                'invite_code' => $row->attribution_source === 'invite_code' ? $row->register_invite_code : null,
            ];

            return $identity + [
                'registered_at' => $this->intOrNull($row->created_at),
                'attribution_source' => $row->attribution_source,
                'has_consumed' => $paid > 0,
                'order_count' => (int) ($stats->order_count ?? 0),
                'paid_order_count' => $paid,
                'consumed_amount' => (int) ($stats->consumed_amount ?? 0),
                'pending_commission' => (int) ($stats->pending_commission ?? 0),
                'earned_commission' => (int) $earned->get($row->id, 0),
                'last_order_at' => $this->intOrNull($stats->last_order_at ?? null),
                'last_paid_at' => $this->intOrNull($stats->last_paid_at ?? null),
            ];
        })->all();
    }

    private function inviteOrderStats(Builder $users, int $percent): Builder
    {
        $paid = self::PAID_SQL;
        $paidAmount = self::PAID_AMOUNT_SQL;
        $logs = $this->positiveOrderLogs(null)->selectRaw('1')->whereColumn('c.invite_user_id', 'o.invite_user_id');
        $state = $this->commissionStateSql('o', 'EXISTS (' . $logs->toSql() . ')');
        $share = $this->directShareSql($percent);

        return DB::table('v2_order as o')
            ->joinSub($users->select('u.id', 'u.invite_user_id'), 'invitees', function ($join) {
                $join->on('invitees.id', '=', 'o.user_id')->on('invitees.invite_user_id', '=', 'o.invite_user_id');
            })
            ->select('o.user_id as invitee_id')->selectRaw("COUNT(*) AS order_count,
                SUM(CASE WHEN $paid THEN 1 ELSE 0 END) AS paid_order_count,
                SUM(CASE WHEN $paid THEN $paidAmount ELSE 0 END) AS consumed_amount,
                SUM(CASE WHEN ($state) IN ('pending_confirm', 'paying') THEN $share ELSE 0 END) AS pending_commission,
                MAX(o.created_at) AS last_order_at, MAX(CASE WHEN $paid THEN o.paid_at END) AS last_paid_at", $logs->getBindings())
            ->groupBy('o.user_id');
    }

    private function inviteLogQuery(Builder $users): Builder
    {
        return DB::table('v2_commission_log as c')
            ->joinSub($users->select('u.id', 'u.invite_user_id'), 'invitees', function ($join) {
                $join->on('invitees.id', '=', 'c.user_id')->on('invitees.invite_user_id', '=', 'c.invite_user_id');
            })->where('c.get_amount', '>', 0);
    }

    public function userOrders(int $viewerId, array $filters): array
    {
        return $this->orderList($filters, false, $viewerId, isset($filters['invitee_id']) ? (int) $filters['invitee_id'] : null);
    }

    public function adminOrders(array $filters): array
    {
        return $this->orderList($filters, true, $this->requestedId($filters, 'invite_user'), $this->requestedId($filters, 'user'));
    }

    private function orderList(array $filters, bool $admin, ?int $inviterId, ?int $buyerId): array
    {
        $query = DB::table('v2_order as o');
        $this->filterId($query, 'o.user_id', $buyerId);
        $relation = $admin ? 'all' : ($filters['relation_type'] ?? 'all');
        if ($inviterId === 0 || $buyerId === 0) {
            $query->whereRaw('1 = 0');
        } elseif ($relation === 'direct') {
            $query->where('o.invite_user_id', $inviterId);
        } elseif ($inviterId !== null || ($filters['only_invited'] ?? true)) {
            $query->joinSub($this->visibleOrderIds($inviterId, $buyerId, $relation), 'visible_orders', 'visible_orders.id', '=', 'o.id');
        }

        if (isset($filters['order_status'])) {
            $query->where('o.status', (int) $filters['order_status']);
        }
        if (isset($filters['trade_no'])) {
            $this->whereLike($query, 'o.trade_no', self::likeEscape($filters['trade_no']) . '%');
        }
        $this->filterDates($query, 'o.created_at', $filters);
        $logs = $this->positiveOrderLogs($admin ? null : $inviterId)->selectRaw('1');
        $state = $this->commissionStateSql('o', 'EXISTS (' . $logs->toSql() . ')');
        $stateFilter = $filters['commission_state'] ?? 'all';
        if ($stateFilter !== 'all') {
            $query->whereRaw("($state) = ?", [...$logs->getBindings(), $stateFilter]);
        }

        $percent = $this->directSharePercent();
        $scoped = (clone $query)->select('o.status', 'o.total_amount', 'o.balance_amount', 'o.invite_user_id', 'o.commission_balance')
            ->selectRaw("$state AS derived_commission_state", $logs->getBindings())
            ->selectSub($this->positiveOrderLogs($inviterId)->selectRaw('SUM(c.get_amount)'), 'confirmed_commission');
        $summary = $this->orderSummary($scoped, $admin, $inviterId, $percent);
        $pagination = $this->pagination($filters, $admin, $summary['order_count']);
        $autoCheck = (int) admin_setting('commission_auto_check_enable', 1) === 1;
        $items = $this->hasPage($pagination) ? $this->orderPage($query, $pagination, $admin, $inviterId, $percent, $autoCheck) : [];
        $meta = self::CURRENCY;
        if (!$admin) {
            $meta += [
                'commission_auto_check_enable' => $autoCheck,
                'commission_distribution_enable' => (int) admin_setting('commission_distribution_enable', 0) === 1,
            ];
        }

        return ['items' => $items, 'pagination' => $pagination, 'summary' => $summary, 'meta' => $meta];
    }

    private function visibleOrderIds(?int $inviterId, ?int $buyerId, string $relation): Builder
    {
        $direct = DB::table('v2_order')->select('id');
        $this->filterId($direct, 'user_id', $buyerId);
        if ($inviterId === null) {
            $logged = DB::table('v2_order as o')->select('o.id')->whereNull('o.invite_user_id')
                ->whereExists($this->positiveOrderLogs(null)->selectRaw('1'));
            $this->filterId($logged, 'o.user_id', $buyerId);

            return $direct->whereNotNull('invite_user_id')->unionAll($logged);
        }

        $direct->where('invite_user_id', $inviterId);
        $tradeNos = DB::table('v2_commission_log')->where('invite_user_id', $inviterId)
            ->where('get_amount', '>', 0)->distinct()->pluck('trade_no');
        $indirect = DB::table('v2_order')->select('id')
            ->where(fn (Builder $q) => $q->whereNull('invite_user_id')->orWhere('invite_user_id', '<>', $inviterId));
        $this->filterId($indirect, 'user_id', $buyerId);
        $indirectIds = [];
        foreach ($tradeNos->chunk(500) as $chunk) {
            // Bind literals against the order index without comparing the two trade_no column collations.
            array_push($indirectIds, ...(clone $indirect)->whereIn('trade_no', $chunk)->pluck('id')->all());
        }

        if ($indirectIds === [] && $relation !== 'indirect') {
            return $direct;
        }

        $indirect->whereIntegerInRaw('id', array_unique($indirectIds));

        return $relation === 'indirect' ? $indirect : $direct->union($indirect);
    }

    private function positiveOrderLogs(?int $viewerId): Builder
    {
        $logs = DB::table('v2_commission_log as c')->whereColumn('c.trade_no', 'o.trade_no')->where('c.get_amount', '>', 0);
        $this->filterId($logs, 'c.invite_user_id', $viewerId);

        return $logs;
    }

    private function directShareSql(int $percent): string
    {
        $balance = 'COALESCE(o.commission_balance, 0)';
        $rounded = "($balance * $percent + 50)";

        return "CASE WHEN $balance > 0 AND $percent > 0 THEN ($rounded - ($rounded % 100)) / 100 ELSE 0 END";
    }

    private function orderSummary(Builder $scoped, bool $admin, ?int $inviterId, int $percent): array
    {
        $paid = self::PAID_SQL;
        $paidAmount = self::PAID_AMOUNT_SQL;
        $share = $inviterId === null ? 'COALESCE(o.commission_balance, 0)' : $this->directShareSql($percent);
        $direct = $inviterId === null ? '' : ' AND o.invite_user_id = ?';
        $bindings = $inviterId === null ? [] : [$inviterId];
        $totals = DB::query()->fromSub($scoped, 'o')->selectRaw("COUNT(*) AS order_count,
            SUM(CASE WHEN $paid THEN 1 ELSE 0 END) AS paid_order_count,
            SUM(CASE WHEN $paid THEN $paidAmount ELSE 0 END) AS total_paid_amount,
            SUM(CASE WHEN o.derived_commission_state = 'pending_confirm'$direct THEN $share ELSE 0 END) AS pending_commission_total,
            SUM(CASE WHEN o.derived_commission_state = 'paying'$direct THEN $share ELSE 0 END) AS paying_commission_total,
            SUM(o.confirmed_commission) AS confirmed_commission_total", [...$bindings, ...$bindings])->first();

        $pending = (int) $totals->pending_commission_total;
        $paying = (int) $totals->paying_commission_total;
        $summary = [
            'order_count' => (int) $totals->order_count,
            'paid_order_count' => (int) $totals->paid_order_count,
            'total_paid_amount' => (int) $totals->total_paid_amount,
            'pending_commission_total' => $admin ? $pending : $pending + $paying,
            'confirmed_commission_total' => (int) $totals->confirmed_commission_total,
        ];
        if ($admin) {
            $summary = ['scope' => $inviterId === null ? 'global' : 'inviter'] + $summary + ['paying_commission_total' => $paying];
        }

        return $summary;
    }

    private function orderPage(Builder $orders, array $pagination, bool $admin, ?int $viewerId, int $percent, bool $autoCheck): array
    {
        $page = (clone $orders)->leftJoin('v2_user as buyer', 'buyer.id', '=', 'o.user_id')
            ->leftJoin('v2_plan as plan', 'plan.id', '=', 'o.plan_id')
            ->select('o.*', 'buyer.email as buyer_email', 'plan.name as plan_name');
        if ($admin) {
            $page->leftJoin('v2_user as inviter', 'inviter.id', '=', 'o.invite_user_id')
                ->leftJoin('v2_user as current_inviter', 'current_inviter.id', '=', 'buyer.invite_user_id')
                ->addSelect('inviter.email as invite_user_email', 'buyer.invite_user_id as buyer_invite_id', 'current_inviter.email as buyer_invite_email');
        }
        $rows = $page->orderByDesc('o.created_at')->orderByDesc('o.id')
            ->forPage($pagination['current_page'], $pagination['per_page'])->get();
        if ($rows->isEmpty()) {
            return [];
        }

        $logsQuery = DB::table('v2_commission_log as c')->whereIn('c.trade_no', $rows->pluck('trade_no'))
            ->select('c.trade_no', 'c.id', 'c.invite_user_id', 'c.get_amount', 'c.created_at');
        $credited = collect();
        if (!$admin) {
            $logsQuery->where('c.invite_user_id', $viewerId)->where('c.get_amount', '>', 0);
            $credited = CommissionLedger::whereIn('order_id', $rows->pluck('id'))->where('user_id', $viewerId)
                ->where('type', CommissionLedger::TYPE_COMMISSION_CREDIT)->orderBy('id')->pluck('balance_account', 'order_id');
        }
        $logs = $logsQuery->orderBy('c.created_at')->orderBy('c.id')->get();
        if ($admin && $logs->isNotEmpty()) {
            $emails = DB::table('v2_user')->whereIntegerInRaw('id', $logs->pluck('invite_user_id')->unique()->all())->pluck('email', 'id');
            foreach ($logs as $log) {
                $log->invite_user_email = $emails->get($log->invite_user_id);
            }
        }
        // Match the MySQL collations' case and trailing-space rules for ASCII trade numbers.
        $tradeNoKey = $logsQuery->getConnection()->getDriverName() === 'mysql'
            ? static fn (string $tradeNo) => strtolower(rtrim($tradeNo, ' '))
            : static fn (string $tradeNo) => $tradeNo;
        $logsByOrder = $logs->groupBy(fn (object $log) => $tradeNoKey($log->trade_no));

        return $rows->map(function (object $order) use ($admin, $viewerId, $percent, $autoCheck, $credited, $logsByOrder, $tradeNoKey) {
            $orderLogs = $logsByOrder->get($tradeNoKey($order->trade_no), collect());
            $positive = $orderLogs->filter(fn (object $log) => $log->get_amount > 0);
            $earned = (int) $positive->sum('get_amount');
            $state = $this->commissionState($order, $positive->isNotEmpty());
            $total = (int) $order->total_amount;
            $balance = (int) $order->balance_amount;
            $common = [
                'order_id' => (int) $order->id,
                'trade_no' => $order->trade_no,
                'plan_name' => $order->plan_name,
                'order_type' => (int) $order->type,
                'period' => PlanService::getLegacyPeriod((string) $order->period),
                'order_status' => (int) $order->status,
                'total_amount' => $total,
                'balance_amount' => $balance,
                'paid_amount' => $total + $balance,
                'commission_status' => (int) $order->commission_status,
                'commission_state' => $state,
                'created_at' => $this->intOrNull($order->created_at),
                'paid_at' => $this->intOrNull($order->paid_at),
                'commission_confirmed_at' => $this->intOrNull($positive->max('created_at')),
            ];

            if ($admin) {
                return $common + $this->adminOrderFields($order, $orderLogs, $positive, $earned, $state);
            }

            $direct = $order->invite_user_id !== null && (int) $order->invite_user_id === $viewerId;
            $expected = $earned;
            if ($direct && in_array($state, ['pending_confirm', 'paying'], true)) {
                $expected = CommissionLedgerService::calculateCommissionShare((int) $order->commission_balance, $percent);
            }

            return $common + [
                'invitee_id' => (int) $order->user_id,
                'invitee_masked_email' => self::maskEmail($order->buyer_email),
                'relation_type' => $direct ? 'direct' : 'indirect',
                'expected_commission' => $expected,
                'earned_commission' => $earned,
                'credited_to' => $earned > 0 ? $credited->get($order->id, 'unknown') : null,
                'confirm_available_at' => $state === 'pending_confirm' && (int) $order->status === Order::STATUS_COMPLETED && $autoCheck
                    ? (int) $order->updated_at + 3 * 86400 : null,
            ];
        })->all();
    }

    private function adminOrderFields(object $order, Collection $logs, Collection $positive, int $earned, string $state): array
    {
        $duplicate = $positive->countBy('invite_user_id')->contains(fn (int $count) => $count > 1);
        $anomaly = match (true) {
            $duplicate => 'duplicate_payout_logs',
            $earned > 0 && (int) $order->commission_status === 3 => 'marked_invalid_after_payout',
            $state === 'settled_zero' => 'settled_without_log',
            default => null,
        };

        return [
            'plan_id' => (int) $order->plan_id,
            'user_id' => (int) $order->user_id,
            'user_email' => $order->buyer_email,
            'invite_user_id' => $this->intOrNull($order->invite_user_id),
            'invite_user_email' => $order->invite_user_email,
            'buyer_current_invite_user_id' => $this->intOrNull($order->buyer_invite_id),
            'buyer_current_invite_user_email' => $order->buyer_invite_email,
            'handling_amount' => (int) $order->handling_amount,
            'order_commission_balance' => (int) $order->commission_balance,
            'actual_commission_balance' => (int) $order->actual_commission_balance,
            'logged_commission_total' => $earned,
            'commission_anomaly' => $anomaly,
            'commission_logs' => $logs->map(fn (object $log) => [
                'id' => (int) $log->id,
                'invite_user_id' => (int) $log->invite_user_id,
                'invite_user_email' => $log->invite_user_email,
                'get_amount' => (int) $log->get_amount,
                'created_at' => $this->intOrNull($log->created_at),
            ])->values()->all(),
        ];
    }

    public function userLedger(int $viewerId, array $filters): array
    {
        $query = DB::table('v2_commission_ledger as l')->where('l.user_id', $viewerId);
        $this->filterLedger($query, $filters);
        $summary = $this->ledgerSummary($query);
        $pagination = $this->pagination($filters, false, $summary['total_count']);
        unset($summary['total_count']);
        [$pendingRequests, $pendingCount] = $this->pendingWithdrawals($viewerId);

        return [
            'items' => $this->ledgerPage($query, $pagination, false),
            'pending_requests' => $pendingRequests,
            'pagination' => $pagination,
            'summary' => ['current_commission_balance' => (int) User::whereKey($viewerId)->value('commission_balance')] + $summary
                + ['pending_withdraw_request_count' => $pendingCount],
            'meta' => self::CURRENCY + [
                'withdraw_close' => (bool) (int) admin_setting('withdraw_close_enable', 0),
                'withdraw_limit_cents' => $this->withdrawLimitCents(),
                'tracking_policy' => 'since_ledger_enabled',
            ],
        ];
    }

    public function adminLedger(array $filters): array
    {
        $query = DB::table('v2_commission_ledger as l');
        $this->filterId($query, 'l.user_id', $this->requestedId($filters, 'user'));
        $this->filterId($query, 'l.admin_id', $this->requestedId($filters, 'admin'));
        if (isset($filters['ticket_id'])) {
            $query->where('l.ticket_id', (int) $filters['ticket_id']);
        }
        if (isset($filters['trade_no'])) {
            $this->whereLike($query, 'l.trade_no', self::likeEscape($filters['trade_no']) . '%');
        }
        if (isset($filters['withdraw_method'])) {
            $query->where('l.withdraw_method', $filters['withdraw_method']);
        }
        if (isset($filters['keyword'])) {
            $keyword = '%' . self::likeEscape($filters['keyword']) . '%';
            $query->where(function (Builder $q) use ($keyword) {
                foreach (['l.user_note', 'l.admin_note', 'l.trade_no', 'l.withdraw_method'] as $column) {
                    $this->whereLike($q, $column, $keyword, 'or');
                }
            });
        }
        $this->filterLedger($query, $filters);
        $summary = $this->ledgerSummary($query);
        $pagination = $this->pagination($filters, true, $summary['total_count']);

        return [
            'items' => $this->ledgerPage($query, $pagination, true),
            'pagination' => $pagination,
            'summary' => $summary,
            'meta' => self::CURRENCY + ['withdraw_methods' => $this->withdrawMethods()],
        ];
    }

    private function filterLedger(Builder $query, array $filters): void
    {
        if (isset($filters['type'])) {
            $query->where('l.type', $filters['type']);
        } else {
            $types = match ($filters['category'] ?? 'all') {
                'withdrawals' => [CommissionLedger::TYPE_WITHDRAW_PAYOUT],
                'deductions' => [CommissionLedger::TYPE_WITHDRAW_PAYOUT, CommissionLedger::TYPE_ADMIN_DEDUCT, CommissionLedger::TYPE_TRANSFER_TO_BALANCE],
                'credits' => [CommissionLedger::TYPE_COMMISSION_CREDIT, CommissionLedger::TYPE_ADMIN_ADD],
                'admin_ops' => [CommissionLedger::TYPE_WITHDRAW_PAYOUT, CommissionLedger::TYPE_ADMIN_DEDUCT, CommissionLedger::TYPE_ADMIN_ADD],
                default => [],
            };
            if ($types) {
                $query->whereIn('l.type', $types);
            }
        }
        if (($filters['balance_account'] ?? 'all') !== 'all') {
            $query->where('l.balance_account', $filters['balance_account']);
        }
        $this->filterDates($query, 'l.created_at', $filters);
    }

    private function ledgerSummary(Builder $query): array
    {
        $groups = (clone $query)->select('l.type', 'l.balance_account')
            ->selectRaw('COUNT(*) AS row_count, SUM(ABS(l.amount)) AS magnitude')
            ->groupBy('l.type', 'l.balance_account')->get();
        $typeNames = [
            CommissionLedger::TYPE_WITHDRAW_PAYOUT => 'withdraw_payout',
            CommissionLedger::TYPE_ADMIN_DEDUCT => 'admin_deduct',
            CommissionLedger::TYPE_ADMIN_ADD => 'admin_add',
            CommissionLedger::TYPE_TRANSFER_TO_BALANCE => 'transfer_out',
            CommissionLedger::TYPE_COMMISSION_CREDIT => 'commission_credit',
        ];
        $summary = ['total_count' => 0];
        foreach ([...array_values($typeNames), 'commission_credit_to_commission', 'commission_credit_to_balance'] as $name) {
            $summary[$name . '_count'] = 0;
            $summary[$name . '_amount'] = 0;
        }
        foreach ($groups as $group) {
            $count = (int) $group->row_count;
            $amount = (int) $group->magnitude;
            $summary['total_count'] += $count;
            if (!isset($typeNames[$group->type])) {
                continue;
            }
            $name = $typeNames[$group->type];
            $summary[$name . '_count'] += $count;
            $summary[$name . '_amount'] += $amount;
            if ($group->type === CommissionLedger::TYPE_COMMISSION_CREDIT) {
                $credit = $group->balance_account === CommissionLedger::ACCOUNT_BALANCE ? 'commission_credit_to_balance' : 'commission_credit_to_commission';
                $summary[$credit . '_count'] += $count;
                $summary[$credit . '_amount'] += $amount;
            }
        }

        return $summary;
    }

    private function ledgerPage(Builder $query, array $pagination, bool $admin): array
    {
        if (!$this->hasPage($pagination)) {
            return [];
        }

        $query->select('l.*');
        if ($admin) {
            $query->leftJoin('v2_user as holder', 'holder.id', '=', 'l.user_id')
                ->leftJoin('v2_user as operator', 'operator.id', '=', 'l.admin_id')
                ->leftJoin('v2_user as related', 'related.id', '=', 'l.related_user_id')
                ->leftJoin('v2_ticket as ticket', 'ticket.id', '=', 'l.ticket_id')
                ->addSelect('holder.email as user_email', 'operator.email as admin_email', 'related.email as related_user_email', 'ticket.status as ticket_status');
        }

        return $query->orderByDesc('l.created_at')->orderByDesc('l.id')->forPage($pagination['current_page'], $pagination['per_page'])->get()
            ->map(fn (object $row) => $this->ledgerItem($row, $admin))->all();
    }

    private function ledgerItem(object $row, bool $admin): array
    {
        $amount = (int) $row->amount;
        $item = [
            'id' => (int) $row->id,
            'type' => $row->type,
            'balance_account' => $row->balance_account,
            'amount' => $amount,
            'abs_amount' => abs($amount),
            'direction' => $amount < 0 ? 'out' : 'in',
            'before_balance' => (int) $row->before_balance,
            'after_balance' => (int) $row->after_balance,
            'ticket_id' => $this->intOrNull($row->ticket_id),
            'trade_no' => $row->trade_no,
            'withdraw_method' => $row->withdraw_method,
            'withdraw_account_masked' => self::maskWithdrawAccount($row->withdraw_account),
            'user_note' => $row->user_note,
            'created_at' => $this->intOrNull($row->created_at),
        ];
        if (!$admin) {
            return $item;
        }

        return $item + [
            'user_id' => (int) $row->user_id,
            'user_email' => $row->user_email,
            'source' => $row->source,
            'admin_id' => $this->intOrNull($row->admin_id),
            'admin_email' => $row->admin_email,
            'ticket_status' => $this->intOrNull($row->ticket_status),
            'order_id' => $this->intOrNull($row->order_id),
            'related_user_id' => $this->intOrNull($row->related_user_id),
            'related_user_email' => $row->related_user_email,
            'distribution_level' => $this->intOrNull($row->distribution_level),
            'withdraw_account' => $row->withdraw_account,
            'admin_note' => $row->admin_note,
            'idempotency_key' => $row->idempotency_key,
        ];
    }

    private function pendingWithdrawals(int $userId): array
    {
        $query = $this->ticketCandidates($userId)->where('t.status', Ticket::STATUS_OPENING)
            ->where(fn (Builder $q) => $q->whereNotNull('w.id')->orWhere(fn (Builder $legacy) => $this->whereLegacyWithdraw($legacy)))
            ->whereNotExists(function (Builder $q) {
                $q->from('v2_commission_ledger as l')->selectRaw('1')->whereColumn('l.ticket_id', 't.id')
                    ->where('l.type', CommissionLedger::TYPE_WITHDRAW_PAYOUT);
            });
        $count = $query->count();
        $items = $query->orderByDesc('t.created_at')->orderByDesc('t.id')->limit(10)->get()->map(fn (object $row) => [
            'ticket_id' => (int) $row->ticket_id,
            'source' => $this->withdrawSource($row),
            'withdraw_method' => $row->withdraw_method,
            'withdraw_account_masked' => self::maskWithdrawAccount($row->withdraw_account),
            'requested_amount' => $this->intOrNull($row->requested_amount),
            'balance_snapshot' => $this->intOrNull($row->balance_snapshot),
            'status' => 'pending_review',
            'created_at' => $this->intOrNull($row->created_at),
        ])->all();

        return [$items, $count];
    }

    public function commissionContext(int $userId, ?int $ticketId): array
    {
        $user = DB::table('v2_user as u')->leftJoin('v2_user as inviter', 'inviter.id', '=', 'u.invite_user_id')
            ->where('u.id', $userId)->first(['u.id', 'u.email', 'u.commission_balance', 'u.invite_user_id', 'inviter.email as invite_user_email']);
        if (!$user) {
            throw new ApiException('用户不存在', 400202);
        }

        $focused = $this->commissionTicketCandidate($userId, $ticketId);
        $openTickets = $this->openCommissionTicketCandidates($userId);
        $openWithdrawals = $openTickets->filter(fn (object $row) => $this->withdrawSource($row) !== null);
        $openWithdrawCount = $openWithdrawals->count();
        $structured = DB::table('v2_commission_withdraw_request as w')->where('w.user_id', $userId)
            ->leftJoin('v2_ticket as t', fn ($join) => $join->on('t.id', '=', 'w.ticket_id')->on('t.user_id', '=', 'w.user_id'))
            ->select('w.ticket_id', 't.subject', 't.status', 't.level', 'w.id as request_id', 'w.withdraw_method', 'w.withdraw_account', 'w.requested_amount', 'w.balance_snapshot')
            ->selectRaw('COALESCE(t.created_at, w.created_at) AS created_at')->orderByDesc('w.created_at')->orderByDesc('w.id')->limit(10)->get();
        $candidates = $structured;
        if ($structured->count() < 10) {
            $legacy = $this->ticketCandidates($userId)->whereNull('w.id');
            $this->whereLegacyWithdraw($legacy);
            $candidates = $structured->concat($legacy->orderByDesc('t.created_at')->orderByDesc('t.id')->limit(10 - $structured->count())->get());
        }

        $candidates = $openWithdrawals->concat($candidates)->unique('ticket_id');
        $ids = $candidates->pluck('ticket_id');
        if ($focused) {
            $ids->push($focused->ticket_id);
        }
        $payouts = $ids->isEmpty() ? collect() : DB::table('v2_commission_ledger')->whereIn('ticket_id', $ids->unique()->values())
            ->where('user_id', $userId)->where('type', CommissionLedger::TYPE_WITHDRAW_PAYOUT)
            ->select('ticket_id')->selectRaw('COUNT(*) AS payout_count, SUM(ABS(amount)) AS payout_amount')->groupBy('ticket_id')->get()->keyBy('ticket_id');
        $withdrawTickets = $candidates->map(fn (object $row) => $this->withdrawCandidate($row, $payouts->get($row->ticket_id)))
            ->sortBy(fn (array $row) => [in_array($row['candidate_state'], ['pending', 'partially_settled'], true) ? 0 : 1, -$row['created_at'], -$row['ticket_id']])
            ->slice(0, max(10, $openWithdrawCount))->values()->all();
        $focusedTicket = $focused ? $this->withdrawCandidate($focused, $payouts->get($focused->ticket_id))
            + ['is_withdraw_ticket' => $this->withdrawSource($focused) !== null] : null;
        $balance = (int) $user->commission_balance;
        $limit = $this->withdrawLimitCents();

        return [
            'user' => [
                'id' => (int) $user->id,
                'email' => $user->email,
                'commission_balance' => $balance,
                'commission_balance_yuan' => $balance / 100,
                'invite_user_id' => $this->intOrNull($user->invite_user_id),
                'invite_user_email' => $user->invite_user_email,
            ],
            'site_config' => self::CURRENCY + [
                'withdraw_close' => (bool) (int) admin_setting('withdraw_close_enable', 0),
                'withdraw_methods' => $this->withdrawMethods(),
                'withdraw_limit_yuan' => $limit / 100,
                'withdraw_limit_cents' => $limit,
            ],
            'focused_ticket' => $focusedTicket,
            'withdraw_tickets' => $withdrawTickets,
            'recent_ledger' => $this->recentCommissionLedger($userId),
            'latest_open_ticket' => $openTickets->isEmpty() ? null : $this->replyTicketSummary($openTickets->first()),
            'default_reply_ticket' => $this->defaultReplyTicket($focused, $openTickets),
            'payout_defaults' => $this->payoutDefaults($focusedTicket, $withdrawTickets, $balance),
        ];
    }

    public function commissionTicketCandidate(int $userId, ?int $ticketId): ?object
    {
        return $ticketId === null ? null : $this->ticketCandidates($userId)->where('t.id', $ticketId)->first();
    }

    public function openCommissionTicketCandidates(int $userId): Collection
    {
        return $this->ticketCandidates($userId)->where('t.status', Ticket::STATUS_OPENING)
            ->orderByDesc('t.created_at')->orderByDesc('t.id')->limit(20)->get();
    }

    public function defaultReplyTicket(?object $focused, Collection $openTickets): ?array
    {
        if ($focused !== null && (int) $focused->status === Ticket::STATUS_OPENING) {
            return $this->replyTicketSummary($focused) + ['match_reason' => 'focused_open_ticket', 'should_default_check' => true];
        }

        $withdrawal = $openTickets->first(fn (object $row) => $this->withdrawSource($row) !== null);
        if ($withdrawal !== null) {
            return $this->replyTicketSummary($withdrawal) + ['match_reason' => 'latest_open_withdraw_ticket', 'should_default_check' => true];
        }

        $latest = $openTickets->first();

        return $latest === null ? null : $this->replyTicketSummary($latest) + ['match_reason' => 'latest_open_ticket', 'should_default_check' => false];
    }

    private function replyTicketSummary(object $row): array
    {
        $source = $this->withdrawSource($row);

        return [
            'ticket_id' => (int) $row->ticket_id,
            'subject' => $row->subject,
            'status' => (int) $row->status,
            'reply_status' => (int) $row->reply_status,
            'level' => (int) $row->level,
            'is_withdraw_ticket' => $source !== null,
            'source' => $source,
            'created_at' => $this->intOrNull($row->created_at),
        ];
    }

    private function payoutDefaults(?array $focused, array $withdrawTickets, int $balance): array
    {
        $actionable = fn (array $ticket): bool => in_array($ticket['candidate_state'], ['pending', 'partially_settled'], true);
        if (($focused['is_withdraw_ticket'] ?? false) && $actionable($focused)) {
            $selected = $focused;
            $reason = 'focused_actionable_withdraw_ticket';
        } else {
            $candidates = array_values(array_filter($withdrawTickets, $actionable));
            $selected = $candidates[0] ?? null;
            $reason = match (count($candidates)) {
                0 => 'no_actionable_withdraw_ticket',
                1 => 'single_actionable_withdraw_ticket',
                default => 'multiple_actionable_withdraw_tickets',
            };
        }

        $requested = $selected['requested_amount'] ?? null;
        $remaining = $requested === null ? null : max(0, $requested - $selected['settled_payout_amount']);
        $shouldExpand = $selected !== null && $remaining !== 0 && $balance > 0;
        if ($remaining === 0) {
            $reason = 'requested_amount_already_settled';
        } elseif ($selected !== null && $balance <= 0) {
            $reason = 'insufficient_commission_balance';
        }

        $structured = ($selected['source'] ?? null) === 'structured';

        return [
            'should_auto_expand' => $shouldExpand,
            'ticket_id' => $selected['ticket_id'] ?? null,
            'withdraw_method' => $structured ? $selected['withdraw_method'] : null,
            'withdraw_account' => $structured ? $selected['withdraw_account'] : null,
            'withdraw_account_masked' => $structured ? $selected['withdraw_account_masked'] : null,
            'suggested_payout_cents' => $shouldExpand && $remaining !== null ? min($balance, $remaining) : null,
            'remaining_requested_cents' => $remaining,
            'clipped_by_balance' => $shouldExpand && $remaining !== null && $remaining > $balance,
            'reason' => $reason,
        ];
    }

    private function ticketCandidates(int $userId): Builder
    {
        return DB::table('v2_ticket as t')->where('t.user_id', $userId)
            ->leftJoin('v2_commission_withdraw_request as w', fn ($join) => $join->on('w.ticket_id', '=', 't.id')->on('w.user_id', '=', 't.user_id'))
            ->select('t.id as ticket_id', 't.subject', 't.status', 't.reply_status', 't.level', 't.created_at', 'w.id as request_id', 'w.withdraw_method', 'w.withdraw_account', 'w.requested_amount', 'w.balance_snapshot');
    }

    private function whereLegacyWithdraw(Builder $query): Builder
    {
        return $query->where('t.level', 2)->where(fn (Builder $q) => $q->where('t.subject', 'like', '%[提现申请]%')
            ->orWhere('t.subject', 'like', '%[Commission Withdrawal Request]%'));
    }

    private function withdrawSource(object $row): ?string
    {
        if ($row->request_id !== null) {
            return 'structured';
        }
        $subject = $row->subject ?? '';
        return (int) $row->level === 2 && (str_contains($subject, '[提现申请]') || stripos($subject, '[Commission Withdrawal Request]') !== false)
            ? 'legacy_ticket_heuristic' : null;
    }

    private function withdrawCandidate(object $row, ?object $payout): array
    {
        $count = (int) ($payout->payout_count ?? 0);
        $status = $this->intOrNull($row->status);
        $state = $status === Ticket::STATUS_OPENING
            ? ($count > 0 ? 'partially_settled' : 'pending')
            : ($count > 0 ? 'settled' : 'closed_unsettled');

        return [
            'ticket_id' => (int) $row->ticket_id,
            'subject' => $row->subject,
            'status' => $status,
            'source' => $this->withdrawSource($row),
            'withdraw_method' => $row->withdraw_method,
            'withdraw_account' => $row->withdraw_account,
            'withdraw_account_masked' => self::maskWithdrawAccount($row->withdraw_account),
            'requested_amount' => $this->intOrNull($row->requested_amount),
            'balance_snapshot' => $this->intOrNull($row->balance_snapshot),
            'settled_payout_count' => $count,
            'settled_payout_amount' => (int) ($payout->payout_amount ?? 0),
            'candidate_state' => $state,
            'created_at' => $this->intOrNull($row->created_at),
        ];
    }

    private function recentCommissionLedger(int $userId): array
    {
        return DB::table('v2_commission_ledger as l')->where('l.user_id', $userId)->where('l.balance_account', CommissionLedger::ACCOUNT_COMMISSION)
            ->leftJoin('v2_user as operator', 'operator.id', '=', 'l.admin_id')->select('l.*', 'operator.email as admin_email')
            ->orderByDesc('l.created_at')->orderByDesc('l.id')->limit(5)->get()->map(function (object $row) {
                $item = $this->ledgerItem($row, false);
                unset($item['abs_amount'], $item['direction'], $item['trade_no']);
                return $item + ['admin_note' => $row->admin_note, 'admin_email' => $row->admin_email];
            })->all();
    }

    private function withdrawLimitCents(): int
    {
        return CommissionLedgerService::withdrawLimitCents();
    }

    private function withdrawMethods(): array
    {
        return array_values((array) admin_setting('commission_withdraw_method', Dict::WITHDRAW_METHOD_WHITELIST_DEFAULT));
    }

    private function requestedId(array $filters, string $name): ?int
    {
        if (isset($filters[$name . '_id'])) {
            return (int) $filters[$name . '_id'];
        }

        $email = trim($filters[$name . '_email'] ?? '');
        // Zero is an unmatched email. Keep an unmatched filter distinct from an absent one.
        return $email === '' ? null : (int) User::byEmail($email)->value('id');
    }

    private function filterId(Builder $query, string $column, ?int $id): void
    {
        if ($id === 0) {
            $query->whereRaw('1 = 0');
        } elseif ($id !== null) {
            $query->where($column, $id);
        }
    }

    private function filterDates(Builder $query, string $column, array $filters): void
    {
        if (isset($filters['start_at'])) {
            $query->where($column, '>=', (int) $filters['start_at']);
        }
        if (isset($filters['end_at'])) {
            $query->where($column, '<=', (int) $filters['end_at']);
        }
    }

    private function whereLike(Builder $query, string $column, string $pattern, string $boolean = 'and'): void
    {
        $escape = $query->getConnection()->getDriverName() === 'sqlite' ? "'\\'" : "'\\\\'";
        $query->whereRaw("$column LIKE ? ESCAPE $escape", [$pattern], $boolean);
    }

    private function pagination(array $filters, bool $admin, int $total): array
    {
        $size = (int) ($filters['pageSize'] ?? $filters['page_size'] ?? ($admin ? 20 : 10));
        return [
            'current_page' => (int) ($filters['current'] ?? 1),
            'per_page' => $size,
            'total' => $total,
            'last_page' => max(1, (int) ceil($total / $size)),
        ];
    }

    private function hasPage(array $pagination): bool
    {
        return $pagination['total'] > 0 && $pagination['current_page'] <= $pagination['last_page'];
    }

    private function intOrNull(mixed $value): ?int
    {
        return $value === null ? null : (int) $value;
    }
}
