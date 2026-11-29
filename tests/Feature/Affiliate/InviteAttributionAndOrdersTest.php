<?php

namespace Tests\Feature\Affiliate;

use App\Exceptions\ApiException;
use App\Models\CommissionLog;
use App\Models\InviteCode;
use App\Models\Order;
use App\Models\Plan;
use App\Models\User;
use App\Services\Auth\RegisterService;
use App\Services\OrderService;
use App\Services\Plugin\HookManager;
use App\Utils\CacheKey;
use App\Utils\Helper;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\Grammars\SQLiteGrammar;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Feature\TrafficCycle\TrafficCycleTestCase;

class InviteAttributionAndOrdersTest extends TrafficCycleTestCase
{
    public static function expiryModes(): array
    {
        return ['one use' => [0, true], 'permanent' => [1, false]];
    }

    #[DataProvider('expiryModes')]
    public function test_registration_records_the_issued_code_without_counting_a_visit(int $neverExpire, bool $used): void
    {
        $inviter = $this->makeUser();
        $code = $this->makeCode($inviter, 'IssUeD', 8);
        admin_setting([
            'invite_never_expire' => $neverExpire,
            'email_verify' => 1,
            'register_limit_by_ip_enable' => 1,
        ]);
        $emailKey = CacheKey::get('EMAIL_VERIFY_CODE', 'registered@example.test');
        Cache::put($emailKey, '654321', 300);
        $beforeTransaction = DB::transactionLevel();
        $observedAfter = null;
        HookManager::register('user.register.after', function (User $user) use (&$observedAfter, $emailKey, $code) {
            $observedAfter = [DB::transactionLevel(), $user->exists, $user->last_login_at, Cache::has($emailKey), $code->fresh()->status];
        });

        $connection = DB::connection();
        $grammar = $connection->getQueryGrammar();
        $connection->setQueryGrammar(new class ($connection) extends SQLiteGrammar {
            protected function compileLock(Builder $query, $value)
            {
                return $value === true ? '/* for update */' : '';
            }
        });
        $lockReads = [];
        DB::listen(function (QueryExecuted $query) use (&$lockReads, $code) {
            if (str_starts_with($query->sql, 'select') && str_contains($query->sql, '"v2_invite_code"') && in_array($code->code, $query->bindings, true)) {
                $lockReads[] = [str_contains($query->sql, '/* for update */'), $query->connection->transactionLevel()];
            }
        });
        try {
            [$ok, $user] = app(RegisterService::class)->register($this->registration($code->code));
        } finally {
            $connection->setQueryGrammar($grammar);
        }

        $this->assertTrue($ok);
        $this->assertSame([[$used, $beforeTransaction + 1]], $lockReads);
        $this->assertSame($inviter->id, $user->invite_user_id);
        $this->assertSame($inviter->id, $user->register_invite_user->id);
        $this->assertSame($code->id, $user->register_invite_code_id);
        $this->assertSame($code->code, $user->register_invite_code);
        $this->assertSame(8, (int) $code->fresh()->pv);
        $this->assertSame([$beforeTransaction, true, null, true, $used], $observedAfter);
        $this->assertFalse(Cache::has($emailKey));
        $this->assertGreaterThan(0, $user->fresh()->last_login_at);
    }

    public function test_invalid_optional_code_is_unattributed_and_invalid_required_code_is_rejected(): void
    {
        $register = app(RegisterService::class);
        admin_setting(['invite_force' => 0]);
        [$ok, $user] = $register->register($this->registration('unknown'));
        $this->assertTrue($ok);
        $this->assertNull($user->invite_user_id);
        $this->assertNull($user->register_invite_code);

        admin_setting(['invite_force' => 1]);
        $this->expectException(ApiException::class);
        $this->expectExceptionCode(400);
        $register->register($this->registration('unknown', 'required@example.test'));
    }

