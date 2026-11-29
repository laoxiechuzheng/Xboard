<?php

namespace Tests\Feature\Affiliate;

use App\Models\AdminAuditLog;
use App\Models\CommissionLedger;
use App\Models\CommissionLog;
use App\Models\CommissionWithdrawRequest;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Ticket;
use App\Models\User;
use App\Services\Plugin\HookManager;
use App\Services\TrafficCycleService;
use App\Utils\Helper;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Feature\TrafficCycle\TrafficCycleTestCase;

class CommissionLedgerAndAdminDeductTest extends TrafficCycleTestCase
{
    public static function legacyAndStructuredAmounts(): array
    {
        return ['LiquidNext with no amount' => [null], 'EZ with an amount' => [21500]];
    }

    #[DataProvider('legacyAndStructuredAmounts')]
    public function test_withdrawal_creates_an_unfunded_request_with_original_ticket_body(?int $amount): void
    {
        $user = $this->makeUser(['commission_balance' => 25000]);
        admin_setting(['commission_withdraw_limit' => '200', 'commission_withdraw_method' => ['USDT']]);
        Sanctum::actingAs($user);
        $transactionLevel = DB::transactionLevel();
        $after = null;
        $inTransaction = [];
        DB::listen(function (QueryExecuted $query) use ($transactionLevel, &$inTransaction) {
            if ($query->connection->transactionLevel() > $transactionLevel) {
                $inTransaction[] = $query->sql;
            }
        });
        HookManager::register('ticket.create.after', function (Ticket $ticket) use (&$after) {
            $after = [DB::transactionLevel(), CommissionWithdrawRequest::where('ticket_id', $ticket->id)->exists()];
        });

        $request = ['withdraw_method' => 'USDT', 'withdraw_account' => 'wallet-0123456789'];
        if ($amount !== null) {
            $request['withdraw_amount'] = $amount;
        }
        $this->postJson('/api/v1/user/ticket/withdraw', $request)->assertOk()->assertJsonPath('data', true);
        $ticket = Ticket::where('user_id', $user->id)->sole();
        $withdrawal = CommissionWithdrawRequest::where('ticket_id', $ticket->id)->sole();
        $this->assertSame([$transactionLevel, true], $after);
        $this->assertStringStartsWith('select * from "v2_user"', $inTransaction[0]);
        $this->assertSame($amount, $withdrawal->requested_amount);
        $this->assertSame(25000, $withdrawal->balance_snapshot);
        $this->assertSame(25000, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 0);
        $this->assertSame(__('Withdrawal method') . '：USDT' . "\r\n" . __('Withdrawal account') . '：wallet-0123456789', $ticket->messages()->sole()->message);
        $this->postJson('/api/v1/user/ticket/withdraw', $request)->assertStatus(400);
    }

    public function test_invalid_withdrawal_amounts_and_overlong_fields_cannot_create_a_ticket(): void
    {
        $user = $this->makeUser(['commission_balance' => 25000]);
        admin_setting(['commission_withdraw_limit' => 200]);
        Sanctum::actingAs($user);
        $valid = ['withdraw_method' => 'USDT', 'withdraw_account' => 'account'];
        foreach ([
            ['withdraw_amount' => 19999], ['withdraw_amount' => 25001], ['withdraw_amount' => 1.5],
            ['withdraw_amount' => 2147483648], ['withdraw_amount' => 0],
            ['withdraw_method' => str_repeat('x', 65)], ['withdraw_account' => str_repeat('x', 256)],
        ] as $override) {
            $this->postJson('/api/v1/user/ticket/withdraw', $override + $valid)->assertUnprocessable();
        }
        $user->update(['commission_balance' => 19999]);
        $this->postJson('/api/v1/user/ticket/withdraw', $valid)->assertUnprocessable();
        $this->assertDatabaseCount('v2_ticket', 0);
        $this->assertDatabaseCount('v2_commission_withdraw_request', 0);
    }

    public function test_blank_withdrawal_limit_defaults_to_10000_cents_across_affiliate_routes(): void
    {
        $admin = $this->makeAdmin();
        $user = $this->makeUser(['commission_balance' => 10000]);
        admin_setting(['commission_withdraw_limit' => '']);

        Sanctum::actingAs($admin);
        $contextPath = $this->adminApi('user/commission/context') . '?user_id=' . $user->id;
        $this->getJson($contextPath)->assertOk()
            ->assertJsonPath('data.site_config.withdraw_limit_cents', 10000)
            ->assertJsonPath('data.withdraw_tickets', []);

        Sanctum::actingAs($user);
        $ledgerPath = '/api/v1/user/invite/ledger';
        $this->getJson($ledgerPath)->assertOk()->assertJsonPath('data.meta.withdraw_limit_cents', 10000);
        $withdrawPath = '/api/v1/user/ticket/withdraw';
        $request = ['withdraw_method' => 'USDT', 'withdraw_account' => 'test-account'];
        $this->postJson($withdrawPath, $request + ['withdraw_amount' => 9999])->assertUnprocessable();
        $this->postJson($withdrawPath, $request + ['withdraw_amount' => 10000])->assertOk()->assertJsonPath('data', true);
        $this->assertDatabaseHas('v2_commission_withdraw_request', ['user_id' => $user->id, 'requested_amount' => 10000]);

        admin_setting(['commission_withdraw_limit' => '0']);
        Sanctum::actingAs($admin);
        $this->getJson($contextPath)->assertOk()->assertJsonPath('data.site_config.withdraw_limit_cents', 0);
        Sanctum::actingAs($user);
        $this->getJson($ledgerPath)->assertOk()->assertJsonPath('data.meta.withdraw_limit_cents', 0);
    }

