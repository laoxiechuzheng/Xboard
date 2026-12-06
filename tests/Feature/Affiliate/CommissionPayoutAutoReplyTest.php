<?php

namespace Tests\Feature\Affiliate;

use App\Jobs\SendEmailJob;
use App\Models\AdminAuditLog;
use App\Models\CommissionLedger;
use App\Models\CommissionWithdrawRequest;
use App\Models\MailTemplate;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\User;
use App\Services\CommissionLedgerService;
use App\Services\CommissionPayoutTicketReplyService;
use App\Services\MailService;
use App\Services\Plugin\HookManager;
use App\Services\TicketService;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use ReflectionMethod;
use ReflectionProperty;
use RuntimeException;
use Tests\Feature\TrafficCycle\TrafficCycleTestCase;

class CommissionPayoutAutoReplyTest extends TrafficCycleTestCase
{
    private const ACCOUNT = '12025550123';
    private const MASKED_ACCOUNT = '120****0123';
    private const RESULT = 'commission_result.';
    private const REPLY = self::RESULT . 'ticket_reply.';

    public function test_context_includes_open_withdraw_ticket_beyond_ten_closed_records(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 25000]);
        $open = $this->ticket($user, ['created_at' => 100, 'reply_status' => 1]);
        $this->withdrawal($open);
        foreach (range(101, 112) as $createdAt) {
            $this->withdrawal($this->ticket($user, ['created_at' => $createdAt, 'status' => Ticket::STATUS_CLOSED]), createdAt: $createdAt);
        }

        $response = $this->context($user)->assertJsonCount(10, 'data.withdraw_tickets')
            ->assertJsonPath('data.withdraw_tickets.0.ticket_id', $open->id)
            ->assertJsonPath('data.default_reply_ticket.ticket_id', $open->id)
            ->assertJsonPath('data.default_reply_ticket.reply_status', 1);
        $this->assertCount(10, array_unique(array_column($response->json('data.withdraw_tickets'), 'ticket_id')));

        foreach (range(1, 11) as $createdAt) {
            $this->ticket($user, ['created_at' => $createdAt, 'subject' => '[提现申请] 合成历史工单']);
        }
        $expanded = $this->context($user)->assertJsonCount(12, 'data.withdraw_tickets');
        $this->assertSame(array_fill(0, 12, Ticket::STATUS_OPENING), array_column($expanded->json('data.withdraw_tickets'), 'status'));
        $this->assertDatabaseCount('v2_admin_audit_log', 0);
    }

    public function test_context_resolves_default_reply_ticket_priority_and_payout_defaults(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 15000]);
        $withdraw = $this->ticket($user, ['created_at' => 101, 'reply_status' => 1]);
        $withdrawal = $this->withdrawal($withdraw);
        $legacy = $this->ticket($user, ['created_at' => 100, 'subject' => '[Commission Withdrawal Request] Synthetic']);
        $olderRegular = $this->ticket($user, ['created_at' => 102, 'level' => 1]);
        $regular = $this->ticket($user, ['created_at' => 102, 'level' => 1]);

        $this->context($user, $olderRegular)->assertJsonPath('data.latest_open_ticket.ticket_id', $regular->id)
            ->assertJsonPath('data.default_reply_ticket.ticket_id', $olderRegular->id)
            ->assertJsonPath('data.default_reply_ticket.match_reason', 'focused_open_ticket')
            ->assertJsonPath('data.default_reply_ticket.reply_status', 0)
            ->assertJsonPath('data.default_reply_ticket.should_default_check', true)
            ->assertJsonPath('data.payout_defaults.reason', 'multiple_actionable_withdraw_tickets')
            ->assertJsonPath('data.payout_defaults.withdraw_account', self::ACCOUNT)
            ->assertJsonPath('data.payout_defaults.withdraw_account_masked', self::MASKED_ACCOUNT)
            ->assertJsonPath('data.payout_defaults.remaining_requested_cents', 20000)
            ->assertJsonPath('data.payout_defaults.suggested_payout_cents', 15000)
            ->assertJsonPath('data.payout_defaults.clipped_by_balance', true);
        $this->context($user)->assertJsonPath('data.default_reply_ticket.ticket_id', $withdraw->id)
            ->assertJsonPath('data.default_reply_ticket.reply_status', 1)
            ->assertJsonPath('data.default_reply_ticket.match_reason', 'latest_open_withdraw_ticket')
            ->assertJsonPath('data.default_reply_ticket.should_default_check', true);
        $this->context($user, $legacy)->assertJsonPath('data.default_reply_ticket.source', 'legacy_ticket_heuristic')
            ->assertJsonPath('data.payout_defaults.reason', 'focused_actionable_withdraw_ticket')
            ->assertJsonPath('data.payout_defaults.should_auto_expand', true)
            ->assertJsonPath('data.payout_defaults.suggested_payout_cents', null)
            ->assertJsonPath('data.payout_defaults.remaining_requested_cents', null)
            ->assertJsonPath('data.payout_defaults.withdraw_account', null);

        $withdrawal->update(['requested_amount' => null]);
        $this->context($user, $withdraw)->assertJsonPath('data.payout_defaults.should_auto_expand', true)
            ->assertJsonPath('data.payout_defaults.suggested_payout_cents', null)
            ->assertJsonPath('data.payout_defaults.remaining_requested_cents', null);
        $withdrawal->update(['requested_amount' => 20000]);
        $legacy->update(['status' => Ticket::STATUS_CLOSED]);
        $this->context($user)->assertJsonPath('data.payout_defaults.reason', 'single_actionable_withdraw_ticket');

        $user->update(['commission_balance' => 0]);
        $this->context($user)->assertJsonPath('data.payout_defaults.reason', 'insufficient_commission_balance')
            ->assertJsonPath('data.payout_defaults.should_auto_expand', false);
        $this->ledger($user, ['ticket_id' => $withdraw->id, 'amount' => -20000]);
        $this->context($user)->assertJsonPath('data.payout_defaults', [
            'should_auto_expand' => false, 'ticket_id' => $withdraw->id, 'withdraw_method' => '支付宝',
            'withdraw_account' => self::ACCOUNT, 'withdraw_account_masked' => self::MASKED_ACCOUNT,
            'suggested_payout_cents' => null, 'remaining_requested_cents' => 0,
            'clipped_by_balance' => false, 'reason' => 'requested_amount_already_settled',
        ]);

        $withdraw->update(['status' => Ticket::STATUS_CLOSED]);
        $this->context($user)->assertJsonPath('data.default_reply_ticket.ticket_id', $regular->id)
            ->assertJsonPath('data.default_reply_ticket.is_withdraw_ticket', false)
            ->assertJsonPath('data.default_reply_ticket.match_reason', 'latest_open_ticket')
            ->assertJsonPath('data.default_reply_ticket.should_default_check', false)
            ->assertJsonPath('data.payout_defaults.reason', 'no_actionable_withdraw_ticket');
        Ticket::where('user_id', $user->id)->update(['status' => Ticket::STATUS_CLOSED]);
        $this->context($user)->assertJsonPath('data.latest_open_ticket', null)->assertJsonPath('data.default_reply_ticket', null);
    }

    public function test_commission_only_update_preserves_invite_user_id_and_orphan_inviter(): void
    {
        $this->actingAsAdmin();
        $inviter = $this->makeUser();
        $user = $this->makeUser(['commission_balance' => 25000, 'invite_user_id' => $inviter->id]);
        $this->payout($user, 20000)->assertOk();
        $this->assertSame($inviter->id, $user->fresh()->invite_user_id);

        DB::table('v2_user')->where('id', $inviter->id)->delete();
        $this->payout($user, 15000, ['password' => null])->assertOk();
        $this->assertSame($inviter->id, $user->fresh()->invite_user_id);

        $this->payout($user, 10000, ['invite_user_email' => null])->assertOk();
        $this->assertNull($user->fresh()->invite_user_id);

        $replacement = $this->makeUser();
        $this->updateUser($user, ['invite_user_email' => $replacement->email])->assertOk();
        $this->assertSame($replacement->id, $user->fresh()->invite_user_id);
        $this->updateUser($user, ['remarks' => '合成测试备注'])->assertOk()
            ->assertExactJson(['status' => 'success', 'message' => '操作成功', 'data' => true, 'error' => null]);
        $this->assertNull($user->fresh()->invite_user_id);
    }

    public function test_default_user_note_auto_fills_only_for_blank_withdraw_payout(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 60000]);
        $this->payout($user, 40000, ['commission_user_note' => '   ', 'commission_withdraw_account' => self::ACCOUNT])->assertOk()
            ->assertJsonPath(self::RESULT . 'user_note', '已打款 200.00 元（支付宝 · 账号 ' . self::MASKED_ACCOUNT . '）')
            ->assertJsonPath(self::RESULT . 'withdraw_account_masked', self::MASKED_ACCOUNT)
            ->assertJsonPath(self::RESULT . 'user_note_auto_generated', true)
            ->assertJsonMissingPath(self::RESULT . 'withdraw_account');
        $audit = AdminAuditLog::sole();
        $this->assertArrayNotHasKey('commission_withdraw_account', json_decode($audit->request_data, true, flags: JSON_THROW_ON_ERROR));
        $this->assertStringNotContainsString(self::ACCOUNT, $audit->request_data);
        $this->payout($user, 39000)->assertOk()->assertJsonPath(self::RESULT . 'user_note', '已打款 10.00 元（支付宝）');
        $this->payout($user, 38000, [
            'commission_withdraw_method' => "数字\r\n钱包\x01", 'commission_withdraw_account' => "qa\x01\r\nrouter@example.test",
        ])->assertOk()->assertJsonPath(self::RESULT . 'user_note', '已打款 10.00 元（数字 钱包 · 账号 qa***r@example.test）');

        $longAccount = 'a1longending@' . str_repeat('😀', 235) . '.test';
        $note = $this->payout($user, 37000, ['commission_withdraw_method' => str_repeat('元', 64), 'commission_withdraw_account' => $longAccount])
            ->assertOk()->json(self::RESULT . 'user_note');
        $this->assertSame(255, mb_strlen($note, 'UTF-8'));
        $this->assertStringEndsWith('…）', $note);
        $this->assertStringNotContainsString('a1longending', $note);

        // The HTTP contract requires a method and limits it to 64 characters. Exercise defensive formatter paths directly.
        $service = app(CommissionLedgerService::class);
        $formatter = new ReflectionMethod($service, 'defaultPayoutUserNote');
        $this->assertSame('已打款 10.00 元（账号 ' . self::MASKED_ACCOUNT . '）', $formatter->invoke($service, 1000, null, self::ACCOUNT));
        $this->assertSame('已打款 10.00 元', $formatter->invoke($service, 1000, null, null));
        $oversizedMethod = $formatter->invoke($service, 1000, str_repeat('😀', 300), self::ACCOUNT);
        $this->assertSame(255, mb_strlen($oversizedMethod, 'UTF-8'));
        $this->assertStringEndsWith('😀…', $oversizedMethod);

        $custom = "凭证备注\n下一行";
        $this->payout($user, 36000, ['commission_user_note' => $custom])->assertOk()
            ->assertJsonPath(self::RESULT . 'user_note', $custom)->assertJsonPath(self::RESULT . 'user_note_auto_generated', false);
        foreach ([
            ['commission_target_balance_cents' => 35000, 'commission_change_type' => 'admin_deduct', 'commission_admin_note' => '内部备注'],
            ['commission_target_balance_cents' => 36000, 'commission_change_type' => 'admin_add'],
            ['commission_balance' => '350.00'],
        ] as $update) {
            $this->updateUser($user, $update)->assertOk()->assertJsonPath(self::RESULT . 'user_note', null)
                ->assertJsonPath(self::RESULT . 'user_note_auto_generated', false);
        }

        Sanctum::actingAs($user);
        $ledger = $this->getJson('/api/v1/user/invite/ledger?category=credits&type=withdraw_payout')->assertOk();
        $this->assertStringNotContainsString(self::ACCOUNT, $ledger->getContent());
        $this->assertDatabaseCount('v2_ticket_message', 0);
    }

    public function test_auto_reply_posts_admin_message_on_linked_open_withdraw_ticket(): void
    {
        $admin = $this->actingAsAdmin();
        $this->at('2026-12-06 20:01:02');
        $user = $this->makeUser(['email' => 'payout-client@example.test', 'commission_balance' => 21438]);
        $ticket = $this->ticket($user);
        $this->withdrawal($ticket);
        $this->ticket($user, ['created_at' => $ticket->created_at + 1, 'subject' => '[提现申请] 较新的合成工单']);
        Bus::fake([SendEmailJob::class]);
        $hookState = null;
        $transactionLevel = DB::transactionLevel();
        HookManager::register('ticket.reply.admin.after', function (array $payload) use (&$hookState) {
            [$ticket, $message] = $payload;
            $hookState = [DB::transactionLevel(), $ticket->id, TicketMessage::whereKey($message->id)->exists()];
        });

        $response = $this->payout($user, 1438, [
            'commission_ticket_id' => $ticket->id, 'commission_auto_reply_ticket' => true,
            'commission_withdraw_account' => self::ACCOUNT, 'commission_admin_note' => '后台专用详情',
        ])->assertOk()->assertJsonPath('data', true)->assertJsonPath(self::REPLY . 'status', 'replied')
            ->assertJsonPath(self::REPLY . 'ticket_id', $ticket->id)->assertJsonPath(self::REPLY . 'notify_warnings', [])
            ->assertJsonMissingPath(self::RESULT . 'withdraw_account')->assertJsonMissingPath(self::RESULT . 'admin_note');
        $message = $ticket->messages()->sole();
        $ledger = CommissionLedger::sole();
        $response->assertJsonPath(self::REPLY . 'message_id', $message->id)->assertJsonPath(self::RESULT . 'ledger_id', $ledger->id);
        $this->assertSame($admin->id, $message->user_id);
        $this->assertTrue($message->is_from_admin);
        $this->assertSame(Ticket::REPLY_STATUS_REPLIED, (int) $ticket->fresh()->reply_status);
        $this->assertSame(Ticket::STATUS_OPENING, (int) $ticket->fresh()->status);
        $this->assertSame($admin->id, $ticket->fresh()->last_reply_user_id);
        $this->assertSame([$transactionLevel, $ticket->id, true], $hookState);
        $this->assertSame(implode("\n", [
            '您好，您的佣金提现已完成打款，本次打款与佣金变动明细如下：', '',
            '用户账号：payout-client@example.test', '提现方式：支付宝', '收款账号：' . self::MASKED_ACCOUNT,
            '本次打款：¥200.00', '扣除前佣金：¥214.38', '扣除后佣金：¥14.38', '流水编号：#' . $ledger->id,
            '处理时间：2026-12-06 20:01', '',
            '当前剩余佣金 ¥14.38 已保留在您的账户中，可继续累计使用。如确认收款无误，可随时关闭本工单；若尚未到账或对明细有疑问，请直接回复联系我们，感谢您的支持。',
        ]), $message->message);
        Bus::assertDispatchedTimes(SendEmailJob::class, 1);
    }

    public function test_auto_reply_supports_partial_batch_and_prevents_false_positive_or_race(): void
    {
        $this->actingAsAdmin();
        Bus::fake([SendEmailJob::class]);
        $user = $this->makeUser(['commission_balance' => 60000]);
        $ticket = $this->ticket($user);
        $this->withdrawal($ticket, 50000);
        $linked = ['commission_ticket_id' => $ticket->id, 'commission_auto_reply_ticket' => true];
        $this->payout($user, 40000, $linked)->assertOk()->assertJsonPath(self::REPLY . 'status', 'replied');
        $this->assertStringContainsString('本工单累计已打 ¥200.00 / 申请 ¥500.00', $ticket->messages()->sole()->message);

        HookManager::register('admin.user.update.after', function () use ($user, $ticket) {
            // Model a newer committed ledger visible to transaction B while the current reply is pending.
            $this->ledger($user, ['ticket_id' => $ticket->id, 'amount' => -15000, 'before_balance' => 25000, 'after_balance' => 10000]);
        });
        $response = $this->payout($user, 25000, $linked + ['commission_user_note' => '本笔说明'])->assertOk()
            ->assertJsonPath(self::REPLY . 'status', 'replied');
        $secondMessage = TicketMessage::findOrFail($response->json(self::REPLY . 'message_id'))->message;
        $this->assertStringContainsString('已完成部分打款，本次打款与佣金变动明细如下：', $secondMessage);
        $this->assertStringContainsString('打款说明：本笔说明', $secondMessage);
        $this->assertStringContainsString('本工单累计已打 ¥350.00 / 申请 ¥500.00', $secondMessage);
        $this->assertGreaterThan($response->json(self::RESULT . 'ledger_id'), CommissionLedger::max('id'));
        HookManager::reset();

        $unlinked = $this->payout($user, 20000, ['commission_auto_reply_ticket' => true, 'commission_reply_ticket_id' => $ticket->id])
            ->assertOk()->assertJsonPath(self::RESULT . 'ticket_id', null)->assertJsonPath(self::REPLY . 'ticket_id', $ticket->id);
        $unlinkedMessage = TicketMessage::findOrFail($unlinked->json(self::REPLY . 'message_id'))->message;
        $this->assertStringNotContainsString('分批打款', $unlinkedMessage);
        $this->assertStringContainsString('当前剩余佣金 ¥200.00 已保留', $unlinkedMessage);
        $this->assertCount(3, $ticket->messages()->get());
        Bus::assertDispatchedTimes(SendEmailJob::class, 1);
    }

    public function test_auto_reply_falls_back_to_open_withdraw_then_open_regular_ticket(): void
    {
        $this->actingAsAdmin();
        Bus::fake([SendEmailJob::class]);
        $user = $this->makeUser(['commission_balance' => 30000]);
        $closed = $this->ticket($user, ['status' => Ticket::STATUS_CLOSED]);
        $withdraw = $this->ticket($user, ['subject' => '[提现申请] 历史合成工单', 'reply_status' => Ticket::REPLY_STATUS_REPLIED]);
        $regular = $this->ticket($user, ['level' => 1]);
        $options = ['commission_ticket_id' => $closed->id, 'commission_auto_reply_ticket' => true];

        $first = $this->payout($user, 25000, $options)->assertOk()->assertJsonPath(self::REPLY . 'ticket_id', $withdraw->id);
        $message = TicketMessage::findOrFail($first->json(self::REPLY . 'message_id'))->message;
        $this->assertStringNotContainsString('分批打款', $message);
        $withdraw->update(['status' => Ticket::STATUS_CLOSED]);
        $this->payout($user, 0, $options)->assertOk()->assertJsonPath(self::REPLY . 'ticket_id', $regular->id);
        $message = $regular->messages()->sole()->message;
        $this->assertStringNotContainsString('收款账号：', $message);
        $this->assertStringEndsWith("\n\n如确认收款无误，可随时关闭本工单；若尚未到账或对明细有疑问，请直接回复联系我们，感谢您的支持。", $message);
        $regular->update(['status' => Ticket::STATUS_CLOSED]);

        $user->update(['commission_balance' => 5000]);
        $this->payout($user, 0, $options)->assertOk()->assertJsonPath(self::REPLY . 'status', 'skipped')
            ->assertJsonPath(self::REPLY . 'reason', 'no_open_ticket')->assertJsonPath(self::REPLY . 'ticket_id', null);
        $this->assertSame(0, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_ticket_message', 2);
    }

    public function test_explicit_reply_ticket_id_guards_ownership_and_closed_race(): void
    {
        $this->actingAsAdmin();
        Bus::fake([SendEmailJob::class]);
        $user = $this->makeUser(['commission_balance' => 30000]);
        $explicit = $this->ticket($user);
        $fallback = $this->ticket($user, ['subject' => '[提现申请] 合成备选工单']);
        $foreign = $this->ticket($this->makeUser());
        $this->payout($user, 20000, ['commission_auto_reply_ticket' => true, 'commission_reply_ticket_id' => $foreign->id])
            ->assertUnprocessable()->assertJsonPath('message', '自动回复目标工单不存在或不属于当前用户');
        $this->assertSame(30000, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 0);

        HookManager::register('admin.user.update.after', fn () => $explicit->update(['status' => Ticket::STATUS_CLOSED]));
        $options = ['commission_auto_reply_ticket' => true, 'commission_reply_ticket_id' => $explicit->id];
        $this->payout($user, 20000, $options)->assertOk()->assertJsonPath(self::REPLY . 'status', 'skipped')
            ->assertJsonPath(self::REPLY . 'reason', 'ticket_closed')->assertJsonPath(self::REPLY . 'ticket_id', $explicit->id);
        HookManager::reset();
        $this->payout($user, 15000, $options)->assertOk()->assertJsonPath(self::REPLY . 'reason', 'ticket_closed');

        HookManager::register('admin.user.update.after', fn () => $explicit->delete());
        $this->payout($user, 10000, $options)->assertOk()->assertJsonPath(self::REPLY . 'reason', 'ticket_not_found');
        $this->assertSame(10000, (int) $user->fresh()->commission_balance);
        $this->assertSame(Ticket::REPLY_STATUS_WAITING, (int) $fallback->fresh()->reply_status);
        $this->assertDatabaseCount('v2_commission_ledger', 3);
        $this->assertDatabaseCount('v2_ticket_message', 0);
        Bus::assertNotDispatched(SendEmailJob::class);
    }

    public function test_auto_reply_validation_rejects_zero_change_non_payout_and_invalid_combinations(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 30000]);
        $ticket = $this->ticket($user);
        foreach ([
            [['commission_auto_reply_ticket' => true], '仅提现打款扣除支持自动回复工单'],
            [['commission_auto_reply_ticket' => false, 'commission_reply_ticket_id' => $ticket->id], '未开启自动回复工单时不可指定回复工单ID'],
            [['commission_auto_reply_ticket' => true, 'commission_change_type' => 'admin_deduct', 'commission_target_balance_cents' => 10000], '仅提现打款扣除支持自动回复工单'],
            [['commission_auto_reply_ticket' => true, 'commission_change_type' => 'admin_add', 'commission_target_balance_cents' => 40000], '仅提现打款扣除支持自动回复工单'],
        ] as [$options, $message]) {
            $this->updateUser($user, $options)->assertUnprocessable()->assertJsonPath('message', $message);
        }
        $this->payout($user, 10000, ['commission_auto_reply_ticket' => false, 'commission_reply_ticket_id' => $ticket->id])
            ->assertUnprocessable()->assertJsonPath('message', '未开启自动回复工单时不可指定回复工单ID');
        foreach ([
            ['commission_auto_reply_ticket', 'invalid', '自动回复工单开关格式不正确'],
            ['commission_reply_ticket_id', 0, '自动回复工单ID格式不正确'],
            ['commission_reply_ticket_id', 1.2, '自动回复工单ID格式不正确'],
        ] as [$field, $value, $message]) {
            $this->updateUser($user, [$field => $value])->assertUnprocessable()->assertJsonPath('errors.' . $field . '.0', $message);
        }
        $this->assertSame(30000, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 0);
        $this->assertDatabaseCount('v2_ticket_message', 0);
    }

    public function test_auto_reply_idempotent_replay_and_rolling_upgrade_hash_compatibility(): void
    {
        $admin = $this->actingAsAdmin();
        Bus::fake([SendEmailJob::class]);
        $user = $this->makeUser(['commission_balance' => 30000]);
        $ticket = $this->ticket($user);
        $otherTicket = $this->ticket($user);
        $afterCalls = 0;
        HookManager::register('admin.user.update.after', function () use (&$afterCalls) {
            $afterCalls++;
        });
        $options = ['commission_auto_reply_ticket' => true, 'commission_reply_ticket_id' => $ticket->id, 'commission_idempotency_key' => 'payout-with-reply'];
        $first = $this->payout($user, 25000, $options)->assertOk()->assertJsonPath(self::RESULT . 'idempotent_replay', false)
            ->assertJsonPath(self::RESULT . 'user_note_auto_generated', true);
        $this->payout($user, 25000, $options)->assertOk()->assertJsonPath(self::RESULT . 'idempotent_replay', true)
            ->assertJsonPath(self::RESULT . 'user_note_auto_generated', true)
            ->assertJsonPath(self::RESULT . 'user_note', $first->json(self::RESULT . 'user_note'))
            ->assertJsonPath(self::REPLY . 'reason', 'idempotent_replay')->assertJsonPath(self::REPLY . 'requested', true)
            ->assertJsonPath(self::REPLY . 'message_id', null);
        $this->assertSame(['request_hash'], array_keys(CommissionLedger::sole()->metadata));
        foreach ([['commission_auto_reply_ticket' => false], ['commission_reply_ticket_id' => $otherTicket->id]] as $changed) {
            $this->payout($user, 25000, $changed + $options)->assertConflict()->assertJsonPath('data.conflict_code', 'idempotency_key_conflict');
        }

        $withoutReply = ['commission_idempotency_key' => 'payout-without-reply'];
        $this->payout($user, 20000, $withoutReply)->assertOk()->assertJsonPath(self::REPLY . 'requested', false);
        $this->payout($user, 20000, $withoutReply + ['commission_auto_reply_ticket' => false, 'commission_reply_ticket_id' => null])
            ->assertOk()->assertJsonPath(self::RESULT . 'idempotent_replay', true)->assertJsonPath(self::REPLY . 'reason', 'not_requested');
        $this->payout($user, 20000, $withoutReply + ['commission_auto_reply_ticket' => true])
            ->assertConflict()->assertJsonPath('data.conflict_code', 'idempotency_key_conflict');

        $legacyHash = hash('sha256', json_encode([
            'admin_id' => $admin->id, 'admin_note' => null, 'change_type' => 'withdraw_payout',
            'cycle' => ['cycle_ends_at' => null, 'cycle_mode' => null, 'cycle_note' => null, 'cycle_note_set' => false, 'cycle_quota_scope' => null],
            'expected_balance_cents' => null, 'params' => ['id' => $user->id, 'invite_user_id' => null],
            'target_balance_cents' => 20000, 'ticket_id' => null, 'user_id' => $user->id, 'user_note' => null,
            'withdraw_account' => null, 'withdraw_method' => '支付宝',
        ], JSON_THROW_ON_ERROR));
        $legacy = $this->ledger($user, [
            'admin_id' => $admin->id, 'idempotency_key' => 'written-by-old-version', 'metadata' => ['request_hash' => $legacyHash],
            'before_balance' => 30000, 'after_balance' => 20000, 'withdraw_method' => '支付宝',
        ]);
        $this->payout($user, 20000, ['commission_idempotency_key' => 'written-by-old-version'])->assertOk()
            ->assertJsonPath(self::RESULT . 'idempotent_replay', true)->assertJsonPath(self::RESULT . 'ledger_id', $legacy->id)
            ->assertJsonPath(self::RESULT . 'user_note_auto_generated', false)->assertJsonPath(self::REPLY . 'reason', 'not_requested');
        $this->assertSame(2, $afterCalls);
        $this->assertSame(20000, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 3);
        $this->assertDatabaseCount('v2_ticket_message', 1);
        Bus::assertDispatchedTimes(SendEmailJob::class, 1);
    }

    public function test_auto_reply_isolates_hook_failure_and_still_dispatches_email(): void
    {
        $this->actingAsAdmin();
        Bus::fake([SendEmailJob::class]);
        $user = $this->makeUser(['commission_balance' => 25000]);
        $ticket = $this->ticket($user);
        HookManager::register('ticket.reply.admin.after', fn () => throw new RuntimeException('synthetic hook failure'));
        $this->payout($user, 20000, ['commission_auto_reply_ticket' => true])->assertOk()
            ->assertJsonPath(self::REPLY . 'status', 'replied')->assertJsonPath(self::REPLY . 'notify_warnings', ['hook_failed']);
        $this->assertSame(20000, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 1);
        $this->assertSame(Ticket::REPLY_STATUS_REPLIED, (int) $ticket->fresh()->reply_status);
        $this->assertDatabaseCount('v2_ticket_message', 1);
        Bus::assertDispatchedTimes(SendEmailJob::class, 1);
    }

    public function test_auto_reply_isolates_email_failure_without_rolling_back_payout(): void
    {
        $this->actingAsAdmin();
        $user = $this->makeUser(['commission_balance' => 25000]);
        $ticket = $this->ticket($user);
        $this->mock(TicketService::class)->shouldReceive('dispatchAdminReplyEmailNotify')->once()
            ->andThrow(new RuntimeException('synthetic email failure'));
        $this->payout($user, 20000, ['commission_auto_reply_ticket' => true])->assertOk()
            ->assertJsonPath(self::REPLY . 'status', 'replied')->assertJsonPath(self::REPLY . 'notify_warnings', ['email_failed']);
        $this->assertSame(20000, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 1);
        $this->assertSame(Ticket::REPLY_STATUS_REPLIED, (int) $ticket->fresh()->reply_status);
        $this->assertDatabaseCount('v2_ticket_message', 1);
    }

    public static function replyWriteVetoes(): array
    {
        return ['message creation' => [TicketMessage::class, 'creating'], 'ticket save' => [Ticket::class, 'saving']];
    }

    #[DataProvider('replyWriteVetoes')]
    public function test_auto_reply_isolates_db_failures_without_rolling_back_payout(string $model, string $event): void
    {
        $this->actingAsAdmin();
        Bus::fake([SendEmailJob::class]);
        $user = $this->makeUser(['commission_balance' => 25000]);
        $ticket = $this->ticket($user, ['last_reply_user_id' => $user->id]);
        $model::$event(fn () => false);
        Log::spy();
        $this->payout($user, 20000, ['commission_auto_reply_ticket' => true, 'commission_withdraw_account' => self::ACCOUNT])->assertOk()
            ->assertJsonPath(self::REPLY . 'status', 'failed')->assertJsonPath(self::REPLY . 'reason', 'reply_write_failed')
            ->assertJsonPath(self::REPLY . 'message_id', null);
        $this->assertSame(20000, (int) $user->fresh()->commission_balance);
        $this->assertDatabaseCount('v2_commission_ledger', 1);
        $this->assertDatabaseCount('v2_ticket_message', 0);
        $this->assertSame(Ticket::REPLY_STATUS_WAITING, (int) $ticket->fresh()->reply_status);
        $this->assertSame($user->id, $ticket->fresh()->last_reply_user_id);
        Log::shouldHaveReceived('error')->once()->with('Commission payout auto ticket reply failed', [
            'user_id' => $user->id, 'ledger_id' => CommissionLedger::sole()->id, 'ticket_id' => $ticket->id,
            'exception' => RuntimeException::class, 'code' => 0,
        ]);
        Bus::assertNotDispatched(SendEmailJob::class);
    }

    public function test_auto_reply_skips_self_operation_safely(): void
    {
        $admin = $this->actingAsAdmin();
        Bus::fake([SendEmailJob::class]);
        $admin->update(['commission_balance' => 25000]);
        $ticket = $this->ticket($admin);
        $this->payout($admin, 20000, ['commission_auto_reply_ticket' => true])->assertOk()
            ->assertJsonPath(self::REPLY . 'status', 'skipped')->assertJsonPath(self::REPLY . 'reason', 'self_operation_skipped');
        $this->assertSame(20000, (int) $admin->fresh()->commission_balance);
        $this->assertSame(Ticket::REPLY_STATUS_WAITING, (int) $ticket->fresh()->reply_status);
        $this->assertDatabaseCount('v2_ticket_message', 0);
        Bus::assertNotDispatched(SendEmailJob::class);
    }

    public function test_auto_reply_skips_missing_administrator(): void
    {
        $user = $this->makeUser();
        $ticket = $this->ticket($user);
        $ledger = $this->ledger($user, ['ticket_id' => $ticket->id]);
        $result = app(CommissionPayoutTicketReplyService::class)->reply($user, $ledger, null, null, false);
        $this->assertSame('missing_admin_id', $result['reason']);
        $this->assertDatabaseCount('v2_ticket_message', 0);
    }

    public function test_auto_reply_email_uses_text_mode_and_sanitizes_malicious_subject_and_fields(): void
    {
        $this->actingAsAdmin();
        Bus::fake([SendEmailJob::class]);
        config([
            'mail.driver' => 'array', 'mail.default' => 'array', 'mail.mailers.array' => ['transport' => 'array'],
            'mail.from.address' => 'payout-test@example.test',
        ]);
        $user = $this->makeUser(['commission_balance' => 25000]);
        $ticket = $this->ticket($user, ['subject' => 'A&B <script>alert(1)</script>']);
        $this->payout($user, 20000, [
            'commission_auto_reply_ticket' => true, 'commission_reply_ticket_id' => $ticket->id,
            'commission_withdraw_method' => "A&B\r\n<img onerror=1>\x01", 'commission_withdraw_account' => self::ACCOUNT,
            'commission_user_note' => "A&B <img onerror=1>\r\n \r\n\r\n第二行\x01",
        ])->assertOk()->assertJsonPath(self::REPLY . 'status', 'replied');
        $body = $ticket->messages()->sole()->message;
        $this->assertStringContainsString('提现方式：A&B ＜img onerror=1＞', $body);
        $this->assertStringContainsString("打款说明：A&B ＜img onerror=1＞\n\n第二行", $body);
        $this->assertStringNotContainsString('<', $body);
        $this->assertStringNotContainsString("\x01", $body);
        $this->assertStringNotContainsString(self::ACCOUNT, $body);

        $job = Bus::dispatched(SendEmailJob::class)->sole();
        $params = (new ReflectionProperty($job, 'params'))->getValue($job);
        $this->assertSame('text', $params['template_value']['content_mode']);
        $this->assertStringContainsString("<script>alert(1)</script>\r\n回复内容：", $params['template_value']['content']);
        foreach ([false, true] as $dbTemplate) {
            if ($dbTemplate) {
                MailTemplate::create(['name' => 'notify', 'subject' => '测试通知', 'content' => '<section>{{content}}</section>']);
                Cache::forget('mail_template:notify');
            }
            $this->assertNull(MailService::sendEmail($params)['error']);
            $html = Mail::mailer('array')->getSymfonyTransport()->messages()->last()->getOriginalMessage()->getHtmlBody();
            $this->assertStringContainsString('A&amp;B &lt;script&gt;alert(1)&lt;/script&gt;', $html);
            $this->assertStringContainsString("打款说明：A&amp;B ＜img onerror=1＞<br />\n<br />\n第二行", $html);
            $this->assertStringNotContainsString('&amp;amp;', $html);
            $this->assertStringNotContainsString('<script>', $html);
            $this->assertStringNotContainsString('<img onerror', $html);
        }
    }

    public function test_email_notification_does_not_throttle_a_user_without_email(): void
    {
        $user = $this->makeUser(['email' => '']);
        $ticket = $this->ticket($user);
        $message = new TicketMessage(['message' => '合成回单正文']);
        Bus::fake([SendEmailJob::class]);
        $cacheKey = 'ticket_sendEmailNotify_' . $user->id;
        $service = app(TicketService::class);

        $service->dispatchAdminReplyEmailNotify($ticket, $message);
        $this->assertFalse(Cache::has($cacheKey));
        DB::table('v2_user')->where('id', $user->id)->delete();
        $service->dispatchAdminReplyEmailNotify($ticket, $message);
        $this->assertFalse(Cache::has($cacheKey));
        Bus::assertNotDispatched(SendEmailJob::class);
    }

    private function context(User $user, ?Ticket $ticket = null): TestResponse
    {
        $query = http_build_query(['user_id' => $user->id, 'ticket_id' => $ticket?->id]);

        return $this->getJson($this->adminApi('user/commission/context') . '?' . $query)->assertOk();
    }

    private function payout(User $user, int $target, array $options = []): TestResponse
    {
        return $this->updateUser($user, $options + [
            'commission_target_balance_cents' => $target, 'commission_change_type' => 'withdraw_payout',
            'commission_withdraw_method' => '支付宝',
        ]);
    }

    private function updateUser(User $user, array $update): TestResponse
    {
        return $this->postJson($this->adminApi('user/update'), ['id' => $user->id] + $update);
    }

    private function ticket(User $user, array $attributes = []): Ticket
    {
        return Ticket::create($attributes + ['user_id' => $user->id, 'subject' => '合成工单', 'level' => 2])->refresh();
    }

    private function withdrawal(Ticket $ticket, ?int $amount = 20000, ?int $createdAt = null): CommissionWithdrawRequest
    {
        return CommissionWithdrawRequest::create([
            'user_id' => $ticket->user_id, 'ticket_id' => $ticket->id, 'withdraw_method' => '支付宝',
            'withdraw_account' => self::ACCOUNT, 'requested_amount' => $amount, 'balance_snapshot' => 25000,
            'created_at' => $createdAt ?? $ticket->created_at,
        ]);
    }

    private function ledger(User $user, array $attributes): CommissionLedger
    {
        return CommissionLedger::create($attributes + [
            'user_id' => $user->id, 'type' => 'withdraw_payout', 'balance_account' => 'commission_balance',
            'amount' => -10000, 'before_balance' => 25000, 'after_balance' => 15000, 'source' => 'admin_user_update',
        ]);
    }
}