    public function test_saving_failure_rolls_back_code_use_and_skips_post_registration_side_effects(): void
    {
        $code = $this->makeCode($this->makeUser(), 'rollback');
        admin_setting(['invite_never_expire' => 0, 'email_verify' => 1]);
        $emailKey = CacheKey::get('EMAIL_VERIFY_CODE', 'registered@example.test');
        Cache::put($emailKey, '654321', 300);
        $afterCalls = 0;
        HookManager::register('user.register.after', function () use (&$afterCalls) { $afterCalls++; });
        Event::listen('eloquent.saving: ' . User::class, fn (User $user) => $user->email === 'registered@example.test' ? false : null);

        [$ok, $error] = app(RegisterService::class)->register($this->registration($code->code));

        $this->assertFalse($ok);
        $this->assertSame(500, $error[0]);
        $this->assertFalse($code->fresh()->status);
        $this->assertTrue(Cache::has($emailKey));
        $this->assertSame(0, $afterCalls);
        $this->assertDatabaseMissing('v2_user', ['email' => 'registered@example.test']);
    }

    public function test_new_orders_snapshot_attribution_before_free_or_balance_funded_amounts_are_applied(): void
    {
        $inviter = $this->makeUser(['commission_type' => User::COMMISSION_TYPE_ONETIME]);
        $buyer = $this->makeUser(['invite_user_id' => $inviter->id, 'balance' => 4000]);
        $plan = $this->makePlan(['capacity_limit' => null]);
        $first = OrderService::createFromRequest($buyer, $plan, 'month_price');
        $first->forceFill(['status' => Order::STATUS_COMPLETED, 'paid_at' => time()])->save();
        $repeat = OrderService::createFromRequest($buyer, $plan, 'month_price');
        $repeat->forceFill(['status' => Order::STATUS_COMPLETED, 'paid_at' => time()])->save();
        $inviter->update(['commission_type' => User::COMMISSION_TYPE_PERIOD]);
        $renewalBuyer = $this->makeUser(['invite_user_id' => $inviter->id, 'plan_id' => $plan->id, 'expired_at' => time() + 3600]);
        $renewal = OrderService::createFromRequest($renewalBuyer, $plan, 'month_price');
        $renewal->forceFill(['status' => Order::STATUS_COMPLETED, 'paid_at' => time()])->save();
        $freeBuyer = $this->makeUser(['invite_user_id' => $inviter->id, 'discount' => 100]);
        $free = OrderService::createFromRequest($freeBuyer, $plan, 'month_price');
        $free->forceFill(['status' => Order::STATUS_COMPLETED, 'paid_at' => time()])->save();

        Sanctum::actingAs($inviter);
        $items = collect($this->getJson('/api/v1/user/invite/orders')->assertOk()->json('data.items'))->keyBy('order_id');
        $this->assertSame([0, 3000, 3000, 300, 'pending_confirm'], $this->orderAmounts($items[$first->id]));
        $this->assertSame([2000, 1000, 3000, 0, 'no_commission'], $this->orderAmounts($items[$repeat->id]));
        $this->assertSame([3000, 0, 3000, 300, 'pending_confirm'], $this->orderAmounts($items[$renewal->id]));
        $this->assertSame(Order::TYPE_RENEWAL, $items[$renewal->id]['order_type']);
        $this->assertSame([0, 0, 0, 0, 'no_commission'], $this->orderAmounts($items[$free->id]));
        $this->assertSame('month_price', $items[$free->id]['period']);
    }