    public function test_withdrawal_metadata_failure_rolls_back_the_ticket_and_first_message(): void
    {
        Sanctum::actingAs($this->makeUser(['commission_balance' => 25000]));
        Event::listen('eloquent.creating: ' . CommissionWithdrawRequest::class, fn () => false);
        $this->postJson('/api/v1/user/ticket/withdraw', ['withdraw_method' => 'USDT', 'withdraw_account' => 'test-account'])->assertServerError();
        $this->assertDatabaseCount('v2_ticket', 0);
        $this->assertDatabaseCount('v2_ticket_message', 0);
        $this->assertDatabaseCount('v2_commission_withdraw_request', 0);
    }

    public function test_pending_requests_include_legacy_open_tickets_without_exposing_accounts_or_paid_requests(): void
    {
        $user = $this->makeUser(['commission_balance' => 25000]);
        $structured = $this->makeTicket($user);
        $this->makeWithdrawRequest($structured);
        $legacy = $this->makeTicket($user, ['subject' => '[提现申请] 历史工单']);
        $paid = $this->makeTicket($user, ['subject' => '[Commission Withdrawal Request] paid']);
        $this->makeLedger($user, ['ticket_id' => $paid->id, 'type' => 'withdraw_payout', 'amount' => -100]);
        $this->makeTicket($user, ['status' => Ticket::STATUS_CLOSED]);
        $this->makeTicket($user, ['level' => 0]);
        $this->makeTicket($this->makeUser());
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/v1/user/invite/ledger')->assertOk()
            ->assertJsonPath('data.summary.pending_withdraw_request_count', 2)
            ->assertJsonPath('data.meta.tracking_policy', 'since_ledger_enabled')
            ->assertJsonPath('data.meta.withdraw_limit_cents', 10000);
        $requests = collect($response->json('data.pending_requests'))->keyBy('ticket_id');
        $this->assertSame('structured', $requests[$structured->id]['source']);
        $this->assertSame('138****5678', $requests[$structured->id]['withdraw_account_masked']);
        $this->assertSame('pending_review', $requests[$structured->id]['status']);
        $this->assertSame('legacy_ticket_heuristic', $requests[$legacy->id]['source']);
        $this->assertNull($requests[$legacy->id]['requested_amount']);
        $this->assertStringNotContainsString('13812345678', $response->getContent());
    }

    public function test_transfer_is_recorded_and_an_insufficient_transfer_leaves_no_second_entry(): void
    {
        $user = $this->makeUser(['commission_balance' => 7000, 'balance' => 300]);
        Sanctum::actingAs($user);
        $this->postJson('/api/v1/user/transfer', ['transfer_amount' => 2000])->assertOk()->assertJsonPath('data', true);
        $this->postJson('/api/v1/user/transfer', ['transfer_amount' => 5001])->assertStatus(400);
        $this->assertSame(2300, (int) $user->fresh()->balance);
        $this->assertDatabaseCount('v2_commission_ledger', 1);
        $this->assertDatabaseHas('v2_commission_ledger', [
            'user_id' => $user->id, 'type' => 'transfer_to_balance', 'source' => 'user_transfer',
            'balance_account' => 'commission_balance', 'before_balance' => 7000, 'after_balance' => 5000, 'amount' => -2000,
        ]);
        $this->getJson('/api/v1/user/invite/ledger?category=deductions')->assertOk()
            ->assertJsonPath('data.summary.transfer_out_amount', 2000)->assertJsonPath('data.items.0.direction', 'out');
    }

