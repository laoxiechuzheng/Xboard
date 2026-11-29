<?php

namespace App\Exceptions;

class CommissionConflictException extends ApiException
{
    private function __construct(string $message, private readonly array $conflict)
    {
        parent::__construct($message, 409);
    }

    public static function balanceChanged(int $expected, int $current): self
    {
        return new self('该用户佣金余额已发生变化，请刷新确认最新余额后再提交', [
            'conflict_code' => 'commission_balance_changed',
            'expected_commission_balance' => $expected,
            'current_commission_balance' => $current,
            'current_commission_balance_yuan' => $current / 100,
        ]);
    }

    public static function idempotencyKeyConflict(): self
    {
        return new self('该幂等请求标识已被其他操作占用，请刷新页面后重试', [
            'conflict_code' => 'idempotency_key_conflict',
        ]);
    }

    public function payload(): array
    {
        return $this->conflict;
    }
}