    public function test_rebinding_scopes_orders_code_choices_and_statistics_without_relying_on_email(): void
    {
        $old = $this->makeUser();
        $current = $this->makeUser();
        $this->makeCode($old, 'secret-old');
        $this->makeCode($old, 'first');
        $this->makeCode($current, 'current');
        $buyer = $this->makeUser([
            'email' => 'former@example.test', 'invite_user_id' => $old->id,
            'register_invite_user_id' => $old->id, 'register_invite_code' => 'secret-old',
        ]);
        $history = $this->makeOrder($buyer, $old, ['total_amount' => 1800, 'commission_balance' => 180]);
        $buyer->update(['email' => 'renamed@example.test', 'invite_user_id' => $current->id]);
        $newOrder = $this->makeOrder($buyer, $current, ['total_amount' => 600, 'commission_balance' => 60]);
        $unrelated = $this->makeUser();
        $this->makeOrder($unrelated, $old);
        $this->makeOrder($buyer, null);
        $legacy = $this->makeUser(['invite_user_id' => $current->id]);
        admin_setting(['commission_distribution_enable' => 1, 'commission_distribution_l1' => 70]);

        Sanctum::actingAs($current);
        $invitees = $this->getJson('/api/v1/user/invite/invitees?page_size=1')->assertOk()
            ->assertJsonPath('data.summary.total_invitees', 2)
            ->assertJsonPath('data.summary.total_consumed_amount', 600)
            ->assertJsonPath('data.summary.total_pending_commission', 42)
            ->assertJsonPath('data.meta.invite_codes', ['current'])
            ->assertJsonPath('data.items.0.invitee_id', $legacy->id)
            ->assertJsonPath('data.items.0.attribution_source', 'legacy_unknown');
        $this->assertStringNotContainsString('secret-old', $invitees->getContent());

        $this->getJson('/api/v1/user/invite/invitees?has_order=yes')->assertOk()
            ->assertJsonPath('data.items.0.invitee_id', $buyer->id)
            ->assertJsonPath('data.items.0.attribution_source', 'reassigned')
            ->assertJsonPath('data.items.0.invite_code', null)
            ->assertJsonPath('data.items.0.masked_email', 're***d@example.test')
            ->assertJsonMissingPath('data.items.0.email');
        $this->getJson('/api/v1/user/invite/invitees?invite_code=secret-old')->assertOk()->assertJsonCount(0, 'data.items');
        $this->getJson('/api/v1/user/invite/orders?invitee_id=' . $buyer->id)->assertOk()
            ->assertJsonCount(1, 'data.items')->assertJsonPath('data.items.0.order_id', $newOrder->id);
        $this->getJson('/api/v1/user/invite/orders?invitee_id=' . $unrelated->id)->assertOk()->assertJsonPath('data.pagination.total', 0);

        Sanctum::actingAs($old);
        $this->getJson('/api/v1/user/invite/orders?invitee_id=' . $buyer->id)->assertOk()
            ->assertJsonPath('data.items.0.order_id', $history->id);
        $this->getJson('/api/v1/user/invite/invitees')->assertOk()->assertJsonPath('data.meta.invite_codes', ['first', 'secret-old']);
    }

    public function test_indirect_visibility_begins_with_a_positive_log_and_order_number_search_is_literal(): void
    {
        $direct = $this->makeUser();
        $indirect = $this->makeUser();
        $buyer = $this->makeUser(['invite_user_id' => $direct->id]);
        $order = $this->makeOrder($buyer, $direct, ['trade_no' => 'test%_\\42', 'commission_balance' => 95]);
        $this->makeOrder($buyer, $direct, ['trade_no' => 'testAB\\42']);
        $ownOrder = $this->makeOrder($buyer, $indirect);
        $this->addLog($order, $indirect, 0);
        Sanctum::actingAs($indirect);
        $this->getJson('/api/v1/user/invite/orders?relation_type=indirect')->assertOk()->assertJsonCount(0, 'data.items');

        $this->addLog($order, $direct, 67);
        $this->addLog($order, $indirect, 28);
        $this->addLog($ownOrder, $indirect, 10);
        $this->getJson('/api/v1/user/invite/orders?trade_no=' . rawurlencode('test%_\\'))->assertOk()
            ->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.items.0.order_id', $order->id)
            ->assertJsonPath('data.items.0.relation_type', 'indirect')
            ->assertJsonPath('data.items.0.expected_commission', 28)
            ->assertJsonPath('data.items.0.earned_commission', 28)
            ->assertJsonPath('data.items.0.credited_to', 'unknown')
            ->assertJsonMissingPath('data.items.0.order_commission_total')
            ->assertJsonMissingPath('data.items.0.invitee_email');
        $this->getJson('/api/v1/user/invite/orders')->assertOk()
            ->assertJsonCount(2, 'data.items')->assertJsonPath('data.summary.confirmed_commission_total', 38);
        $this->getJson('/api/v1/user/invite/orders?relation_type=direct')->assertOk()
            ->assertJsonCount(1, 'data.items')->assertJsonPath('data.items.0.order_id', $ownOrder->id);

        $withoutDirectInviter = $this->makeOrder($buyer, null);
        $this->addLog($withoutDirectInviter, $indirect, 5);
        $this->actingAsAdmin();
        $this->getJson($this->adminApi('affiliate/orders') . '?trade_no=' . $withoutDirectInviter->trade_no)->assertOk()
            ->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.items.0.order_id', $withoutDirectInviter->id)
            ->assertJsonPath('data.summary.confirmed_commission_total', 5);
    }

