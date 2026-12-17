<?php
namespace App\Services;


use App\Exceptions\ApiException;
use App\Jobs\SendEmailJob;
use App\Models\CommissionWithdrawRequest;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use App\Services\Plugin\HookManager;

class TicketService
{
    public function reply($ticket, $message, $userId)
    {
        try {
            DB::beginTransaction();
            // A deletion may have changed the last author since the caller loaded this ticket.
            // Compare dirty fields against the locked row and keep the caller's model for hooks.
            $locked = $this->lockTicket($ticket->id);
            $ticket->setRawAttributes($locked->getAttributes(), true);
            $ticketMessage = TicketMessage::create([
                'user_id' => $userId,
                'ticket_id' => $ticket->id,
                'message' => $message
            ]);
            $isAdmin = $userId !== $ticket->user_id;
            $ticket->reply_status = $isAdmin
                ? Ticket::REPLY_STATUS_REPLIED
                : Ticket::REPLY_STATUS_WAITING;
            $ticket->last_reply_user_id = $userId;
            if (!$ticketMessage || !$ticket->save()) {
                throw new \Exception();
            }
            DB::commit();
            return $ticketMessage;
        } catch (\Exception $e) {
            DB::rollback();
            return false;
        }
    }

    public function replyByAdmin($ticketId, $message, $userId): void
    {
        $ticket = Ticket::where('id', $ticketId)->first();
        if (!$ticket) {
            throw new ApiException('工单不存在');
        }
        $ticketMessage = $this->reply($ticket, $message, $userId);
        if (!$ticketMessage) {
            throw new ApiException('工单回复失败');
        }
        HookManager::call('ticket.reply.admin.after', [$ticket, $ticketMessage]);
        $this->sendEmailNotify($ticket, $ticketMessage);
    }

    public function reopenByAdmin(int $ticketId): Ticket
    {
        return DB::transaction(function () use ($ticketId) {
            $ticket = $this->lockTicket($ticketId);
            if ((int) $ticket->status !== Ticket::STATUS_OPENING) {
                $ticket->status = Ticket::STATUS_OPENING;
                $ticket->updated_at = $ticket->freshTimestamp();
                if (!$ticket->save()) {
                    throw new ApiException('重新开启工单失败', 500);
                }
            }

            // Materialize the response while the parent lock still serializes ticket writes.
            return $ticket->loadAdminDetail();
        });
    }

    public function updateMessageByAdmin(int $ticketId, int $messageId, string $message): Ticket
    {
        return DB::transaction(function () use ($ticketId, $messageId, $message) {
            $ticket = $this->lockTicket($ticketId);
            $entry = $this->lockMessage($ticket, $messageId);
            if ($entry->message !== $message) {
                $entry->message = $message;
                $entry->updated_at = $entry->freshTimestamp();
                if (!$entry->save()) {
                    throw new ApiException('编辑工单消息失败', 500);
                }
            }

            return $ticket->loadAdminDetail();
        });
    }

    public function deleteMessageByAdmin(int $ticketId, int $messageId): Ticket
    {
        return DB::transaction(function () use ($ticketId, $messageId) {
            $ticket = $this->lockTicket($ticketId);
            $entry = $this->lockMessage($ticket, $messageId);
            if (!$entry->delete()) {
                throw new ApiException('删除工单消息失败', 500);
            }

            // The parent lock serializes replies. Do not lock a scan on unindexed ticket_id.
            $latest = TicketMessage::where('ticket_id', $ticket->id)
                ->orderByDesc('id')->first(['id', 'user_id']);
            $ticket->last_reply_user_id = $latest?->user_id;
            $ticket->reply_status = $latest && (int) $latest->user_id !== (int) $ticket->user_id
                ? Ticket::REPLY_STATUS_REPLIED
                : Ticket::REPLY_STATUS_WAITING;
            if ($ticket->isDirty(['reply_status', 'last_reply_user_id']) && !$ticket->save()) {
                throw new ApiException('更新工单回复状态失败', 500);
            }

            return $ticket->loadAdminDetail();
        });
    }

    private function lockTicket(int $ticketId): Ticket
    {
        return Ticket::whereKey($ticketId)->lockForUpdate()->first()
            ?? throw new ApiException('工单不存在', 400202);
    }

