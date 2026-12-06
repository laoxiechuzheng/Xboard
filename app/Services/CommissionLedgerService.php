<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Exceptions\CommissionConflictException;
use App\Models\CommissionLedger;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class CommissionLedgerService
{
    private const MAX_CENTS = 2147483647;
    private const MIN_CENTS = -2147483648;

    public function __construct(private readonly TrafficCycleService $trafficCycles)
    {
    }

    public static function yuanToCents(int|float|string $value, bool $allowNegative = false): int
    {
        $invalid = new ApiException('金额格式不正确或超出允许范围', 422);
        if (is_float($value)) {
            if (!is_finite($value)) {
                throw $invalid;
            }
            $value = number_format($value, 10, '.', '');
        }
        if (!preg_match('/\A([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?\z/', trim((string) $value), $parts, PREG_UNMATCHED_AS_NULL)) {
            throw $invalid;
        }

        $whole = $parts[2] ?? '';
        $untrimmed = $whole . ($parts[3] ?? $parts[4] ?? '');
        $digits = ltrim($untrimmed, '0');
        if ($digits === '') {
            return 0;
        }

        // Saturate extreme exponents before shifting the decimal point; no exponent can allocate a large string.
        $leadingZeros = strlen($untrimmed) - strlen($digits);
        $bound = strlen($untrimmed) + 12;
        $exponent = max(-$bound, min($bound, (int) ($parts[5] ?? 0)));
        $centDigits = strlen($whole) - $leadingZeros + $exponent + 2;
        if ($centDigits < 0) {
            return 0;
        }
        if ($centDigits > 10) {
            throw $invalid;
        }

        $cents = (int) str_pad(substr($digits, 0, $centDigits), $centDigits, '0');
        if (($digits[$centDigits] ?? '0') >= '5') {
            $cents++;
        }
        if ($parts[1] === '-') {
            $cents = -$cents;
        }
        if ($cents < ($allowNegative ? self::MIN_CENTS : 0) || $cents > self::MAX_CENTS) {
            throw $invalid;
        }

        return $cents;
    }

    public static function withdrawLimitCents(): int
    {
        $limit = admin_setting('commission_withdraw_limit', 100);

        return self::yuanToCents($limit === null || trim((string) $limit) === '' ? 100 : $limit);
    }

    public static function calculateCommissionShare(int $commission, int $percent): int
    {
        return $commission > 0 && $percent > 0 ? intdiv($commission * $percent + 50, 100) : 0;
    }

    public function buildAdminUpdateRequestHash(int $userId, ?int $adminId, array $params, array $cycleOptions, array $commissionOptions, ?string $rawPassword = null): string
    {
        $target = isset($params['commission_balance']) ? (int) $params['commission_balance'] : null;
        unset($params['commission_balance'], $params['password']);
        foreach (['id', 'expired_at', 'plan_id', 'commission_rate', 'discount', 'u', 'd', 'transfer_enable', 'balance', 'commission_type', 'speed_limit', 'device_limit', 'group_id', 'invite_user_id'] as $key) {
            if (isset($params[$key])) {
                $params[$key] = (int) $params[$key];
            }
        }
        foreach (['banned', 'is_admin', 'is_staff'] as $key) {
            if (isset($params[$key])) {
                $params[$key] = (bool) $params[$key];
            }
        }
        if (isset($params['email'])) {
            $params['email'] = User::normalizeEmail($params['email']);
        }
        if ($rawPassword !== null) {
            $params['password_digest'] = hash_hmac('sha256', $rawPassword, (string) config('app.key'));
        }
        if (isset($cycleOptions['cycle_ends_at'])) {
            $cycleOptions['cycle_ends_at'] = (int) $cycleOptions['cycle_ends_at'];
        }

        $input = [
            'user_id' => $userId,
            'admin_id' => $adminId,
            'expected_balance_cents' => $this->optionInt($commissionOptions, 'commission_expected_balance_cents'),
            'target_balance_cents' => $target,
            'change_type' => $commissionOptions['commission_change_type'] ?? null,
            'ticket_id' => $this->optionInt($commissionOptions, 'commission_ticket_id'),
            'withdraw_method' => $this->optionText($commissionOptions, 'commission_withdraw_method'),
            'withdraw_account' => $this->optionText($commissionOptions, 'commission_withdraw_account'),
            'user_note' => $this->optionText($commissionOptions, 'commission_user_note'),
            'admin_note' => $this->optionText($commissionOptions, 'commission_admin_note'),
            'params' => $params,
            'cycle' => $cycleOptions,
        ];
        if ((bool) ($commissionOptions['commission_auto_reply_ticket'] ?? false)) {
            $input['auto_reply_ticket'] = true;
        }
        $replyTicketId = $this->optionInt($commissionOptions, 'commission_reply_ticket_id');
        if ($replyTicketId !== null) {
            $input['reply_ticket_id'] = $replyTicketId;
        }

        return hash('sha256', json_encode($this->sortMaps($input), JSON_THROW_ON_ERROR));
    }

    /** @return array{user: User, idempotent_replay: bool, ledger: ?CommissionLedger, user_note_auto_generated: bool} */
    public function applyAdminUserUpdate(User $user, array $params, array $cycleOptions, array $commissionOptions, ?int $adminId = null, ?string $rawPassword = null, bool $preserveInviter = false): array
    {
        $key = $this->optionText($commissionOptions, 'commission_idempotency_key');
        $changeType = $commissionOptions['commission_change_type'] ?? null;
        $hasTarget = array_key_exists('commission_balance', $params);
        if ($key !== null && !$hasTarget && $changeType === null) {
            throw new ApiException('未修改佣金余额时不可传入佣金幂等键', 422);
        }

        $result = DB::transaction(function () use ($user, $params, $cycleOptions, $commissionOptions, $adminId, $rawPassword, $preserveInviter, $key, $changeType, $hasTarget) {
            $lockedUser = User::whereKey($user->id)->lockForUpdate()->first();
            if (!$lockedUser) {
                throw new ApiException('用户不存在', 400202);
            }

            $hash = $this->buildAdminUpdateRequestHash($lockedUser->id, $adminId, $params, $cycleOptions, $commissionOptions, $rawPassword);
            $legacyHash = null;
            if ($key !== null) {
                // Before the inviter guard, an omitted invite_user_email added a null invite_user_id to the hash.
                if ($preserveInviter && !array_key_exists('invite_user_id', $params)
                    && !($commissionOptions['commission_auto_reply_ticket'] ?? false)
                    && !isset($commissionOptions['commission_reply_ticket_id'])) {
                    $legacyHash = $this->buildAdminUpdateRequestHash($lockedUser->id, $adminId, $params + ['invite_user_id' => null], $cycleOptions, $commissionOptions, $rawPassword);
                }
                $existing = CommissionLedger::where('idempotency_key', $key)->lockForUpdate()->first();
                if ($existing) {
                    return $this->replayAdminUpdate($lockedUser, $adminId, $hash, $existing, $legacyHash);
                }
            }

            $before = (int) $lockedUser->commission_balance;
            $expected = $this->optionInt($commissionOptions, 'commission_expected_balance_cents');
            if ($expected !== null && $before !== $expected) {
                throw CommissionConflictException::balanceChanged($expected, $before);
            }

            $after = $hasTarget ? (int) $params['commission_balance'] : $before;
            $delta = $after - $before;
            if ($delta === 0 && $key !== null) {
                throw new ApiException('未修改佣金余额时不可传入佣金幂等键', 422);
            }
            $entry = $this->adminEntry($lockedUser, $after, $delta, $changeType, $commissionOptions);

            $ledger = null;
            if ($delta !== 0) {
                // Resolve a raced key before updating the user. Later failures still roll back the ledger.
                try {
                    $ledger = $this->insert($entry + [
                        'user_id' => $lockedUser->id,
                        'admin_id' => $adminId,
                        'balance_account' => CommissionLedger::ACCOUNT_COMMISSION,
                        'amount' => $delta,
                        'before_balance' => $before,
                        'after_balance' => $after,
                        'idempotency_key' => $key,
                        'metadata' => ['request_hash' => $hash],
                    ]);
                } catch (QueryException $exception) {
                    if ($key === null || !$this->isIdempotencyKeyDuplicate($exception)) {
                        throw $exception;
                    }

                    $existing = CommissionLedger::where('idempotency_key', $key)->lockForUpdate()->first();

                    return $this->replayAdminUpdate($lockedUser, $adminId, $hash, $existing, $legacyHash);
                }
            }

            if ($this->trafficCycles->enabled()) {
                $this->trafficCycles->applyLockedAdminUpdate($lockedUser, $params, $cycleOptions, $adminId);
            } elseif (!$lockedUser->fill($params)->save()) {
                throw new RuntimeException('Failed to update user');
            }

            return ['user' => $lockedUser, 'idempotent_replay' => false, 'ledger' => $ledger];
        }, 3);

        $ledger = $result['ledger'];
        $result['user_note_auto_generated'] = $ledger !== null
            && $ledger->type === CommissionLedger::TYPE_WITHDRAW_PAYOUT
            && $this->optionText($commissionOptions, 'commission_user_note') === null
            && $ledger->user_note !== null;

        return $result;
    }

    /** @return array{user: User, idempotent_replay: true, ledger: CommissionLedger} */
    private function replayAdminUpdate(User $user, ?int $adminId, string $hash, ?CommissionLedger $existing, ?string $legacyHash): array
    {
        $existingHash = $existing?->metadata['request_hash'] ?? null;
        if (!$existing || $existing->user_id !== (int) $user->id || $existing->admin_id !== $adminId
            || !is_string($existingHash) || (!hash_equals($existingHash, $hash) && ($legacyHash === null || !hash_equals($existingHash, $legacyHash)))) {
            throw CommissionConflictException::idempotencyKeyConflict();
        }

        return ['user' => $user, 'idempotent_replay' => true, 'ledger' => $existing];
    }

    private function isIdempotencyKeyDuplicate(QueryException $exception): bool
    {
        if (($exception->errorInfo[0] ?? null) !== '23000') {
            return false;
        }

        $constraint = $exception->errorInfo[2] ?? '';
        return match ((int) ($exception->errorInfo[1] ?? 0)) {
            1062 => preg_match('/\bfor key [\x27\x60](?:[^.\x27\x60]+\.)?uk_commission_ledger_idempotency[\x27\x60]$/i', $constraint) === 1,
            19 => $constraint === 'UNIQUE constraint failed: v2_commission_ledger.idempotency_key',
            default => false,
        };
    }

    private function adminEntry(User $user, int $target, int $delta, ?string $changeType, array $options): array
    {
        $autoReply = (bool) ($options['commission_auto_reply_ticket'] ?? false);
        $replyTicketId = $this->optionInt($options, 'commission_reply_ticket_id');
        if (!$autoReply && $replyTicketId !== null) {
            throw new ApiException('未开启自动回复工单时不可指定回复工单ID', 422);
        }
        if ($autoReply && ($delta >= 0 || $changeType !== CommissionLedger::TYPE_WITHDRAW_PAYOUT)) {
            throw new ApiException('仅提现打款扣除支持自动回复工单', 422);
        }
        if ($autoReply && $replyTicketId !== null && !Ticket::whereKey($replyTicketId)->where('user_id', $user->id)->exists()) {
            throw new ApiException('自动回复目标工单不存在或不属于当前用户', 422);
        }

        // A legacy negative balance may be echoed unchanged while saving unrelated fields.
        if ($delta === 0 && $changeType === null) {
            return [];
        }
        if ($delta === 0) {
            throw new ApiException('佣金余额未发生变化，无法登记该佣金操作', 422);
        }
        if ($target < 0 || $target > self::MAX_CENTS) {
            throw new ApiException('佣金余额须在 0 至 21,474,836.47 元之间', 422);
        }

        $method = $this->optionText($options, 'commission_withdraw_method');
        $userNote = $this->optionText($options, 'commission_user_note');
        $adminNote = $this->optionText($options, 'commission_admin_note');
        if ($delta < 0) {
            if ($changeType === CommissionLedger::TYPE_ADMIN_ADD) {
                throw new ApiException('佣金减少不可选择增加类型', 422);
            }
            if ($changeType === CommissionLedger::TYPE_WITHDRAW_PAYOUT && $method === null) {
                throw new ApiException('提现打款扣除必须选择或填写提现方式', 422);
            }
            if ($changeType === CommissionLedger::TYPE_ADMIN_DEDUCT && $userNote === null && $adminNote === null) {
                throw new ApiException('手动扣除佣金请填写用户可见说明或内部备注', 422);
            }
            $type = $changeType ?? CommissionLedger::TYPE_ADMIN_DEDUCT;
            $modern = $changeType !== null;
        } else {
            if (in_array($changeType, [CommissionLedger::TYPE_WITHDRAW_PAYOUT, CommissionLedger::TYPE_ADMIN_DEDUCT], true)) {
                throw new ApiException('佣金增加不可选择扣除类型', 422);
            }
            $type = CommissionLedger::TYPE_ADMIN_ADD;
            $modern = $options !== [];
        }

        $ticketId = $this->optionInt($options, 'commission_ticket_id');
        if ($ticketId !== null && !Ticket::whereKey($ticketId)->where('user_id', $user->id)->exists()) {
            throw new ApiException('关联工单不存在或不属于当前用户', 422);
        }

        $account = $this->optionText($options, 'commission_withdraw_account');
        if ($type === CommissionLedger::TYPE_WITHDRAW_PAYOUT && $userNote === null) {
            $userNote = $this->defaultPayoutUserNote(-$delta, $method, $account);
        }

        return [
            'type' => $type,
            'source' => $modern ? CommissionLedger::SOURCE_ADMIN_USER_UPDATE : CommissionLedger::SOURCE_LEGACY_USER_UPDATE,
            'ticket_id' => $ticketId,
            'withdraw_method' => $method,
            'withdraw_account' => $account,
            'user_note' => $userNote,
            'admin_note' => $adminNote,
        ];
    }

    private function defaultPayoutUserNote(int $amount, ?string $method, ?string $account): string
    {
        $method = AffiliateQueryService::cleanPayoutLine($method);
        $maskedAccount = AffiliateQueryService::maskPayoutWithdrawAccount($account);
        $note = '已打款 ' . number_format($amount / 100, 2, '.', '') . ' 元';
        if ($maskedAccount !== null) {
            $prefix = $note . '（' . ($method === '' ? '' : $method . ' · ') . '账号 ';
            $note = $prefix . $maskedAccount . '）';
            $available = 255 - mb_strlen($prefix . '）', 'UTF-8');
            if (mb_strlen($note, 'UTF-8') > 255 && $available >= 2) {
                $note = $prefix . mb_substr($maskedAccount, 0, $available - 1, 'UTF-8') . '…）';
            }
        } elseif ($method !== '') {
            $note .= '（' . $method . '）';
        }

        return mb_strlen($note, 'UTF-8') <= 255 ? $note : mb_substr($note, 0, 254, 'UTF-8') . '…';
    }

    public function recordUserTransfer(User $lockedUser, int $amountCents, int $beforeCents, int $afterCents): CommissionLedger
    {
        return $this->insert([
            'user_id' => $lockedUser->id,
            'type' => CommissionLedger::TYPE_TRANSFER_TO_BALANCE,
            'balance_account' => CommissionLedger::ACCOUNT_COMMISSION,
            'amount' => -$amountCents,
            'before_balance' => $beforeCents,
            'after_balance' => $afterCents,
            'source' => CommissionLedger::SOURCE_USER_TRANSFER,
        ]);
    }

    public function recordOrderCommissionCredit(User $lockedInviter, Order $order, int $amountCents, int $beforeCents, int $afterCents, int $level, string $balanceAccount, string $idempotencyKey): CommissionLedger
    {
        return $this->insert([
            'user_id' => $lockedInviter->id,
            'type' => CommissionLedger::TYPE_COMMISSION_CREDIT,
            'balance_account' => $balanceAccount,
            'amount' => $amountCents,
            'before_balance' => $beforeCents,
            'after_balance' => $afterCents,
            'source' => CommissionLedger::SOURCE_CRON_COMMISSION,
            'order_id' => $order->id,
            'trade_no' => $order->trade_no,
            'related_user_id' => $order->user_id,
            'distribution_level' => $level,
            'idempotency_key' => $idempotencyKey,
        ]);
    }

    private function insert(array $attributes): CommissionLedger
    {
        $entry = new CommissionLedger($attributes);
        if (!$entry->save()) {
            throw new RuntimeException('Failed to save commission ledger entry');
        }

        return $entry;
    }

    private function optionInt(array $options, string $field): ?int
    {
        return isset($options[$field]) ? (int) $options[$field] : null;
    }

    private function optionText(array $options, string $field): ?string
    {
        $value = trim($options[$field] ?? '');
        return $value === '' ? null : $value;
    }

    private function sortMaps(array $value): array
    {
        if (!array_is_list($value)) {
            ksort($value, SORT_STRING);
        }

        foreach ($value as &$item) {
            if (is_array($item)) {
                $item = $this->sortMaps($item);
            }
        }

        return $value;
    }
}