    public function test_rebind_between_invitee_page_and_statistics_cannot_expose_the_new_inviters_orders(): void
    {
        $old = $this->makeUser();
        $new = $this->makeUser();
        $buyer = $this->makeUser(['invite_user_id' => $old->id]);
        $order = $this->makeOrder($buyer, $new, ['total_amount' => 4567]);
        $this->addLog($order, $new, 123);
        $changed = false;
        DB::listen(function (QueryExecuted $query) use ($buyer, $new, &$changed) {
            if (!$changed && str_contains($query->sql, 'AS attribution_source')) {
                $changed = true;
                User::whereKey($buyer->id)->update(['invite_user_id' => $new->id]);
            }
        });

        Sanctum::actingAs($old);
        $this->getJson('/api/v1/user/invite/invitees')->assertOk()
            ->assertJsonPath('data.items.0.invitee_id', $buyer->id)
            ->assertJsonPath('data.items.0.consumed_amount', 0)
            ->assertJsonPath('data.items.0.earned_commission', 0);
        $this->assertTrue($changed);
    }

    public function test_admin_orders_return_same_second_commission_logs_in_distribution_order(): void
    {
        $time = $this->at('2026-11-29 12:00:00');
        $l1 = $this->makeUser();
        $l2 = $this->makeUser();
        $l3 = $this->makeUser();
        $order = $this->makeOrder($this->makeUser(), $l1, ['commission_status' => 2]);
        $this->addLog($order, $l1, 70);
        $this->addLog($order, $l2, 20);
        $this->addLog($order, $l3, 10);
        $this->actingAsAdmin();

        $response = $this->getJson($this->adminApi('affiliate/orders'))->assertOk()
            ->assertJsonPath('data.items.0.order_id', $order->id)
            ->assertJsonPath('data.items.0.commission_confirmed_at', $time);
        $logs = collect($response->json('data.items.0.commission_logs'));
        $this->assertSame([$time, $time, $time], $logs->pluck('created_at')->all());
        $this->assertSame([$l1->id, $l2->id, $l3->id], $logs->pluck('invite_user_id')->all());
    }

