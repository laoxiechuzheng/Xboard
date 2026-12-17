<?php

namespace Tests\Feature\Admin;

use App\Jobs\SendEmailJob;
use App\Models\AdminAuditLog;
use App\Models\CommissionWithdrawRequest;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\User;
use App\Services\Plugin\HookManager;
use App\Services\TicketService;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class TicketManageActionsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $owner;
    private string $api;
    private int $old;

    protected function setUp(): void
    {
        parent::setUp();
        $this->api = '/api/v2/' . hash('crc32b', config('app.key'));
        $this->old = time() - 48 * 3600;
        $this->admin = $this->makeUser(['is_admin' => true]);
        $this->owner = $this->makeUser(['commission_balance' => 25000]);
    }

    private function makeUser(array $attributes): User
    {
        $user = new User($attributes + [
            'email' => Str::random(10) . '@example.test',
            'password' => Hash::make(Str::random(24)),
            'uuid' => (string) Str::uuid(),
            'token' => Str::random(32),
        ]);
        $user->saveQuietly();

        return $user->refresh();
    }

    private function ticket(array $authors, int $status = Ticket::STATUS_OPENING): Ticket
    {
        $last = end($authors);
        $ticket = Ticket::create([
            'user_id' => $this->owner->id, 'subject' => 'Fixture', 'level' => 2,
            'status' => $status, 'reply_status' => $last === $this->owner ? 0 : 1,
            'last_reply_user_id' => $last->id, 'created_at' => $this->old, 'updated_at' => $this->old,
        ]);
        foreach ($authors as $i => $author) {
            $ticket->messages()->create([
                'user_id' => $author->id, 'message' => "Original $i",
                'created_at' => $this->old, 'updated_at' => $this->old,
            ]);
        }

        return $ticket->refresh()->load(['messages' => fn ($query) => $query->orderBy('id')]);
    }

    private function actions(Ticket $ticket): array
    {
        $ids = ['ticket_id' => $ticket->id, 'message_id' => $ticket->messages->first()->id];

        return [
            'reopen' => ['id' => $ticket->id],
            'update-message' => $ids + ['message' => '更新'],
            'delete-message' => $ids,
        ];
    }

    private function action(string $path, array $data): TestResponse
    {
        return $this->postJson("$this->api/ticket/$path", $data);
    }

    private function deleteMessage(TicketMessage $message): TestResponse
    {
        return $this->action('delete-message', ['ticket_id' => $message->ticket_id, 'message_id' => $message->id]);
    }

    private function assertDetail(TestResponse $response, Ticket $ticket): void
    {
        $row = $ticket->fresh();
        $response->assertOk()->assertJsonPath('status', 'success')->assertJsonPath('message', '操作成功')
            ->assertJsonPath('error', null)->assertJsonPath('data.id', $ticket->id)
            ->assertJsonStructure(['data' => ['user', 'last_reply_user', 'last_reply_user_id', 'messages', 'status', 'reply_status']])
            ->assertJsonPath('data.user.id', $row->user_id)
            ->assertJsonPath('data.last_reply_user.id', $row->last_reply_user_id);
        foreach (['user_id', 'subject', 'level', 'status', 'reply_status', 'last_reply_user_id', 'created_at', 'updated_at'] as $key) {
            $response->assertJsonPath("data.$key", $row->$key);
        }
        $messages = $row->messages()->orderBy('id')->get();
        $response->assertJsonCount($messages->count(), 'data.messages');
        foreach ($messages as $i => $message) {
            foreach (['id', 'ticket_id', 'user_id', 'message', 'created_at', 'updated_at'] as $key) {
                $response->assertJsonPath("data.messages.$i.$key", $message->$key);
            }
        }
        $this->getJson("$this->api/ticket/fetch?id=$ticket->id")->assertOk()->assertExactJson($response->json());
    }

    private function assertMissing(TestResponse $response, string $message): void
    {
        $response->assertStatus(400)->assertExactJson([
            'status' => 'fail', 'message' => $message, 'data' => null, 'error' => null,
        ]);
    }

    public function test_t01_only_admin_can_manage_tickets(): void
    {
        $ticket = $this->ticket([$this->owner], Ticket::STATUS_CLOSED);
        foreach ([null, $this->owner, $this->makeUser(['is_staff' => true, 'is_admin' => false])] as $actor) {
            if ($actor) {
                Sanctum::actingAs($actor);
            }
            foreach ($this->actions($ticket) as $path => $data) {
                $this->action($path, $data)->assertForbidden()->assertExactJson(['message' => 'Unauthorized']);
            }
        }
        $this->assertDatabaseHas('v2_ticket', $ticket->getAttributes());
        $this->assertDatabaseHas('v2_ticket_message', $ticket->messages->first()->getAttributes());
        $this->assertDatabaseCount('v2_admin_audit_log', 0);
    }

    public function test_t02_user_routes_do_not_expose_management(): void
    {
        Sanctum::actingAs($this->owner);
        foreach ($this->actions($this->ticket([$this->owner])) as $path => $data) {
            $this->postJson("/api/v1/user/ticket/$path", $data)->assertNotFound();
        }
    }

    public function test_t03_validate_ids_and_distinguish_missing_records(): void
    {
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->owner]);
        foreach ($this->actions($ticket) as $path => $data) {
            $this->action($path, [])->assertUnprocessable()->assertJsonValidationErrors(array_keys($data));
            foreach (array_keys($data) as $field) {
                if ($field === 'message') {
                    continue;
                }
                foreach (['abc', '1.2', '1e0', 1.0, 1.5, 0, -1, true, []] as $invalid) {
                    $this->postJson("$this->api/ticket/$path", [$field => $invalid] + $data, [], JSON_PRESERVE_ZERO_FRACTION)
                        ->assertUnprocessable()->assertJsonValidationErrors($field);
                }
                $this->assertMissing($this->action($path, [$field => 999999] + $data),
                    $field === 'message_id' ? '工单消息不存在' : '工单不存在');
            }
        }
        $this->assertDatabaseHas('v2_ticket_message', $ticket->messages->first()->getAttributes());
    }

    public function test_t04_cross_ticket_is_indistinguishable_from_missing_message(): void
    {
        Sanctum::actingAs($this->admin);
        $a = $this->ticket([$this->owner]);
        $b = $this->ticket([$this->admin]);
        foreach (['update-message', 'delete-message'] as $path) {
            $this->assertMissing($this->action($path, ['ticket_id' => $a->id] + $this->actions($b)[$path]), '工单消息不存在');
        }
        foreach ([$a, $b] as $ticket) {
            $this->assertDatabaseHas('v2_ticket', $ticket->getAttributes());
            $this->assertDatabaseHas('v2_ticket_message', $ticket->messages->first()->getAttributes());
        }
    }

    public function test_t05_edit_preserves_authorship_order_and_ticket_metadata_even_when_closed(): void
    {
        Sanctum::actingAs($this->admin);
        foreach ([0, 1] as $status) {
            $ticket = $this->ticket([$this->owner, $this->admin], $status);
            foreach ($ticket->messages as $i => $entry) {
                $data = ['ticket_id' => $ticket->id, 'message_id' => $entry->id, 'message' => $entry->message];
                $this->action('update-message', $data)->assertOk();
                $this->assertDatabaseHas('v2_ticket_message', $entry->getAttributes());
                $data['message'] = "Edited $i\n  第二行";
                $response = $this->action('update-message', $data);
                $this->assertDetail($response, $ticket);
                $response->assertJsonPath("data.messages.$i.is_from_user", $i === 0)
                    ->assertJsonPath("data.messages.$i.is_from_admin", $i === 1)
                    ->assertJsonPath("data.messages.$i.user.id", $entry->user_id)
                    ->assertJsonPath("data.messages.$i.message", $data['message']);
                $row = $entry->fresh();
                foreach (['id', 'ticket_id', 'user_id', 'created_at'] as $field) {
                    $this->assertSame($entry->$field, $row->$field);
                    $response->assertJsonPath("data.messages.$i.$field", $row->$field);
                }
                $this->assertSame($data['message'], $row->message);
                $this->assertGreaterThan($this->old, $row->updated_at);
                $response->assertJsonPath("data.messages.$i.updated_at", $row->updated_at);
                $this->assertDatabaseHas('v2_ticket', $ticket->getAttributes());
            }
        }

        DB::table('v2_user')->where('id', $this->owner->id)->delete();
        $this->action('update-message', $this->actions($ticket)['update-message'])->assertOk()
            ->assertJsonPath('data.user', null)->assertJsonPath('data.messages.0.is_from_user', true);
    }

    public function test_t06_validate_utf8_blank_content_and_text_byte_limit(): void
    {
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->owner]);
        $payload = $this->actions($ticket)['update-message'];
        foreach ([
            '', '   ', "\r\n\t ", "\u{3000}\u{3000}", " \u{3000}\t", 123, [],
            "\u{2060}", "\u{200B}", "\u{FEFF}", "\u{3000}\u{2060}\t\u{200B}\u{FEFF} ",
            "\u{2066} \u{2069}", // Directional isolates are not removed by TrimStrings.
        ] as $invalid) {
            $this->action('update-message', ['message' => $invalid] + $payload)
                ->assertUnprocessable()->assertJsonValidationErrors('message');
        }
        $visible = "正文👩\u{200D}💻保留\u{2060}连接符";
        $this->action('update-message', ['message' => $visible] + $payload)
            ->assertOk()->assertJsonPath('data.messages.0.message', $visible);
        $this->assertSame($visible, $ticket->messages()->sole()->message);
        // JSON cannot represent invalid UTF-8, so send malformed bytes as a form field.
        $this->post("$this->api/ticket/update-message", ['message' => "bad\xFF"] + $payload, ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors('message');
        foreach (['a', '中', '😀'] as $char) {
            $limit = str_repeat($char, intdiv(65535, strlen($char)));
            $this->action('update-message', ['message' => $limit] + $payload)
                ->assertOk()->assertJsonPath('data.messages.0.message', $limit);
            $this->action('update-message', ['message' => $limit . $char] + $payload)
                ->assertUnprocessable()->assertJsonPath('errors.message.0', '消息内容不能超过 65535 字节');
            $this->assertSame($limit, $ticket->messages()->sole()->message);
        }
    }

    public function test_t07_delete_middle_message_keeps_ticket_order_and_timestamp(): void
    {
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->owner, $this->admin, $this->owner]);
        [$first, $middle, $last] = $ticket->messages;
        $response = $this->deleteMessage($middle);
        $this->assertDetail($response, $ticket);
        $this->assertSame([$first->id, $last->id], array_column($response->json('data.messages'), 'id'));
        $this->assertModelMissing($middle);
        $this->assertDatabaseHas('v2_ticket', $ticket->getAttributes());
    }

    public function test_t08_delete_last_recomputes_both_directions_and_preserves_status(): void
    {
        Sanctum::actingAs($this->admin);
        foreach ([0, 1] as $status) {
            foreach ([[$this->owner, $this->admin], [$this->admin, $this->owner]] as $authors) {
                $ticket = $this->ticket($authors, $status);
                $response = $this->deleteMessage($ticket->messages->last());
                $this->assertDetail($response, $ticket);
                $response->assertJsonCount(1, 'data.messages')->assertJsonPath('data.messages.0.id', $ticket->messages->first()->id);
                $this->assertModelMissing($ticket->messages->last());
                $response->assertJsonPath('data.status', $status)->assertJsonPath('data.reply_status', $authors[0] === $this->owner ? 0 : 1)
                    ->assertJsonPath('data.last_reply_user_id', $authors[0]->id)
                    ->assertJsonPath('data.last_reply_user.id', $authors[0]->id);
                $this->assertGreaterThan($this->old, $ticket->fresh()->updated_at);
            }
        }
    }

    public function test_t09_delete_only_message_resets_reply_metadata(): void
    {
        Sanctum::actingAs($this->admin);
        foreach ([0, 1] as $status) {
            foreach ([$this->owner, $this->admin] as $author) {
                $ticket = $this->ticket([$author], $status);
                $this->deleteMessage($ticket->messages->sole())->assertOk()->assertJsonPath('data.messages', [])
                    ->assertJsonPath('data.status', $status)->assertJsonPath('data.reply_status', 0)
                    ->assertJsonStructure(['data' => ['last_reply_user_id', 'last_reply_user']])
                    ->assertJsonPath('data.last_reply_user_id', null)->assertJsonPath('data.last_reply_user', null);
                $this->assertSame(0, $ticket->messages()->count());
                $this->assertGreaterThan($this->old, $ticket->fresh()->updated_at);
            }
        }
    }

    public function test_t10_second_delete_fails_and_reply_with_stale_parent_restores_latest_author(): void
    {
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->owner, $this->admin]);
        [$first, $last] = $ticket->messages;
        $this->deleteMessage($last)->assertOk();
        $after = $ticket->fresh();
        $this->assertMissing($this->deleteMessage($last), '工单消息不存在');
        $this->assertDatabaseHas('v2_ticket', $after->getAttributes());
        $this->assertDatabaseHas('v2_ticket_message', $first->getAttributes());

        // Simulate a reply whose caller read the ticket before the delete committed.
        $this->assertInstanceOf(TicketMessage::class, app(TicketService::class)->reply($ticket, 'Next', $this->admin->id));
        $this->assertSame(1, $ticket->fresh()->reply_status);
        $this->assertSame($this->admin->id, $ticket->fresh()->last_reply_user_id);
    }

    public function test_t11_empty_ticket_accepts_one_user_reply_when_wait_is_required(): void
    {
        admin_setting(['ticket_must_wait_reply' => 1]);
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->owner]);
        $this->deleteMessage($ticket->messages->sole())->assertOk();
        Sanctum::actingAs($this->owner);
        $this->getJson("/api/v1/user/ticket/fetch?id=$ticket->id")->assertOk()->assertJsonPath('data.message', []);
        $reply = ['id' => $ticket->id, 'message' => 'First reply'];
        $this->postJson('/api/v1/user/ticket/reply', $reply)->assertOk()->assertJsonPath('data', true);
        $this->postJson('/api/v1/user/ticket/reply', $reply)->assertStatus(400)
            ->assertJsonPath('message', __('Please wait for the technical enginneer to reply'));
        $this->assertSame($reply['message'], $ticket->messages()->sole()->message);
        $this->assertSame(0, $ticket->fresh()->reply_status);
        $this->assertSame($this->owner->id, $ticket->fresh()->last_reply_user_id);
    }

    public function test_t12_reopen_refreshes_auto_close_window_without_changing_messages(): void
    {
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->admin], Ticket::STATUS_CLOSED);
        $control = $this->ticket([$this->admin]);
        $start = time();
        $response = $this->action('reopen', ['id' => $ticket->id]);
        $this->assertDetail($response, $ticket);
        $response->assertJsonPath('data.status', 0)->assertJsonPath('data.reply_status', 1)
            ->assertJsonPath('data.last_reply_user_id', $this->admin->id);
        $this->assertGreaterThanOrEqual($start, $response->json('data.updated_at'));
        $this->assertDatabaseHas('v2_ticket_message', $ticket->messages->sole()->getAttributes());
        $this->artisan('check:ticket')->assertExitCode(0);
        $this->assertSame(0, $ticket->fresh()->status);
        $this->assertSame(1, $control->fresh()->status);
    }

    public function test_t13_already_open_reopen_does_not_refresh_timestamp(): void
    {
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->owner]);
        $ticket->update(['updated_at' => time() - 3600]);
        $this->action('reopen', ['id' => $ticket->id])->assertOk()
            ->assertJsonPath('data.status', 0)->assertJsonPath('data.updated_at', $ticket->updated_at);
        $this->assertDatabaseHas('v2_ticket', $ticket->getAttributes());
    }

    public function test_t14_multiple_open_tickets_support_user_replies_and_admin_filters(): void
    {
        Sanctum::actingAs($this->admin);
        $a = $this->ticket([$this->admin]);
        $b = $this->ticket([$this->admin], Ticket::STATUS_CLOSED);
        $this->action('reopen', ['id' => $b->id])->assertOk();
        Sanctum::actingAs($this->owner);
        foreach ([$a, $b] as $ticket) {
            $this->postJson('/api/v1/user/ticket/reply', ['id' => $ticket->id, 'message' => 'Reply'])->assertOk();
            $this->assertSame($this->owner->id, $ticket->messages()->orderByDesc('id')->first()->user_id);
        }
        Sanctum::actingAs($this->admin);
        $open = $this->getJson("$this->api/ticket/fetch?status=0")->assertOk()->assertJsonPath('total', 2);
        $this->assertEqualsCanonicalizing([$a->id, $b->id], array_column($open->json('data'), 'id'));
        $this->getJson("$this->api/ticket/fetch?status=1")->assertOk()->assertJsonPath('data', []);
    }

    public function test_t15_management_does_not_dispatch_mail_or_ticket_hooks(): void
    {
        Sanctum::actingAs($this->admin);
        Queue::fake();
        $calls = [];
        foreach (['ticket.reply.admin.after', 'ticket.create.after', 'ticket.reply.user.after'] as $hook) {
            HookManager::register($hook, static function () use (&$calls, $hook) {
                $calls[] = $hook;
            });
        }
        $ticket = $this->ticket([$this->owner], Ticket::STATUS_CLOSED);
        foreach ($this->actions($ticket) as $path => $data) {
            $this->action($path, $data)->assertOk();
        }
        Queue::assertNotPushed(SendEmailJob::class);
        $this->assertSame([], $calls);
        // Positive control for the existing admin reply and its unchanged response.
        $this->action('reply', ['id' => $ticket->id, 'message' => 'Reply'])->assertOk()->assertJsonPath('data', true);
        $this->assertSame(['ticket.reply.admin.after'], $calls);
        Queue::assertPushed(SendEmailJob::class);
    }

    public function test_t16_audit_actions_record_admin_method_and_exact_payload(): void
    {
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->owner], Ticket::STATUS_CLOSED);
        $actions = $this->actions($ticket);
        foreach ($actions as $path => $data) {
            $this->action($path, $data)->assertOk();
        }
        $logs = AdminAuditLog::orderBy('id')->get();
        $this->assertSame(['ticket.reopen', 'ticket.update_message', 'ticket.delete_message'], $logs->pluck('action')->all());
        foreach ($logs as $index => $log) {
            $this->assertSame($this->admin->id, $log->admin_id);
            $this->assertSame('POST', $log->method);
            $this->assertSame(array_values($actions)[$index], json_decode($log->request_data, true, 512, JSON_THROW_ON_ERROR));
        }
    }

    public function test_t17_structured_withdrawal_survives_edits_and_payout_replies_to_reopened_ticket(): void
    {
        Sanctum::actingAs($this->admin);
        Queue::fake();
        $ticket = $this->ticket([$this->owner]);
        $account = '12025550123';
        CommissionWithdrawRequest::create([
            'user_id' => $this->owner->id, 'ticket_id' => $ticket->id,
            'withdraw_method' => '支付宝', 'withdraw_account' => $account,
            'requested_amount' => 20000, 'balance_snapshot' => 25000,
        ]);
        $context = "$this->api/user/commission/context?user_id={$this->owner->id}&ticket_id=$ticket->id";
        $actions = $this->actions($ticket);
        foreach (['update-message', 'delete-message', 'reopen'] as $path) {
            if ($path === 'reopen') {
                $this->action('close', ['id' => $ticket->id])->assertOk()->assertJsonPath('data', true);
                $this->getJson($context)->assertOk()->assertJsonPath('data.withdraw_tickets.0.candidate_state', 'closed_unsettled');
            }
            $this->action($path, $actions[$path])->assertOk();
            $this->getJson($context)->assertOk()->assertJsonPath('data.withdraw_tickets.0.candidate_state', 'pending')
                ->assertJsonPath('data.withdraw_tickets.0.withdraw_method', '支付宝')
                ->assertJsonPath('data.withdraw_tickets.0.withdraw_account', $account)
                ->assertJsonPath('data.payout_defaults.ticket_id', $ticket->id)
                ->assertJsonPath('data.payout_defaults.should_auto_expand', true)
                ->assertJsonPath('data.payout_defaults.withdraw_method', '支付宝')
                ->assertJsonPath('data.payout_defaults.withdraw_account', $account)
                ->assertJsonPath('data.payout_defaults.suggested_payout_cents', 20000);
        }

        $response = $this->postJson("$this->api/user/update", [
            'id' => $this->owner->id, 'commission_target_balance_cents' => 5000,
            'commission_change_type' => 'withdraw_payout', 'commission_ticket_id' => $ticket->id,
            'commission_withdraw_method' => '支付宝', 'commission_withdraw_account' => $account,
            'commission_auto_reply_ticket' => true,
        ])->assertOk()->assertJsonPath('data', true)->assertJsonPath('commission_result.ticket_reply.status', 'replied')
            ->assertJsonPath('commission_result.ticket_reply.ticket_id', $ticket->id);
        $reply = $ticket->messages()->sole();
        $this->assertSame($this->admin->id, $reply->user_id);
        $this->assertSame($reply->id, $response->json('commission_result.ticket_reply.message_id'));
        $this->assertSame(5000, (int) $this->owner->fresh()->commission_balance);
        $this->assertSame(1, $ticket->fresh()->reply_status);
        $this->assertSame($this->admin->id, $ticket->fresh()->last_reply_user_id);
    }

    public function test_orphan_and_normal_tickets_share_a_page_before_and_after_reopening(): void
    {
        Sanctum::actingAs($this->admin);
        $orphan = $this->ticket([$this->owner], Ticket::STATUS_CLOSED);
        DB::table('v2_user')->where('id', $this->owner->id)->delete();
        $this->owner = $this->makeUser(['commission_balance' => 12300]);

        foreach ([Ticket::STATUS_CLOSED, Ticket::STATUS_OPENING] as $status) {
            $normal = $this->ticket([$this->owner], $status);
            if ($status === Ticket::STATUS_OPENING) {
                $this->action('reopen', ['id' => $orphan->id])->assertOk()
                    ->assertJsonStructure(['data' => ['user']])->assertJsonPath('data.user', null);
            }
            $list = $this->getJson("$this->api/ticket/fetch?status=$status&pageSize=2&current=1")
                ->assertOk()->assertJsonPath('total', 2)->assertJsonCount(2, 'data');
            $byId = array_column($list->json('data'), null, 'id');
            foreach ([$orphan, $normal] as $ticket) {
                $detail = $this->getJson("$this->api/ticket/fetch?id=$ticket->id")
                    ->assertOk()->assertJsonPath('data.status', $status)->json('data');
                foreach ([$detail, $byId[$ticket->id]] as $row) {
                    $this->assertArrayHasKey('user', $row);
                    if ($ticket === $orphan) {
                        $this->assertNull($row['user']);
                    } else {
                        $this->assertSame($this->owner->id, $row['user']['id']);
                        $this->assertSame(123, $row['user']['commission_balance']);
                        $this->assertArrayHasKey('subscribe_url', $row['user']);
                    }
                }
            }
        }
    }

    public function test_check_ticket_rechecks_candidates_after_deletion_and_reopening(): void
    {
        $this->freezeTime();
        $empty = $this->ticket([$this->admin]);
        $reopened = $this->ticket([$this->admin]);
        $ownerLast = $this->ticket([$this->admin]);
        $expired = $this->ticket([$this->admin]);
        $legacy = $this->ticket([$this->admin]);
        DB::table('v2_ticket')->where('id', $legacy->id)->update(['last_reply_user_id' => null]);

        // The SELECT has returned the whole batch, but the command hasn't written any rows yet.
        $interleaved = false;
        Ticket::retrieved(function (Ticket $candidate) use (&$interleaved, $empty, $reopened, $ownerLast) {
            if ($interleaved || $candidate->id !== $empty->id) {
                return;
            }
            $interleaved = true;
            $service = app(TicketService::class);
            $service->deleteMessageByAdmin($empty->id, $empty->messages->sole()->id);
            $reopened->update(['status' => Ticket::STATUS_CLOSED]);
            $service->reopenByAdmin($reopened->id);
            DB::table('v2_ticket')->where('id', $ownerLast->id)->update(['last_reply_user_id' => $this->owner->id]);
        });

        $this->artisan('check:ticket')->assertExitCode(0);
        $this->assertTrue($interleaved);
        $this->assertSame(0, $empty->messages()->count());
        $this->assertSame(Ticket::REPLY_STATUS_WAITING, $empty->fresh()->reply_status);
        foreach ([$empty, $reopened, $ownerLast] as $skipped) {
            $this->assertSame(Ticket::STATUS_OPENING, $skipped->fresh()->status);
        }
        foreach ([$expired, $legacy] as $closed) {
            $this->assertSame(Ticket::STATUS_CLOSED, $closed->fresh()->status);
            $this->assertSame(now()->timestamp, $closed->fresh()->updated_at);
        }
    }

    public static function managementActions(): array
    {
        return [['reopen'], ['update-message'], ['delete-message']];
    }

    #[DataProvider('managementActions')]
    public function test_response_describes_own_commit_even_if_another_reply_arrives_immediately(string $path): void
    {
        Sanctum::actingAs($this->admin);
        $ticket = $this->ticket([$this->owner], $path === 'reopen' ? Ticket::STATUS_CLOSED : Ticket::STATUS_OPENING);
        $original = $ticket->messages->sole();
        $baseLevel = DB::transactionLevel();
        $transformLevels = [];
        HookManager::registerFilter('admin.user.transform', static function ($user) use (&$transformLevels) {
            $transformLevels[] = DB::transactionLevel();
            return $user;
        });
        $afterCommit = false;
        $next = null;
        // RefreshDatabase wraps the test. Inject a later write at the service's transaction boundary.
        Event::listen(TransactionCommitted::class, function () use ($ticket, &$afterCommit, &$next) {
            if ($afterCommit) {
                return;
            }
            $afterCommit = true;
            DB::table('v2_user')->where('id', $this->owner->id)->update(['email' => 'later@example.test']);
            $next = app(TicketService::class)->reply($ticket, 'Later reply', $this->admin->id);
        });

        $response = $this->action($path, $this->actions($ticket)[$path])->assertOk();
        $this->assertInstanceOf(TicketMessage::class, $next);
        $this->assertSame([$baseLevel], $transformLevels);
        $response->assertJsonPath('data.id', $ticket->id)->assertJsonPath('data.status', Ticket::STATUS_OPENING)
            ->assertJsonPath('data.user.email', $this->owner->email)
            ->assertJsonPath('data.reply_status', Ticket::REPLY_STATUS_WAITING)
            ->assertJsonStructure(['data' => ['last_reply_user_id', 'last_reply_user']]);
        if ($path === 'delete-message') {
            $response->assertJsonPath('data.messages', [])->assertJsonPath('data.last_reply_user_id', null)
                ->assertJsonPath('data.last_reply_user', null);
        } else {
            $response->assertJsonCount(1, 'data.messages')->assertJsonPath('data.messages.0.id', $original->id)
                ->assertJsonPath('data.messages.0.message', $path === 'update-message' ? '更新' : $original->message)
                ->assertJsonPath('data.messages.0.user.email', $this->owner->email)
                ->assertJsonPath('data.last_reply_user_id', $this->owner->id)
                ->assertJsonPath('data.last_reply_user.email', $this->owner->email);
        }

        $last = $path === 'delete-message' ? 0 : 1;
        $this->getJson("$this->api/ticket/fetch?id=$ticket->id")->assertOk()
            ->assertJsonPath('data.user.email', 'later@example.test')
            ->assertJsonPath('data.reply_status', Ticket::REPLY_STATUS_REPLIED)
            ->assertJsonPath('data.last_reply_user.id', $this->admin->id)
            ->assertJsonCount($last + 1, 'data.messages')->assertJsonPath("data.messages.$last.id", $next->id);
    }
}