    public function test_admin_context_uses_live_ticket_and_payout_state_and_the_commission_balance_track(): void
    {
        $admin = $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 25000]);
        admin_setting(['commission_withdraw_limit' => '200.75', 'commission_withdraw_method' => ['USDT'], 'withdraw_close_enable' => 1]);
        $open = $this->makeTicket($user);
        $this->makeWithdrawRequest($open);
        $partial = $this->makeTicket($user);
        $this->makeWithdrawRequest($partial);
        $closedPaid = $this->makeTicket($user, ['status' => Ticket::STATUS_CLOSED]);
        $this->makeWithdrawRequest($closedPaid);
        $closedUnpaid = $this->makeTicket($user, ['status' => Ticket::STATUS_CLOSED, 'subject' => '[提现申请] old']);
        $other = $this->makeTicket($this->makeUser());
        $this->makeLedger($user, ['ticket_id' => $partial->id, 'admin_id' => $admin->id, 'type' => 'withdraw_payout', 'amount' => -1000]);
        $this->makeLedger($user, ['ticket_id' => $closedPaid->id, 'type' => 'withdraw_payout', 'amount' => -2000]);
        $this->makeLedger($user, ['balance_account' => 'balance', 'type' => 'commission_credit', 'amount' => 400]);

        $path = $this->adminApi('user/commission/context') . '?user_id=' . $user->id;
        $this->getJson($path . '&ticket_id=' . $other->id)->assertOk()->assertJsonPath('data.focused_ticket', null);
        $response = $this->getJson($path . '&ticket_id=' . $partial->id)->assertOk()
            ->assertJsonPath('data.site_config.withdraw_limit_cents', 20075)
            ->assertJsonPath('data.site_config.withdraw_close', true)
            ->assertJsonPath('data.focused_ticket.is_withdraw_ticket', true)
            ->assertJsonPath('data.focused_ticket.settled_payout_amount', 1000)
            ->assertJsonPath('data.focused_ticket.withdraw_account', '13812345678')
            ->assertJsonCount(2, 'data.recent_ledger')
            ->assertJsonPath('data.recent_ledger.0.balance_account', 'commission_balance');
        $states = collect($response->json('data.withdraw_tickets'))->pluck('candidate_state', 'ticket_id');
        $this->assertSame('pending', $states[$open->id]);
        $this->assertSame('partially_settled', $states[$partial->id]);
        $this->assertSame('settled', $states[$closedPaid->id]);
        $this->assertSame('closed_unsettled', $states[$closedUnpaid->id]);
        $this->assertEqualsCanonicalizing([$open->id, $partial->id], $states->keys()->take(2)->all());
        $this->assertDatabaseCount('v2_admin_audit_log', 0);
    }

    public function test_admin_payout_deduction_increase_and_legacy_edits_chain_without_closing_a_ticket(): void
    {
        $admin = $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 25000]);
        $ticket = $this->makeTicket($user);
        admin_setting(['withdraw_close_enable' => 1, 'commission_withdraw_method' => ['USDT']]);

        $this->updateUser($user, [
            'commission_balance' => '200.00', 'commission_target_balance_cents' => 20000,
            'commission_change_type' => 'withdraw_payout', 'commission_withdraw_method' => 'Retired method',
            'commission_withdraw_account' => '13812345678', 'commission_ticket_id' => $ticket->id,
            'commission_user_note' => 'Paid in part', 'commission_admin_note' => 'Internal reference',
        ])->assertOk()->assertJsonPath('data', true);
        $this->updateUser($user, ['commission_target_balance_cents' => 18000, 'commission_change_type' => 'admin_deduct', 'commission_admin_note' => 'Correction'])->assertOk();
        $this->updateUser($user, ['commission_target_balance_cents' => 18111, 'commission_change_type' => 'admin_add'])->assertOk();
        $this->updateUser($user, ['commission_balance' => '179.99'])->assertOk();

        $this->assertSame(17999, (int) $user->fresh()->commission_balance);
        $this->assertSame(0, (int) $ticket->fresh()->status);
        $this->assertCount(0, $ticket->messages);
        $this->assertSame([
            ['withdraw_payout', 'admin_user_update', -5000, 25000, 20000],
            ['admin_deduct', 'admin_user_update', -2000, 20000, 18000],
            ['admin_add', 'admin_user_update', 111, 18000, 18111],
            ['admin_deduct', 'legacy_user_update', -112, 18111, 17999],
        ], CommissionLedger::where('user_id', $user->id)->orderBy('id')->get()->map(
            fn (CommissionLedger $row) => [$row->type, $row->source, $row->amount, $row->before_balance, $row->after_balance]
        )->all());
        $audit = AdminAuditLog::where('admin_id', $admin->id)->orderBy('id')->firstOrFail();
        $this->assertStringNotContainsString('13812345678', json_encode($audit->request_data, JSON_THROW_ON_ERROR));

        Sanctum::actingAs($user);
        $this->getJson('/api/v1/user/invite/ledger?category=credits&type=withdraw_payout')->assertOk()
            ->assertJsonPath('data.items.0.withdraw_account_masked', '138****5678')
            ->assertJsonPath('data.items.0.user_note', 'Paid in part')
            ->assertJsonMissingPath('data.items.0.withdraw_account')
            ->assertJsonMissingPath('data.items.0.metadata')
            ->assertJsonMissingPath('data.items.0.admin_note')
            ->assertJsonMissingPath('data.items.0.admin_id')
            ->assertJsonMissingPath('data.items.0.source');
    }

    public function test_invalid_admin_edits_do_not_apply_other_fields_or_create_ledger_rows(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 25000]);
        $foreign = $this->makeTicket($this->makeUser());
        foreach ([
            ['commission_target_balance_cents' => -1], ['commission_target_balance_cents' => 2147483648],
            ['commission_balance' => '-0.01'], ['commission_balance' => '21474836.475'],
            ['commission_balance' => '200.00', 'commission_target_balance_cents' => 20001],
            ['commission_target_balance_cents' => 20000, 'commission_change_type' => 'withdraw_payout'],
            ['commission_target_balance_cents' => 20000, 'commission_change_type' => 'admin_deduct', 'commission_admin_note' => ' '],
            ['commission_target_balance_cents' => 20000, 'commission_change_type' => 'admin_add'],
            ['commission_target_balance_cents' => 30000, 'commission_change_type' => 'withdraw_payout', 'commission_withdraw_method' => 'USDT'],
            ['commission_target_balance_cents' => 20000, 'commission_change_type' => 'withdraw_payout', 'commission_withdraw_method' => 'USDT', 'commission_ticket_id' => $foreign->id],
            ['commission_target_balance_cents' => 25000, 'commission_change_type' => 'admin_add'],
            ['commission_idempotency_key' => 'no-intent'],
        ] as $invalid) {
            $this->updateUser($user, $invalid + ['remarks' => 'must roll back'])->assertUnprocessable();
        }
        $this->assertNull($user->fresh()->remarks);
        $this->assertSame(25000, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 0);
    }

    public function test_legacy_negative_current_balance_can_be_preserved_while_editing_other_fields(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => -101]);
        $this->updateUser($user, ['commission_balance' => '-1.01', 'balance' => '19.99', 'remarks' => 'legacy'])->assertOk();
        $user->refresh();
        $this->assertSame('legacy', $user->remarks);
        $this->assertSame(-101, (int) $user->commission_balance);
        $this->assertSame(1999, (int) $user->balance);
        $this->assertDatabaseCount('v2_commission_ledger', 0);
    }

    public function test_admin_can_deduct_the_entire_commission_balance_to_zero(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 10000]);
        $this->updateUser($user, [
            'commission_target_balance_cents' => 0,
            'commission_balance' => '0.00',
            'commission_expected_balance_cents' => 10000,
            'commission_change_type' => 'admin_deduct',
            'commission_user_note' => 'Full deduction',
        ])->assertOk()->assertJsonPath('data', true);
        $this->assertSame(0, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 1);
        $this->assertDatabaseHas('v2_commission_ledger', [
            'user_id' => $user->id, 'type' => 'admin_deduct', 'before_balance' => 10000,
            'after_balance' => 0, 'amount' => -10000,
        ]);
    }

    public function test_first_zero_change_with_an_idempotency_key_is_rejected(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 10000]);
        $this->updateUser($user, [
            'commission_target_balance_cents' => 10000,
            'commission_idempotency_key' => 'unused-zero-change-key',
            'remarks' => 'should not be saved',
        ])->assertUnprocessable()->assertJsonPath('message', '未修改佣金余额时不可传入佣金幂等键');
        $this->assertNull($user->fresh()->remarks);
        $this->assertDatabaseCount('v2_commission_ledger', 0);
    }

    public function test_stale_expected_balance_conflicts_even_when_current_balance_equals_the_submitted_target(): void
    {
        $user = $this->makeUser(['commission_balance' => 10000]);
        $user->createToken('test session');
        Sanctum::actingAs($user);
        $this->postJson('/api/v1/user/transfer', ['transfer_amount' => 5000])->assertOk();
        $this->actingAsAdmin();
        $this->updateUser($user, [
            'commission_target_balance_cents' => 5000, 'commission_expected_balance_cents' => 10000,
            'commission_change_type' => 'admin_deduct', 'commission_user_note' => 'stale', 'banned' => 1,
        ])->assertConflict()
            ->assertJsonPath('data.conflict_code', 'commission_balance_changed')
            ->assertJsonPath('data.expected_commission_balance', 10000)
            ->assertJsonPath('data.current_commission_balance', 5000)
            ->assertJsonPath('data.current_commission_balance_yuan', 50);
        $this->assertSame(1, $user->tokens()->count());
        $this->assertFalse($user->fresh()->banned);
        $this->assertDatabaseCount('v2_commission_ledger', 1);
    }

    public function test_replay_preserves_the_original_write_and_skips_user_side_effects(): void
    {
        $admin = $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 10000]);
        $ticket = $this->makeTicket($user);
        $otherTicket = $this->makeTicket($user);
        $otherUser = $this->makeUser(['commission_balance' => 10000]);
        $user->createToken('first session');
        $afterCommits = [];
        $transactionLevel = DB::transactionLevel();
        HookManager::register('admin.user.update.after', function () use (&$afterCommits) { $afterCommits[] = DB::transactionLevel(); });
        $request = [
            'commission_target_balance_cents' => 8000, 'commission_expected_balance_cents' => 10000,
            'commission_change_type' => 'admin_deduct', 'commission_user_note' => 'Correction',
            'commission_idempotency_key' => '  same-operation  ', 'commission_ticket_id' => $ticket->id,
            'password' => 'updated-password', 'remarks' => 'financial correction', 'banned' => 1, 'transfer_enable' => 100,
        ];
        $this->updateUser($user, $request)->assertOk();
        $passwordHash = $user->fresh()->password;
        $this->assertSame(0, $user->tokens()->count());
        $user->createToken('new session marker');
        $equivalent = array_replace($request, [
            'commission_idempotency_key' => 'same-operation', 'commission_user_note' => ' Correction  ',
            'commission_target_balance_cents' => '8000', 'banned' => '1', 'transfer_enable' => '100',
        ]);
        $this->updateUser($user, array_reverse($equivalent, true))->assertOk()->assertJsonPath('data', true);
        $this->assertSame(1, $user->tokens()->count());
        $this->assertSame($passwordHash, $user->fresh()->password);
        $this->assertSame([$transactionLevel], $afterCommits);

        foreach ([
            ['commission_user_note' => 'different'], ['commission_ticket_id' => $otherTicket->id],
            ['remarks' => 'different'], ['password' => 'different-password'], ['cycle_note' => 'different'],
            ['transfer_enable' => 101],
        ] as $changed) {
            $this->updateUser($user, $changed + $request)->assertConflict()
                ->assertJsonPath('data', ['conflict_code' => 'idempotency_key_conflict']);
        }
        $this->updateUser($otherUser, $request)->assertConflict()->assertJsonPath('data.conflict_code', 'idempotency_key_conflict');
        Sanctum::actingAs($this->makeUser(['is_admin' => 1]));
        $this->updateUser($user, $request)->assertConflict()->assertJsonPath('data.conflict_code', 'idempotency_key_conflict');
        Sanctum::actingAs($admin);
        $ledger = CommissionLedger::sole();
        $this->assertSame('same-operation', $ledger->idempotency_key);
        $this->assertMatchesRegularExpression('/^[a-f0-9]{64}$/', $ledger->metadata['request_hash']);
        $this->assertSame(['request_hash'], array_keys($ledger->metadata));
        $this->assertSame([$transactionLevel], $afterCommits);
    }

    public function test_empty_idempotency_keys_are_stored_as_null_for_separate_edits(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 500]);
        foreach ([400, 300] as $target) {
            $this->updateUser($user, ['commission_target_balance_cents' => $target, 'commission_idempotency_key' => '  '])->assertOk();
        }
        $this->assertSame([null, null], CommissionLedger::orderBy('id')->pluck('idempotency_key')->all());
    }

    public function test_idempotency_key_collision_at_insert_returns_conflict_without_applying_the_edit(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 10000]);
        $otherUser = $this->makeUser();
        Event::listen('eloquent.creating: ' . CommissionLedger::class, function (CommissionLedger $entry) use ($otherUser) {
            // Make the unique index detect a row that was absent from the initial lookup.
            $competingEntry = $entry->getAttributes();
            $competingEntry['user_id'] = $otherUser->id;
            $competingEntry['created_at'] = $competingEntry['updated_at'] = time();
            DB::table('v2_commission_ledger')->insert($competingEntry);
        });

        $this->updateUser($user, [
            'commission_target_balance_cents' => 8000,
            'commission_idempotency_key' => 'colliding-key',
            'remarks' => 'should not be saved',
        ])->assertConflict()->assertJsonPath('data.conflict_code', 'idempotency_key_conflict');
        $this->assertSame(10000, (int) $user->fresh()->commission_balance);
        $this->assertNull($user->fresh()->remarks);
        $this->assertDatabaseMissing('v2_commission_ledger', ['user_id' => $user->id]);
    }

    public function test_commission_update_with_cycles_disabled_still_treats_ledger_and_other_fields_as_atomic(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 500]);
        $this->app->instance(TrafficCycleService::class, new class extends TrafficCycleService {
            public function enabled(): bool { return false; }
        });
        Event::listen('eloquent.creating: ' . CommissionLedger::class, fn () => false);
        $this->updateUser($user, ['commission_target_balance_cents' => 600, 'remarks' => 'rolled back'])->assertServerError();
        $this->assertSame(500, (int) $user->fresh()->commission_balance);
        $this->assertNull($user->fresh()->remarks);
        Event::forget('eloquent.creating: ' . CommissionLedger::class);
        $this->updateUser($user, ['commission_target_balance_cents' => 600, 'remarks' => 'committed'])->assertOk();
        $this->assertSame(600, (int) $user->fresh()->commission_balance);
        $this->assertSame('committed', $user->fresh()->remarks);
        $this->assertSame(100, CommissionLedger::sole()->amount);
    }

    public function test_invalid_cycle_parameters_roll_back_commission_and_user_changes(): void
    {
        $this->actingAsAdmin();
        $now = $this->at('2026-11-28 12:00:00');
        $plan = $this->makePlan();
        $user = $this->makeUser([
            'commission_balance' => 500, 'plan_id' => $plan->id, 'group_id' => 1, 'transfer_enable' => 100 * self::GB,
            'expired_at' => $now + 1000000,
        ]);
        $cyclesBefore = $this->cyclesOf($user);
        $this->updateUser($user, [
            'commission_target_balance_cents' => 600, 'remarks' => 'must not save',
            'cycle_mode' => 'restart', 'cycle_ends_at' => $now - 1,
        ])->assertUnprocessable();
        $this->assertSame(500, (int) $user->fresh()->commission_balance);
        $this->assertNull($user->fresh()->remarks);
        $this->assertDatabaseCount('v2_commission_ledger', 0);
        $this->assertSame(array_map(fn ($cycle) => $cycle->getAttributes(), $cyclesBefore),
            array_map(fn ($cycle) => $cycle->getAttributes(), $this->cyclesOf($user)));
    }

    public function test_users_with_a_ledger_or_a_withdraw_request_cannot_be_deleted(): void
    {
        $this->actingAsAdmin();
        $ledgerUser = $this->makeUser();
        $withdrawUser = $this->makeUser();
        $this->makeLedger($ledgerUser);
        $ticket = $this->makeTicket($withdrawUser);
        $this->makeWithdrawRequest($ticket);
        $hookCalls = [];
        HookManager::register('admin.user.destroy.before', function (array $payload) use (&$hookCalls) {
            $hookCalls[] = $payload['user']->id;
        });
        foreach ([$ledgerUser, $withdrawUser] as $user) {
            $this->postJson($this->adminApi('user/destroy'), ['id' => $user->id])->assertUnprocessable();
            $this->assertNotNull($user->fresh());
        }
        $this->assertSame([], $hookCalls);
        $this->assertNotNull($ticket->fresh());
    }

    public function test_cron_confirms_aged_orders_only_and_splits_the_two_balance_accounts(): void
    {
        $l1 = $this->makeUser(['commission_balance' => 1000, 'balance' => 500]);
        $buyer = $this->makeUser(['invite_user_id' => $l1->id]);
        $old = time() - 3 * 86400 - 1;
        $auto = $this->makeOrder($buyer, $l1, ['commission_status' => 0, 'updated_at' => $old]);
        $zero = $this->makeOrder($buyer, $l1, ['commission_status' => 0, 'commission_balance' => 0, 'updated_at' => $old]);
        $fresh = $this->makeOrder($buyer, $l1, ['commission_status' => 0]);
        $this->artisan('check:commission')->assertSuccessful();
        $this->assertSame(2, (int) $auto->fresh()->commission_status);
        $this->assertSame(0, (int) $zero->fresh()->commission_status);
        $this->assertSame(0, (int) $fresh->fresh()->commission_status);
        $this->assertSame(1095, (int) $l1->fresh()->commission_balance);
        admin_setting(['withdraw_close_enable' => 1]);
        $directToBalance = $this->makeOrder($buyer, $l1);
        $this->artisan('check:commission')->assertSuccessful();
        $this->assertSame(595, (int) $l1->fresh()->balance);
        $ledger = CommissionLedger::where('order_id', $directToBalance->id)->sole();
        $this->assertSame(['balance', 95, 500, 595], [$ledger->balance_account, $ledger->amount, $ledger->before_balance, $ledger->after_balance]);

        Sanctum::actingAs($l1);
        $this->getJson('/api/v1/user/invite/ledger')->assertOk()
            ->assertJsonPath('data.summary.commission_credit_amount', 190)
            ->assertJsonPath('data.summary.commission_credit_to_commission_amount', 95)
            ->assertJsonPath('data.summary.commission_credit_to_balance_amount', 95);
        $this->getJson('/api/v1/user/invite/ledger?balance_account=balance')->assertOk()->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.summary.current_commission_balance', 1095)
            ->assertJsonPath('data.summary.commission_credit_to_commission_amount', 0);
        $this->getJson('/api/v1/user/invite/orders?trade_no=' . $directToBalance->trade_no)->assertOk()
            ->assertJsonPath('data.items.0.credited_to', 'balance')->assertJsonPath('data.items.0.earned_commission', 95);
        $this->actingAsAdmin();
        $this->getJson($this->adminApi('affiliate/ledger') . '?balance_account=balance')->assertOk()
            ->assertJsonPath('data.summary.commission_credit_to_balance_amount', 95)
            ->assertJsonPath('data.items.0.related_user_email', $buyer->email);
    }

    public function test_cron_advances_after_zero_share_and_payout_replays_do_not_add_actual_commission_again(): void
    {
        $l3 = $this->makeUser();
        $l2 = $this->makeUser(['invite_user_id' => $l3->id]);
        $l1 = $this->makeUser(['invite_user_id' => $l2->id]);
        $buyer = $this->makeUser(['invite_user_id' => $l1->id]);
        $order = $this->makeOrder($buyer, $l1);
        admin_setting([
            'commission_distribution_enable' => 1, 'commission_distribution_l1' => 0,
            'commission_distribution_l2' => 30, 'commission_distribution_l3' => 10,
        ]);

        $this->artisan('check:commission')->assertSuccessful();
        $this->assertSame(0, (int) $l1->fresh()->commission_balance);
        $this->assertSame(29, (int) $l2->fresh()->commission_balance);
        $this->assertSame(10, (int) $l3->fresh()->commission_balance);
        $this->assertSame(39, (int) $order->fresh()->actual_commission_balance);
        $this->assertEqualsCanonicalizing([2, 3], CommissionLedger::pluck('distribution_level')->all());
        // Keep one legacy log and one ledger key to exercise both independent replay guards.
        CommissionLedger::where('user_id', $l2->id)->delete();
        CommissionLog::where('invite_user_id', $l3->id)->delete();
        $order->fresh()->update(['commission_status' => 1]);
        $this->artisan('check:commission')->assertSuccessful();
        $this->assertSame(39, (int) $order->fresh()->actual_commission_balance);
        $this->assertSame(29, (int) $l2->fresh()->commission_balance);
        $this->assertSame(10, (int) $l3->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_log', 1);
        $this->assertDatabaseCount('v2_commission_ledger', 1);
    }

    public function test_cron_blocks_self_referral_and_does_not_pay_twice_in_a_cycle(): void
    {
        $buyer = $this->makeUser();
        $parent = $this->makeUser(['invite_user_id' => $buyer->id]);
        $buyer->update(['invite_user_id' => $parent->id]);
        $self = $this->makeOrder($buyer, $buyer);
        $cycle = $this->makeOrder($buyer, $parent);
        admin_setting([
            'commission_distribution_enable' => 1, 'commission_distribution_l1' => 100,
            'commission_distribution_l2' => 100, 'commission_distribution_l3' => 100,
        ]);
        $this->artisan('check:commission')->assertSuccessful();
        $this->assertSame(0, (int) $buyer->fresh()->commission_balance);
        $this->assertSame(190, (int) $parent->fresh()->commission_balance);
        $this->assertSame(95, (int) $self->fresh()->actual_commission_balance);
        $this->assertSame(95, (int) $cycle->fresh()->actual_commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 2);
    }

    public function test_cron_rolls_back_one_failing_order_and_keeps_processing_the_batch(): void
    {
        $bad = $this->makeUser();
        $good = $this->makeUser();
        $buyer = $this->makeUser();
        $failing = $this->makeOrder($buyer, $bad);
        $normal = $this->makeOrder($buyer, $good);
        Event::listen('eloquent.creating: ' . CommissionLedger::class, fn (CommissionLedger $row) => $row->user_id === $bad->id ? false : null);
        $this->artisan('check:commission')->assertSuccessful();
        $this->assertSame(0, (int) $bad->fresh()->commission_balance);
        $this->assertSame(1, (int) $failing->fresh()->commission_status);
        $this->assertSame(2, (int) $normal->fresh()->commission_status);
        $this->assertSame(95, (int) $good->fresh()->commission_balance);
        $this->assertSame($normal->id, CommissionLedger::sole()->order_id);
        $this->assertSame($normal->trade_no, CommissionLog::sole()->trade_no);
    }

    public function test_order_update_prohibits_paid_log_resets_and_ineligible_manual_payouts(): void
    {
        $this->actingAsAdmin();
        $buyer = $this->makeUser();
        $inviter = $this->makeUser();
        $paid = $this->makeOrder($buyer, $inviter, ['commission_status' => 2]);
        CommissionLog::create(['trade_no' => $paid->trade_no, 'user_id' => $buyer->id, 'invite_user_id' => $inviter->id, 'order_amount' => 990, 'get_amount' => 95]);
        $path = $this->adminApi('order/update');
        foreach ([0, 1] as $status) {
            $this->postJson($path, ['trade_no' => $paid->trade_no, 'commission_status' => $status])->assertUnprocessable();
        }
        foreach ([['status' => 0], ['status' => 2], ['commission_balance' => 0], ['invite_user_id' => null]] as $attributes) {
            $order = $this->makeOrder($buyer, $inviter, $attributes + ['commission_status' => 0]);
            $this->postJson($path, ['trade_no' => $order->trade_no, 'commission_status' => 1])->assertUnprocessable();
        }
        $good = $this->makeOrder($buyer, $inviter, ['commission_status' => 0]);
        $this->postJson($path, ['trade_no' => $good->trade_no, 'commission_status' => 1])->assertOk();
    }

    public function test_affiliate_admin_routes_reject_every_non_admin_and_all_invalid_time_ranges(): void
    {
        $routes = ['affiliate/invites', 'affiliate/orders', 'affiliate/ledger', 'user/commission/context'];
        foreach ($routes as $route) {
            $this->getJson($this->adminApi($route))->assertForbidden();
        }
        foreach ([0, 1] as $staff) {
            Sanctum::actingAs($this->makeUser(['is_staff' => $staff]));
            foreach ($routes as $route) {
                $this->getJson($this->adminApi($route))->assertForbidden();
            }
        }
        foreach (['invitees', 'orders', 'ledger'] as $route) {
            $this->getJson('/api/v1/user/invite/' . $route . '?start_at=10&end_at=9')->assertUnprocessable();
            $this->getJson('/api/v1/user/invite/' . $route . '?end_at=9')->assertOk();
        }
        $this->actingAsAdmin();
        foreach (array_slice($routes, 0, 3) as $route) {
            $this->getJson($this->adminApi($route) . '?start_at=10&end_at=9')->assertUnprocessable();
        }
    }

    public function test_admin_ledger_handles_missing_relations_and_uses_literal_keyword_filters(): void
    {
        $admin = $this->actingAsAdmin();
        $user = $this->makeUser();
        $this->makeLedger($user, ['admin_id' => $admin->id, 'ticket_id' => 99999, 'related_user_id' => 99999, 'admin_note' => 'receipt 12%_\\Z']);
        $this->makeLedger($user, ['admin_id' => $admin->id, 'admin_note' => 'receipt 12ABC\\Z']);
        $path = $this->adminApi('affiliate/ledger');
        $this->getJson($path . '?keyword=' . rawurlencode('12%_\\') . '&admin_id=' . $admin->id . '&admin_email=unknown%40example.test')->assertOk()
            ->assertJsonPath('data.items.0.ticket_status', null)
            ->assertJsonPath('data.items.0.related_user_email', null)
            ->assertJsonPath('data.summary.total_count', 1);
        $this->getJson($path . '?admin_email=unknown%40example.test')->assertOk()->assertJsonPath('data.summary.total_count', 0);
    }

    public function test_admin_audit_drops_withdrawal_account_supplied_as_a_query_parameter(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 20000]);
        $path = $this->adminApi('user/update') . '?commission_withdraw_account=qa-private-value&unrelated=retained';
        $this->postJson($path, [
            'id' => $user->id, 'commission_target_balance_cents' => 10000,
            'commission_change_type' => 'withdraw_payout', 'commission_withdraw_method' => 'USDT',
        ])->assertOk();
        $audit = AdminAuditLog::sole();
        $this->assertStringContainsString('unrelated=retained', $audit->uri);
        $this->assertStringNotContainsString('qa-private-value', $audit->uri);
        $this->assertStringNotContainsString('qa-private-value', json_encode($audit->request_data, JSON_THROW_ON_ERROR));
        $this->assertSame('qa-private-value', CommissionLedger::sole()->withdraw_account);
    }

    private function updateUser(User $user, array $attributes)
    {
        return $this->postJson($this->adminApi('user/update'), ['id' => $user->id] + $attributes);
    }

    private function makeTicket(User $user, array $attributes = []): Ticket
    {
        return Ticket::create($attributes + ['user_id' => $user->id, 'subject' => '[Commission Withdrawal Request] test', 'level' => 2])->refresh();
    }

    private function makeWithdrawRequest(Ticket $ticket): CommissionWithdrawRequest
    {
        return CommissionWithdrawRequest::create([
            'user_id' => $ticket->user_id, 'ticket_id' => $ticket->id, 'withdraw_method' => 'USDT',
            'withdraw_account' => '13812345678', 'requested_amount' => 20000, 'balance_snapshot' => 25000,
        ]);
    }

    private function makeLedger(User $user, array $attributes = []): CommissionLedger
    {
        $amount = $attributes['amount'] ?? 100;
        return CommissionLedger::create($attributes + [
            'user_id' => $user->id, 'type' => 'admin_add', 'balance_account' => 'commission_balance',
            'amount' => $amount, 'before_balance' => 25000, 'after_balance' => 25000 + $amount, 'source' => 'admin_user_update',
        ]);
    }

    private function makeOrder(User $buyer, User $inviter, array $attributes = []): Order
    {
        return Order::create($attributes + [
            'user_id' => $buyer->id, 'invite_user_id' => $inviter->id, 'plan_id' => 0,
            'trade_no' => Helper::guid(), 'type' => Order::TYPE_NEW_PURCHASE, 'period' => Plan::PERIOD_MONTHLY,
            'status' => Order::STATUS_COMPLETED, 'total_amount' => 990, 'commission_balance' => 95, 'commission_status' => 1,
        ])->refresh();
    }
}