    public function test_state_filtered_totals_distinguish_the_global_return_pool_from_inviter_share(): void
    {
        $inviter = $this->makeUser();
        $second = $this->makeUser();
        $buyer = $this->makeUser(['invite_user_id' => $inviter->id]);
        admin_setting(['commission_distribution_enable' => 1, 'commission_distribution_l1' => 70]);
        $pending = $this->makeOrder($buyer, $inviter, ['commission_balance' => 95]);
        $paying = $this->makeOrder($buyer, $inviter, ['commission_balance' => 15, 'commission_status' => 1, 'type' => Order::TYPE_RESET_TRAFFIC]);
        $confirmed = $this->makeOrder($buyer, $inviter, ['commission_status' => 3]);
        $this->addLog($confirmed, $inviter, 21);
        $this->addLog($confirmed, $inviter, 6);
        $this->addLog($confirmed, $second, 8);
        $this->addLog($confirmed, $inviter, -3);
        $invalidAfterPayout = $this->makeOrder($buyer, $inviter, ['commission_status' => 3]);
        $this->addLog($invalidAfterPayout, $inviter, 10);
        $this->makeOrder($buyer, $inviter, ['status' => Order::STATUS_PENDING]);
        $this->makeOrder($buyer, $inviter, ['status' => Order::STATUS_CANCELLED]);
        $this->makeOrder($buyer, $inviter, ['status' => Order::STATUS_DISCOUNTED]);
        $this->makeOrder($buyer, $inviter, ['commission_status' => 2]);

        Sanctum::actingAs($inviter);
        $this->getJson('/api/v1/user/invite/invitees')->assertOk()
            ->assertJsonPath('data.items.0.order_count', 8)
            ->assertJsonPath('data.items.0.paid_order_count', 6)
            ->assertJsonPath('data.items.0.pending_commission', 78);
        $this->getJson('/api/v1/user/invite/orders?commission_state=pending_confirm')->assertOk()
            ->assertJsonPath('data.summary.pending_commission_total', 67)
            ->assertJsonPath('data.items.0.order_id', $pending->id)
            ->assertJsonPath('data.items.0.confirm_available_at', $pending->updated_at + 259200);
        $this->getJson('/api/v1/user/invite/orders?commission_state=paying')->assertOk()
            ->assertJsonPath('data.summary.pending_commission_total', 11)
            ->assertJsonPath('data.items.0.order_id', $paying->id);
        foreach (['order_unpaid', 'order_cancelled', 'order_discounted', 'settled_zero'] as $state) {
            $this->getJson('/api/v1/user/invite/orders?commission_state=' . $state)->assertOk()
                ->assertJsonCount(1, 'data.items')->assertJsonPath('data.items.0.commission_state', $state)
                ->assertJsonPath('data.summary.pending_commission_total', 0);
        }

        $this->actingAsAdmin();
        $path = $this->adminApi('affiliate/orders');
        $this->getJson($path)->assertOk()
            ->assertJsonPath('data.summary.scope', 'global')
            ->assertJsonPath('data.summary.pending_commission_total', 95)
            ->assertJsonPath('data.summary.paying_commission_total', 15)
            ->assertJsonPath('data.summary.confirmed_commission_total', 45);
        $this->getJson($path . '?invite_user_id=' . $inviter->id)->assertOk()
            ->assertJsonPath('data.summary.scope', 'inviter')
            ->assertJsonPath('data.summary.pending_commission_total', 67)
            ->assertJsonPath('data.summary.paying_commission_total', 11)
            ->assertJsonPath('data.summary.confirmed_commission_total', 37);
        $this->getJson($path . '?commission_state=confirmed')->assertOk()->assertJsonCount(2, 'data.items')
            ->assertJsonPath('data.items.0.commission_anomaly', 'marked_invalid_after_payout')
            ->assertJsonPath('data.items.1.commission_anomaly', 'duplicate_payout_logs')
            ->assertJsonPath('data.items.1.logged_commission_total', 35);
    }

    public function test_admin_id_filters_take_priority_over_email_and_unassigned_users_have_zero_scope_stats(): void
    {
        $inviter = $this->makeUser();
        $user = $this->makeUser(['email' => 'unassigned@example.test']);
        $this->makeOrder($user, null);
        $this->actingAsAdmin();
        $invites = $this->adminApi('affiliate/invites');
        $orders = $this->adminApi('affiliate/orders');

        $this->getJson($invites . '?user_id=' . $user->id . '&user_email=' . $inviter->email . '&page_size=1')->assertOk()
            ->assertJsonPath('data.pagination.per_page', 1)
            ->assertJsonPath('data.items.0.email', $user->email)
            ->assertJsonPath('data.items.0.attribution_source', 'unassigned')
            ->assertJsonPath('data.items.0.order_count', 0)
            ->assertJsonPath('data.items.0.last_order_at', null);
        $this->getJson($invites . '?user_email=%20' . rawurlencode(strtoupper($user->email)) . '%20')->assertOk()
            ->assertJsonPath('data.items.0.user_id', $user->id);
        $this->getJson($invites . '?user_id=' . $user->id . '&user_email=' . str_repeat('x', 192))->assertOk()
            ->assertJsonPath('data.items.0.user_id', $user->id);
        $this->getJson($invites . '?user_email=unknown%40example.test')->assertOk()->assertJsonPath('data.pagination.total', 0);
        $this->getJson($orders . '?user_email=%20%20&only_invited=0')->assertOk()->assertJsonPath('data.pagination.total', 1);
        $this->getJson($orders . '?user_id=' . $user->id)->assertOk()->assertJsonPath('data.pagination.total', 0);
    }

