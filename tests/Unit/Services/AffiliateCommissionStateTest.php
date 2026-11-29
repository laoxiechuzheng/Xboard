<?php

namespace Tests\Unit\Services;

use App\Exceptions\ApiException;
use App\Services\AffiliateQueryService;
use App\Services\CommissionLedgerService;
use Illuminate\Database\MySqlConnection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use PDO;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AffiliateCommissionStateTest extends TestCase
{
    use RefreshDatabase;

    public static function states(): array
    {
        return [
            'positive log overrides cancellation' => [2, 3, 0, null, true, 'confirmed'],
            'cancelled overrides invalid' => [2, 3, 0, 10, false, 'order_cancelled'],
            'null order status behaves as unpaid' => [null, 1, 95, 10, false, 'order_unpaid'],
            'invalid overrides lack of commission' => [3, 3, null, null, false, 'invalid'],
            'commission balance is null' => [3, null, null, 10, false, 'no_commission'],
            'commission status is unknown' => [3, 9, 95, 10, false, 'no_commission'],
            'order status is unknown' => [9, 1, 95, 10, false, 'no_commission'],
            'order has no inviter' => [3, 1, 95, null, false, 'no_commission'],
            'negative commission has no eligibility' => [3, 1, -1, 10, false, 'no_commission'],
            'paying overrides discounted' => [4, 1, 95, 10, false, 'paying'],
            'settled with no positive logs' => [3, 2, 95, 10, false, 'settled_zero'],
            'discounted and unconfirmed' => [4, 0, 95, 10, false, 'order_discounted'],
            'processing with null commission status' => [1, null, 95, 10, false, 'pending_confirm'],
            'completed and unconfirmed' => [3, 0, 95, 10, false, 'pending_confirm'],
        ];
    }

    #[DataProvider('states')]
    public function test_state_derivation_and_sql_are_equivalent(?int $status, ?int $commissionStatus, ?int $balance, ?int $inviter, bool $hasLog, string $expected): void
    {
        $order = (object) ['status' => $status, 'commission_status' => $commissionStatus, 'commission_balance' => $balance, 'invite_user_id' => $inviter];
        $service = app(AffiliateQueryService::class);

        $this->assertSame($expected, $service->commissionState($order, $hasLog));
        $sql = $service->commissionStateSql('o', 'o.has_log = 1');
        $row = DB::selectOne("SELECT $sql AS commission_state FROM (SELECT ? AS status, ? AS commission_status, ? AS commission_balance, ? AS invite_user_id, ? AS has_log) o", [
            $status, $commissionStatus, $balance, $inviter, (int) $hasLog,
        ]);
        $this->assertSame($expected, $row->commission_state);
    }

    public function test_direct_share_uses_half_up_and_null_distribution_percent_defaults_to_zero(): void
    {
        $service = app(AffiliateQueryService::class);
        admin_setting(['commission_distribution_enable' => 1, 'commission_distribution_l1' => 70]);
        $this->assertSame(67, $service->calcDirectShare(95));
        $this->assertSame(0, $service->calcDirectShare(-95));

        admin_setting(['commission_distribution_l1' => null]);
        $this->assertSame(0, $service->calcDirectShare(95));
        admin_setting(['commission_distribution_l1' => 150]);
        $this->assertSame(95, $service->calcDirectShare(95));
        admin_setting(['commission_distribution_enable' => 0]);
        $this->assertSame(95, $service->calcDirectShare(95));
    }

    public static function amounts(): array
    {
        return [
            'decimal' => ['19.99', false, 1999],
            'small scientific' => ['1.0E-5', false, 0],
            'positive scientific' => ['+1.2345e+1', false, 1235],
            'leading dot' => ['.5', false, 50],
            'trailing dot' => ['100.', false, 10000],
            'positive float' => [1.005, false, 101],
            'float exponent' => [1.0e-5, false, 0],
            'maximum rounds down' => ['21474836.4749', false, 2147483647],
            'minimum signed' => ['-21474836.48', true, -2147483648],
            'negative half-up' => ['-0.005', true, -1],
            'extreme negative exponent is zero' => ['1e-999999999999999999999', false, 0],
            'all zero digits with an extreme exponent' => ['-0.0000e+99999999999999999999', true, 0],
        ];
    }

    #[DataProvider('amounts')]
    public function test_amounts_are_converted_to_exact_int_cents(int|float|string $value, bool $allowNegative, int $expected): void
    {
        $this->assertSame($expected, CommissionLedgerService::yuanToCents($value, $allowNegative));
    }

    public static function invalidAmounts(): array
    {
        return [
            ['21474836.475', false], ['-21474836.485', true], [-1, false],
            [NAN, false], [INF, false], [-INF, true], ['NaN', false],
            ['1e999999999999999999', false], ['1.2.3', false], [' ', false],
        ];
    }

    #[DataProvider('invalidAmounts')]
    public function test_invalid_or_out_of_range_amounts_are_rejected(int|float|string $value, bool $allowNegative): void
    {
        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        CommissionLedgerService::yuanToCents($value, $allowNegative);
    }

    public function test_masking_uses_character_lengths_and_escapes_literal_search_tokens(): void
    {
        $service = app(AffiliateQueryService::class);
        foreach ([
            [null, null], [' ', null], ['a@x.com', '*@x.com'], ['ab@x.com', 'a*@x.com'],
            ['bob@x.com', 'b**@x.com'], ['john@x.com', 'j**n@x.com'],
            ['alice.smith@gmail.com', 'al***h@gmail.com'], ['甲乙丙丁戊@x.com', '甲乙***戊@x.com'],
            ['alice', 'al***e'], ['first@last@x.com', 'fi***t@x.com'],
        ] as [$input, $masked]) {
            $this->assertSame($masked, $service->maskEmail($input));
        }
        foreach ([
            ['', null], ['甲乙', '**'], ['甲乙丙丁', '甲**丁'], ['123456', '12****6'],
            [' 13812345678 ', '138****5678'], ['TQn9Y2khKcbLSE', 'TQn9****bLSE'], ['ab@x.com', 'a*@x.com'],
        ] as [$input, $masked]) {
            $this->assertSame($masked, $service->maskWithdrawAccount($input));
        }
        $this->assertSame('a\\%\\_\\\\b', $service->likeEscape('a%_\\b'));
    }

    public function test_mysql_additive_migration_compiles_one_prefixed_alter_per_table_and_none_when_present(): void
    {
        $connection = new MySqlConnection(new PDO('sqlite::memory:'), 'affiliate_qa', 'qa_');
        $migration = require database_path('migrations/2026_11_29_000003_add_invite_attribution_and_affiliate_indexes.php');

        $present = false;
        Schema::shouldReceive('getConnection')->andReturn($connection);
        Schema::shouldReceive('hasColumn')->andReturnUsing(function () use (&$present) { return $present; });
        Schema::shouldReceive('hasIndex')->andReturnUsing(function () use (&$present) { return $present; });
        $statements = array_column($connection->pretend(fn () => $migration->up()), 'query');
        $this->assertCount(5, $statements);
        $this->assertStringStartsWith('alter table `qa_v2_user` add ', $statements[0]);
        $this->assertStringContainsString('add `register_invite_code` varchar(32) null', $statements[0]);
        $this->assertStringContainsString('add index `idx_v2_user_reg_inviter_code`(`register_invite_user_id`, `register_invite_code`)', $statements[0]);
        foreach ($statements as $statement) {
            $this->assertSame(1, substr_count($statement, 'alter table '));
            $this->assertStringNotContainsString('algorithm=instant', $statement);
        }

        $present = true;
        $this->assertSame([], $connection->pretend(fn () => $migration->up()));
    }

    public function test_sqlite_attribution_migration_adds_and_removes_only_its_own_fields_and_indexes(): void
    {
        $migration = require database_path('migrations/2026_11_29_000003_add_invite_attribution_and_affiliate_indexes.php');
        $migration->up();
        $this->assertTrue(Schema::hasIndex('v2_order', 'idx_v2_order_invite_buyer_status'));
        $this->assertTrue(Schema::hasColumn('v2_user', 'register_invite_code'));

        $migration->down();
        $migration->down();
        $this->assertFalse(Schema::hasColumn('v2_user', 'register_invite_code'));
        $this->assertFalse(Schema::hasIndex('v2_order', 'idx_v2_order_invite_buyer_status'));
        $this->assertTrue(Schema::hasColumn('v2_user', 'invite_user_id'));
        $this->assertTrue(Schema::hasIndex('v2_order', 'trade_no'));

        $migration->up();
        $migration->up();
        $this->assertTrue(Schema::hasIndex('v2_user', 'idx_v2_user_reg_inviter_code'));
    }
}
