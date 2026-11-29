<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\MySqlConnection;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    private const ATTRIBUTION_COLUMNS = ['register_invite_user_id', 'register_invite_code_id', 'register_invite_code'];

    private const INDEXES = [
        'v2_user' => [
            'idx_v2_user_invite_user_created' => ['invite_user_id', 'created_at', 'id'],
            'idx_v2_user_reg_inviter_code' => ['register_invite_user_id', 'register_invite_code'],
            'idx_v2_user_register_invite_code' => ['register_invite_code'],
        ],
        'v2_order' => [
            'idx_v2_order_invite_user_created' => ['invite_user_id', 'created_at', 'id'],
            'idx_v2_order_user_created' => ['user_id', 'created_at', 'id'],
            'idx_v2_order_invite_buyer_status' => ['invite_user_id', 'user_id', 'status'],
        ],
        'v2_commission_log' => [
            'idx_v2_commission_log_inviter_created' => ['invite_user_id', 'created_at', 'id'],
            'idx_v2_commission_log_trade_inviter' => ['trade_no', 'invite_user_id'],
        ],
        'v2_invite_code' => [
            'idx_v2_invite_code_code_status' => ['code', 'status'],
            'idx_v2_invite_code_user_status' => ['user_id', 'status'],
        ],
        'v2_ticket' => [
            'idx_v2_ticket_user_status_created' => ['user_id', 'status', 'created_at'],
        ],
    ];

    public function up(): void
    {
        foreach (self::INDEXES as $table => $indexes) {
            $columns = $this->attributionColumns($table, false);
            $missingIndexes = array_filter($indexes, fn (string $index) => !Schema::hasIndex($table, $index), ARRAY_FILTER_USE_KEY);
            if (!$columns && !$missingIndexes) {
                continue;
            }

            $this->alter($table, function (Blueprint $blueprint) use ($columns, $missingIndexes) {
                foreach ($columns as $column) {
                    if ($column === 'register_invite_code') {
                        $blueprint->string($column, 32)->nullable();
                    } else {
                        $blueprint->unsignedInteger($column)->nullable();
                    }
                }
                foreach ($missingIndexes as $index => $keys) {
                    $blueprint->index($keys, $index);
                }
            });
        }
    }

    public function down(): void
    {
        foreach (self::INDEXES as $table => $indexes) {
            $columns = $this->attributionColumns($table, true);
            $existingIndexes = array_filter(array_keys($indexes), fn (string $index) => Schema::hasIndex($table, $index));
            if (!$columns && !$existingIndexes) {
                continue;
            }

            $this->alter($table, function (Blueprint $blueprint) use ($columns, $existingIndexes) {
                foreach ($existingIndexes as $index) {
                    $blueprint->dropIndex($index);
                }
                if ($columns) {
                    $blueprint->dropColumn($columns);
                }
            });
        }
    }

    private function attributionColumns(string $table, bool $existing): array
    {
        if ($table !== 'v2_user') {
            return [];
        }

        return array_values(array_filter(self::ATTRIBUTION_COLUMNS, fn (string $column) => Schema::hasColumn($table, $column) === $existing));
    }

    private function alter(string $table, Closure $change): void
    {
        $connection = Schema::getConnection();
        if (!$connection instanceof MySqlConnection) {
            Schema::table($table, $change);
            return;
        }

        // Laravel compiles a separate ALTER per command, which can rebuild the MySQL 5.7 table repeatedly.
        if ($connection->getSchemaGrammar() === null) {
            $connection->useDefaultSchemaGrammar();
        }
        $prefix = 'alter table ' . $connection->getSchemaGrammar()->wrapTable($table) . ' ';
        $clauses = [];
        foreach ((new Blueprint($connection, $table, $change))->toSql() as $statement) {
            if (!str_starts_with($statement, $prefix)) {
                throw new LogicException('Unexpected schema statement for ' . $table);
            }
            $clauses[] = substr($statement, strlen($prefix));
        }
        if ($clauses) {
            $connection->statement($prefix . implode(', ', $clauses));
        }
    }
};
