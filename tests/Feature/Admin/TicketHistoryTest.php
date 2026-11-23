<?php

namespace Tests\Feature\Admin;

use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TicketHistoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_empty_unmatched_and_non_string_email_filters_return_no_tickets(): void
    {
        $this->actingAsAdmin();
        $owner = $this->makeUser('owner@example.test');
        $ticket = $this->makeTicket($owner, 0);

        $this->assertTicketList($this->getTickets(), [$ticket->id], 1);
        foreach (['', '   ', 'unknown@example.test', 'owner', 'owner%@example.test', [$owner->email]] as $email) {
            $this->getTickets(['email' => $email])->assertOk()->assertExactJson(['data' => [], 'total' => 0]);
        }

        foreach ([null, '', [], [$owner->email], ['address' => $owner->email], false, true, 0, 1.5] as $email) {
            $this->postJson($this->ticketFetchUrl(), ['email' => $email])
                ->assertOk()
                ->assertExactJson(['data' => [], 'total' => 0]);
        }
    }

    public function test_history_follows_the_user_id_when_an_email_is_changed_and_reused(): void
    {
        $this->actingAsAdmin();
        $oldEmail = 'original@example.test';
        $newEmail = 'renamed@example.test';
        $owner = $this->makeUser($oldEmail);
        $other = $this->makeUser('other@example.test');
        $history = $this->makeTicket($owner, 0);
        $otherTicket = $this->makeTicket($other, 1);
        $ownerFilter = ['filter' => [['id' => 'user_id', 'value' => [$owner->id]]]];

        $this->assertTicketList($this->getTickets(['email' => $oldEmail]), [$history->id], 1);

        // 只变更测试用户的邮箱，不修改用户 ID 或工单。
        User::query()->whereKey($owner->id)->toBase()->update(['email' => $newEmail]);
        $byNewEmail = $this->getTickets(['email' => $newEmail]);
        $this->assertTicketList($byNewEmail, [$history->id], 1);
        $byNewEmail->assertJsonPath('data.0.user_id', $owner->id)->assertJsonPath('data.0.user.email', $newEmail);
        $this->assertTicketList($this->getTickets($ownerFilter), [$history->id], 1);
        $this->assertTicketList($this->getTickets(['email' => $oldEmail]), [], 0);

        User::query()->whereKey($other->id)->toBase()->update(['email' => $oldEmail]);
        $this->assertTicketList($this->getTickets(['email' => $oldEmail]), [$otherTicket->id], 1);
        $this->assertTicketList($this->getTickets($ownerFilter + ['email' => $newEmail]), [$history->id], 1);
        $this->assertTicketList($this->getTickets($ownerFilter + ['email' => $oldEmail]), [], 0);
    }

    public function test_email_search_keeps_the_resolved_user_across_pages_until_resubmitted(): void
    {
        $this->actingAsAdmin();
        $email = 'history+tag@example.test';
        $renamedEmail = 'renamed@example.test';
        $owner = $this->makeUser($email);
        $other = $this->makeUser('other+history+tag@example.test');
        $firstTicket = $this->makeTicket($owner, 2);
        $secondTicket = $this->makeTicket($owner, 1, ['status' => Ticket::STATUS_CLOSED]);
        $otherTicket = $this->makeTicket($other, 3);

        $resolvedId = $this->resolveUserIdByEmail($email);
        $this->assertSame($owner->id, $resolvedId);
        $lockedQuery = [
            'pageSize' => 1,
            'filter' => [['id' => 'user_id', 'value' => [$resolvedId]]],
        ];
        $this->assertTicketList($this->getTickets($lockedQuery + ['current' => 1]), [$firstTicket->id], 2);

        User::query()->whereKey($owner->id)->toBase()->update(['email' => $renamedEmail]);
        User::query()->whereKey($other->id)->toBase()->update(['email' => $email]);

        $secondPage = $this->getTickets($lockedQuery + ['current' => 2]);
        $this->assertTicketList($secondPage, [$secondTicket->id], 2);
        $secondPage->assertJsonPath('data.0.user_id', $owner->id)
            ->assertJsonPath('data.0.user.email', $renamedEmail);

        $newResolvedId = $this->resolveUserIdByEmail($email);
        $this->assertSame($other->id, $newResolvedId);
        $this->assertTicketList($this->getTickets([
            'current' => 1,
            'pageSize' => 1,
            'filter' => [['id' => 'user_id', 'value' => [$newResolvedId]]],
        ]), [$otherTicket->id], 1);
    }

    public function test_email_filter_keeps_both_statuses_and_paginates_only_matching_tickets(): void
    {
        $this->actingAsAdmin();
        $owner = $this->makeUser('owner@example.test');
        $open = $this->makeTicket($owner, 2);
        $closed = $this->makeTicket($owner, 1, [
            'status' => Ticket::STATUS_CLOSED,
            'reply_status' => Ticket::REPLY_STATUS_REPLIED,
        ]);
        $other = $this->makeUser('other+owner@example.test');
        $this->makeTicket($other, 3);
        $query = ['email' => $owner->email];

        $this->assertTicketList($this->getTickets($query + ['pageSize' => 1]), [$open->id], 2);
        $this->assertTicketList($this->getTickets($query + ['pageSize' => 1, 'current' => 2]), [$closed->id], 2);
        $this->assertTicketList($this->getTickets($query + ['pageSize' => 1, 'current' => 3]), [], 2);
        $this->assertTicketList($this->getTickets($query + ['status' => Ticket::STATUS_OPENING]), [$open->id], 1);
        $this->assertTicketList($this->getTickets($query + ['status' => Ticket::STATUS_CLOSED]), [$closed->id], 1);
        $this->assertTicketList($this->postJson($this->ticketFetchUrl(), $query + [
            'reply_status' => [Ticket::REPLY_STATUS_REPLIED],
        ]), [$closed->id], 1);
    }

    public function test_legacy_lists_filters_sort_and_ticket_detail_keep_their_contracts(): void
    {
        $this->actingAsAdmin();
        $owner = $this->makeUser('owner@example.test');
        $older = $this->makeTicket($owner, 1);
        $newer = $this->makeTicket($owner, 2);
        $closed = $this->makeTicket($owner, 3, ['status' => Ticket::STATUS_CLOSED]);
        $high = $this->makeTicket($owner, 4, ['level' => 2]);
        TicketMessage::query()->create([
            'ticket_id' => $closed->id,
            'user_id' => $owner->id,
            'message' => 'Original ticket message',
        ]);

        $this->assertTicketList($this->getTickets(), [$high->id, $closed->id, $newer->id, $older->id], 4);
        $this->assertTicketList($this->postJson($this->ticketFetchUrl(), [
            'current' => 1,
            'pageSize' => 2,
            'filter' => [['id' => 'status', 'value' => '0'], ['id' => 'level', 'value' => [0, 2]]],
            'sort' => [['id' => 'level', 'desc' => false]],
        ]), [$newer->id, $older->id], 3);

        $this->getTickets(['id' => $closed->id, 'email' => 'unknown@example.test'])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.id', $closed->id)
            ->assertJsonPath('data.messages.0.message', 'Original ticket message');
        $this->getTickets(['id' => 999_999])->assertStatus(400)->assertJsonPath('message', '工单不存在');
    }

    public function test_history_route_is_admin_only_even_for_the_ticket_owner(): void
    {
        $owner = $this->makeUser('owner@example.test');
        $this->makeTicket($owner, 0);
        $query = ['email' => $owner->email];
        $unauthorized = ['message' => 'Unauthorized'];

        $this->getTickets($query)->assertForbidden()->assertExactJson($unauthorized);

        Sanctum::actingAs($owner);
        $this->postJson($this->ticketFetchUrl(), $query)->assertForbidden()->assertExactJson($unauthorized);

        Sanctum::actingAs($this->makeUser('staff@example.test', ['is_staff' => true]));
        $this->getTickets($query)->assertForbidden()->assertExactJson($unauthorized);
    }

    private function actingAsAdmin(): void
    {
        Sanctum::actingAs($this->makeUser('admin@example.test', ['is_admin' => true]));
    }

    private function makeUser(string $email, array $attributes = []): User
    {
        $user = new User([
            'email' => $email,
            'password' => Hash::make(Str::random(24)),
            'uuid' => (string) Str::uuid(),
            'token' => Str::random(32),
        ] + $attributes);
        $user->saveQuietly();

        return $user;
    }

    private function makeTicket(User $owner, int $timeOffset, array $attributes = []): Ticket
    {
        $timestamp = 1_700_000_000 + $timeOffset;

        return Ticket::query()->create($attributes + [
            'user_id' => $owner->id,
            'subject' => 'Ticket history fixture',
            'level' => 0,
            'status' => Ticket::STATUS_OPENING,
            'reply_status' => Ticket::REPLY_STATUS_WAITING,
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);
    }

    private function resolveUserIdByEmail(string $email): int
    {
        $query = http_build_query([
            'current' => 1,
            'pageSize' => 1,
            'filter' => [['id' => 'email', 'value' => 'eq:' . $email]],
        ], '', '&', PHP_QUERY_RFC3986);
        $response = $this->getJson($this->adminApiUrl('user/fetch') . '?' . $query)
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', $email);
        $id = $response->json('data.0.id');
        $this->assertIsInt($id);

        return $id;
    }

    private function adminApiUrl(string $path): string
    {
        return '/api/v2/' . hash('crc32b', config('app.key')) . '/' . $path;
    }

    private function ticketFetchUrl(): string
    {
        return $this->adminApiUrl('ticket/fetch');
    }

    private function getTickets(array $params = []): TestResponse
    {
        $query = http_build_query($params, '', '&', PHP_QUERY_RFC3986);

        return $this->getJson($this->ticketFetchUrl() . ($query === '' ? '' : '?' . $query));
    }

    private function assertTicketList(TestResponse $response, array $ids, int $total): void
    {
        $response->assertOk()->assertJsonPath('total', $total);
        $body = $response->json();
        $this->assertEqualsCanonicalizing(['data', 'total'], array_keys($body));
        $this->assertSame($ids, array_column($body['data'], 'id'));
    }
}