    public function test_admin_orders_flag_settled_commission_without_a_positive_log(): void
    {
        $order = $this->makeOrder($this->makeUser(), $this->makeUser(), ['commission_status' => 2]);
        $this->actingAsAdmin();

        $this->getJson($this->adminApi('affiliate/orders') . '?commission_state=settled_zero')->assertOk()
            ->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.items.0.order_id', $order->id)
            ->assertJsonPath('data.items.0.commission_state', 'settled_zero')
            ->assertJsonPath('data.items.0.commission_anomaly', 'settled_without_log')
            ->assertJsonPath('data.items.0.logged_commission_total', 0)
            ->assertJsonPath('data.items.0.commission_logs', []);
    }

    public function test_existing_invite_and_ticket_endpoints_keep_their_envelopes(): void
    {
        Sanctum::actingAs($this->makeUser());
        $this->getJson('/api/v1/user/invite/save')->assertOk()->assertJsonPath('data', true);
        $this->getJson('/api/v1/user/invite/fetch')->assertOk()->assertJsonCount(1, 'data.codes')->assertJsonCount(5, 'data.stat');
        $this->getJson('/api/v1/user/invite/details')->assertOk()->assertExactJson(['data' => [], 'total' => 0]);
        $this->getJson('/api/v1/user/ticket/fetch')->assertOk()->assertJsonPath('data', []);
    }

    public function test_invitee_and_order_page_query_counts_do_not_grow_per_row(): void
    {
        $inviter = $this->makeUser();
        for ($i = 0; $i < 4; $i++) {
            $buyer = $this->makeUser(['invite_user_id' => $inviter->id]);
            $this->addLog($this->makeOrder($buyer, $inviter), $inviter, 50);
        }
        Sanctum::actingAs($inviter);

        DB::enableQueryLog();
        try {
            foreach (['invitees', 'orders'] as $endpoint) {
                $path = '/api/v1/user/invite/' . $endpoint;
                $this->getJson($path)->assertOk();
                $counts = [];
                foreach ([1, 4] as $size) {
                    DB::flushQueryLog();
                    $this->getJson($path . '?page_size=' . $size)->assertOk()->assertJsonCount($size, 'data.items');
                    $counts[] = count(DB::getQueryLog());
                }
                $this->assertSame($counts[0], $counts[1], $endpoint);
            }
        } finally {
            DB::disableQueryLog();
            DB::flushQueryLog();
        }
    }

    private function registration(string $code, string $email = 'registered@example.test'): Request
    {
        return Request::create('/api/v1/passport/auth/register', 'POST', [
            'email' => $email, 'password' => 'test-password', 'invite_code' => $code, 'email_code' => '654321',
        ]);
    }

    private function makeCode(User $user, string $code, int $pv = 0): InviteCode
    {
        return InviteCode::forceCreate(['user_id' => $user->id, 'code' => $code, 'pv' => $pv])->refresh();
    }

    private function makeOrder(User $buyer, ?User $inviter, array $attributes = []): Order
    {
        return Order::create(array_replace([
            'user_id' => $buyer->id, 'invite_user_id' => $inviter?->id, 'plan_id' => 0,
            'trade_no' => Helper::guid(), 'type' => Order::TYPE_NEW_PURCHASE, 'period' => Plan::PERIOD_MONTHLY,
            'status' => Order::STATUS_COMPLETED, 'total_amount' => 1000, 'commission_balance' => 100,
            'paid_at' => time(),
        ], $attributes))->refresh();
    }

    private function addLog(Order $order, User $inviter, int $amount): void
    {
        CommissionLog::create([
            'trade_no' => $order->trade_no, 'user_id' => $order->user_id, 'invite_user_id' => $inviter->id,
            'get_amount' => $amount, 'order_amount' => $order->total_amount,
        ]);
    }

    private function orderAmounts(array $order): array
    {
        return [$order['total_amount'], $order['balance_amount'], $order['paid_amount'], $order['expected_commission'], $order['commission_state']];
    }
}
