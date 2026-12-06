<?php

namespace App\Http\Requests\Admin;

use App\Services\Plugin\HookManager;
use Illuminate\Foundation\Http\FormRequest;

class UserUpdate extends FormRequest
{
    public const COMMISSION_FIELDS = [
        'commission_target_balance_cents',
        'commission_expected_balance_cents',
        'commission_change_type',
        'commission_ticket_id',
        'commission_withdraw_method',
        'commission_withdraw_account',
        'commission_user_note',
        'commission_admin_note',
        'commission_idempotency_key',
        'commission_auto_reply_ticket',
        'commission_reply_ticket_id',
    ];

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        $rules = [
            'id' => 'required|integer',
            'email' => 'email:strict',
            'password' => 'nullable|min:8',
            'transfer_enable' => 'numeric',
            'expired_at' => 'nullable|integer',
            'banned' => 'bool',
            'plan_id' => 'nullable|integer',
            'commission_rate' => 'nullable|integer|min:0|max:100',
            'discount' => 'nullable|integer|min:0|max:100',
            'is_admin' => 'boolean',
            'is_staff' => 'boolean',
            'u' => 'integer',
            'd' => 'integer',
            'balance' => 'numeric',
            'commission_type' => 'integer',
            'commission_balance' => 'numeric',
            'commission_target_balance_cents' => 'nullable|integer|min:0|max:2147483647',
            'commission_expected_balance_cents' => 'nullable|integer|min:0|max:2147483647',
            'commission_change_type' => 'nullable|string|in:withdraw_payout,admin_deduct,admin_add',
            'commission_ticket_id' => 'nullable|integer|min:1',
            'commission_withdraw_method' => 'nullable|string|max:64',
            'commission_withdraw_account' => 'nullable|string|max:255',
            'commission_user_note' => 'nullable|string|max:255',
            'commission_admin_note' => 'nullable|string|max:500',
            'commission_idempotency_key' => 'nullable|string|max:128',
            'commission_auto_reply_ticket' => 'nullable|boolean',
            'commission_reply_ticket_id' => 'nullable|integer|min:1',
            'remarks' => 'nullable',
            'speed_limit' => 'nullable|integer',
            'device_limit' => 'nullable|integer',
            // 流量周期（docs/traffic-cycle/DESIGN.md §3.6）
            'cycle_mode' => 'nullable|in:keep,restart',
            'cycle_quota_scope' => 'nullable|in:cycle,standing',
            'cycle_ends_at' => 'nullable|integer|min:0',
            'cycle_note' => 'nullable|string|max:120'
        ];

        return HookManager::filter('admin.user.update.rules', $rules, $this);
    }

    public function messages()
    {
        $messages = [
            'email.required' => '邮箱不能为空',
            'email.email' => '邮箱格式不正确',
            'transfer_enable.numeric' => '流量格式不正确',
            'expired_at.integer' => '到期时间格式不正确',
            'banned.in' => '是否封禁格式不正确',
            'is_admin.required' => '是否管理员不能为空',
            'is_admin.in' => '是否管理员格式不正确',
            'is_staff.required' => '是否员工不能为空',
            'is_staff.in' => '是否员工格式不正确',
            'plan_id.integer' => '订阅计划格式不正确',
            'commission_rate.integer' => '推荐返利比例格式不正确',
            'commission_rate.nullable' => '推荐返利比例格式不正确',
            'commission_rate.min' => '推荐返利比例最小为0',
            'commission_rate.max' => '推荐返利比例最大为100',
            'discount.integer' => '专属折扣比例格式不正确',
            'discount.nullable' => '专属折扣比例格式不正确',
            'discount.min' => '专属折扣比例最小为0',
            'discount.max' => '专属折扣比例最大为100',
            'u.integer' => '上行流量格式不正确',
            'd.integer' => '下行流量格式不正确',
            'balance.numeric' => '余额格式不正确',
            'commission_balance.numeric' => '佣金格式不正确',
            'commission_auto_reply_ticket.boolean' => '自动回复工单开关格式不正确',
            'commission_reply_ticket_id.integer' => '自动回复工单ID格式不正确',
            'commission_reply_ticket_id.min' => '自动回复工单ID格式不正确',
            'password.min' => '密码长度最小8位',
            'speed_limit.integer' => '限速格式不正确',
            'device_limit.integer' => '设备数量格式不正确',
            'cycle_mode.in' => '周期处理方式只能是 keep 或 restart',
            'cycle_quota_scope.in' => '流量生效范围只能是 cycle 或 standing',
            'cycle_ends_at.integer' => '周期结束时间格式不正确',
            'cycle_ends_at.min' => '周期结束时间格式不正确',
            'cycle_note.max' => '周期备注最多 120 个字'
        ];

        return HookManager::filter('admin.user.update.messages', $messages, $this);
    }
}
