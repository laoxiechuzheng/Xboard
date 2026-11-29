<?php

namespace App\Http\Controllers\V2\Admin;

use App\Http\Controllers\Controller;
use App\Models\CommissionLedger;
use App\Services\AffiliateQueryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AffiliateController extends Controller
{
    private const INVITER = ['invite_user_id' => 'nullable|integer|min:1', 'invite_user_email' => 'nullable|string|max:191'];
    private const USER = ['user_id' => 'nullable|integer|min:1', 'user_email' => 'nullable|string|max:191'];

    public function __construct(private readonly AffiliateQueryService $affiliate)
    {
    }

    public function invites(Request $request): JsonResponse
    {
        $filters = $this->filters($request, self::INVITER + self::USER + [
            'invite_code' => 'nullable|string|max:32',
            'attribution_source' => 'nullable|string|in:all,invite_code,reassigned,legacy_unknown,unassigned',
            'has_order' => 'nullable|string|in:all,yes,no',
        ]);

        return $this->success($this->affiliate->adminInvites($filters));
    }

    public function orders(Request $request): JsonResponse
    {
        $filters = $this->filters($request, self::INVITER + self::USER + [
            'trade_no' => 'nullable|string|max:36',
            'order_status' => 'nullable|integer|in:0,1,2,3,4',
            'commission_state' => ['nullable', 'string', Rule::in(['all', ...AffiliateQueryService::COMMISSION_STATES])],
            'only_invited' => 'nullable|boolean',
        ]);

        return $this->success($this->affiliate->adminOrders($filters));
    }

    public function ledger(Request $request): JsonResponse
    {
        $filters = $this->filters($request, self::USER + [
            'admin_id' => 'nullable|integer|min:1',
            'admin_email' => 'nullable|string|max:191',
            'category' => 'nullable|string|in:all,withdrawals,deductions,admin_ops,credits',
            'type' => ['nullable', 'string', Rule::in(CommissionLedger::TYPES)],
            'balance_account' => 'nullable|string|in:all,commission_balance,balance',
            'ticket_id' => 'nullable|integer|min:1',
            'trade_no' => 'nullable|string|max:36',
            'withdraw_method' => 'nullable|string|max:64',
            'keyword' => 'nullable|string|max:100',
        ]);

        return $this->success($this->affiliate->adminLedger($filters));
    }

    public function commissionContext(Request $request): JsonResponse
    {
        $filters = $request->validate(['user_id' => 'required|integer|min:1', 'ticket_id' => 'nullable|integer|min:1']);

        return $this->success($this->affiliate->commissionContext(
            (int) $filters['user_id'], isset($filters['ticket_id']) ? (int) $filters['ticket_id'] : null,
        ));
    }

    private function filters(Request $request, array $rules): array
    {
        foreach (['user', 'invite_user', 'admin'] as $scope) {
            if ($request->filled($scope . '_id')) {
                unset($rules[$scope . '_email']);
            }
        }

        return $request->validate($rules + [
            'current' => 'nullable|integer|min:1',
            'pageSize' => 'nullable|integer|min:1|max:100',
            'page_size' => 'nullable|integer|min:1|max:100',
            'start_at' => 'nullable|integer|min:0',
            'end_at' => ['nullable', 'integer', 'min:0', Rule::when($request->filled('start_at'), 'gte:start_at')],
        ]);
    }
}