    private function lockMessage(Ticket $ticket, int $messageId): TicketMessage
    {
        $entry = TicketMessage::whereKey($messageId)->lockForUpdate()->first();
        if (!$entry || (int) $entry->ticket_id !== (int) $ticket->id) {
            throw new ApiException('工单消息不存在', 400202);
        }

        return $entry;
    }

    public function createTicket($userId, $subject, $level, $message)
    {
        return DB::transaction(function () use ($userId, $subject, $level, $message) {
            // Regular and withdrawal tickets share the same one-open-ticket rule and user row lock.
            $this->lockTicketUser($userId);
            return $this->createLockedTicket($userId, $subject, $level, $message);
        });
    }

    public function createWithdrawTicket(int $userId, string $subject, int $level, string $message, array $withdrawMeta): Ticket
    {
        return DB::transaction(function () use ($userId, $subject, $level, $message, $withdrawMeta) {
            $user = $this->lockTicketUser($userId);
            $balance = (int) $user->commission_balance;
            $limitCents = CommissionLedgerService::withdrawLimitCents();
            if ($balance < $limitCents) {
                throw new ApiException(__('The current required minimum withdrawal commission is :limit', ['limit' => $limitCents / 100]), 422);
            }
            $requested = $withdrawMeta['requested_amount'] ?? null;
            if ($requested !== null && ($requested < $limitCents || $requested > $balance)) {
                throw new ApiException('提现申请金额不能低于最低门槛且不能超过当前可用佣金', 422);
            }

            $ticket = $this->createLockedTicket($userId, $subject, $level, $message);
            $withdrawal = new CommissionWithdrawRequest([
                'user_id' => $userId,
                'ticket_id' => $ticket->id,
                'withdraw_method' => $withdrawMeta['withdraw_method'],
                'withdraw_account' => $withdrawMeta['withdraw_account'],
                'requested_amount' => $requested,
                'balance_snapshot' => $balance,
            ]);
            if (!$withdrawal->save()) {
                throw new ApiException('提现申请创建失败', 500);
            }

            return $ticket;
        });
    }

    private function lockTicketUser(int $userId): User
    {
        $user = User::whereKey($userId)->lockForUpdate()->first();
        if (!$user) {
            throw new ApiException(__('The user does not exist'), 400);
        }

        return $user;
    }

    private function createLockedTicket(int $userId, string $subject, int $level, string $message): Ticket
    {
        if (Ticket::where('user_id', $userId)->where('status', Ticket::STATUS_OPENING)->exists()) {
            throw new ApiException('存在未关闭的工单', 400);
        }

        $ticket = new Ticket([
            'user_id' => $userId,
            'subject' => $subject,
            'level' => $level,
            'reply_status' => Ticket::REPLY_STATUS_WAITING,
            'last_reply_user_id' => $userId,
        ]);
        if (!$ticket->save()) {
            throw new ApiException('工单创建失败', 400);
        }

        $ticketMessage = new TicketMessage(['user_id' => $userId, 'ticket_id' => $ticket->id, 'message' => $message]);
        if (!$ticketMessage->save()) {
            throw new ApiException('工单消息创建失败', 400);
        }

        return $ticket;
    }

    public function dispatchAdminReplyEmailNotify(Ticket $ticket, TicketMessage $ticketMessage): void
    {
        $this->sendEmailNotify($ticket, $ticketMessage, ['content_mode' => 'text']);
    }

    // 半小时内不再重复通知
    private function sendEmailNotify(Ticket $ticket, TicketMessage $ticketMessage, array $extraTemplateValues = []): void
    {
        $user = User::find($ticket->user_id);
        if (!$user || !$user->email) {
            return;
        }

        $cacheKey = 'ticket_sendEmailNotify_' . $ticket->user_id;
        if (!Cache::get($cacheKey)) {
            Cache::put($cacheKey, 1, 1800);
            SendEmailJob::dispatch([
                'email' => $user->email,
                'subject' => '您在' . admin_setting('app_name', 'XBoard') . '的工单得到了回复',
                'template_name' => 'notify',
                'template_value' => [
                    'name' => admin_setting('app_name', 'XBoard'),
                    'url' => admin_setting('app_url'),
                    'content' => "主题：{$ticket->subject}\r\n回复内容：{$ticketMessage->message}"
                ] + $extraTemplateValues
            ]);
        }
    }
}
