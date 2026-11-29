import test from 'node:test'
import assert from 'node:assert/strict'
import type { CommissionContext, LedgerLite, WithdrawCandidate } from '@/api/affiliate'
import {
  appendPhrase, buildCommissionPayload, commissionBlocker, deriveMode, duplicateWarning, intentFingerprint,
  parseCommissionConflict, pickInitialTicket, quickDeductDisabledReason, suggestDeductCents, type PanelState,
} from './commissionForm'

const candidate: WithdrawCandidate = {
  ticket_id: 456, subject: '提现', status: 0, source: 'structured', withdraw_method: '支付宝', withdraw_account: '13812345678',
  withdraw_account_masked: '138****5678', requested_amount: 20000, balance_snapshot: 25000,
  settled_payout_count: 0, settled_payout_amount: 0, candidate_state: 'pending', created_at: 100,
}
const state: PanelState = {
  baselineCents: 25000, currentYuan: 50, ctxState: 'ready', conflict: null, type: 'withdraw_payout',
  selectedTicketId: 456, method: ' 支付宝 ', account: ' 13812345678 ', userNote: ' 已打款 ', adminNote: ' 核对完成 ', key: 'demo-key',
}
const context = (tickets: WithdrawCandidate[], focus: CommissionContext['focused_ticket'] = null): CommissionContext => ({
  user: { id: 5, email: 'mock@example.com', commission_balance: 25000, commission_balance_yuan: 250, invite_user_id: null, invite_user_email: null },
  site_config: { withdraw_close: false, withdraw_methods: ['支付宝'], withdraw_limit_yuan: 200, withdraw_limit_cents: 20000, currency: 'CNY', currency_symbol: '¥' },
  focused_ticket: focus, withdraw_tickets: tickets, recent_ledger: [],
})

test('derives commission modes including historical negative and decimal values', () => {
  for (const [baseline, current, expected] of [
    [25000, 250, 'none'], [25000, 50, 'deduct'], [25000, 300, 'add'], [null, 50, 'none'],
    [25000, null, 'none'], [25000, Infinity, 'none'], [25000, -1, 'invalid_negative'],
    [25000, 21474836.48, 'invalid_overflow'], [-100, -1, 'none'], [-100, 0, 'invalid_baseline'], [1234, 12.34, 'none'],
  ] as const) assert.equal(deriveMode(baseline, current), expected)
})

test('suggests only outstanding cents, capped by the available balance', () => {
  assert.equal(suggestDeductCents(candidate, 25000), 20000)
  assert.equal(suggestDeductCents({ ...candidate, candidate_state: 'partially_settled', settled_payout_amount: 3000 }, 25000), 17000)
  assert.equal(suggestDeductCents(candidate, 10000), 10000)
  assert.equal(suggestDeductCents({ ...candidate, settled_payout_amount: 20000 }, 25000), 0)
  assert.equal(suggestDeductCents({ ...candidate, requested_amount: null }, 25000), null)
})

test('explains whether a ticket is paid in full or the user has no available commission', () => {
  const settled = { ...candidate, settled_payout_amount: 20000 }
  const unknownAmount = { ...candidate, requested_amount: null }
  assert.equal(quickDeductDisabledReason(settled, 25000), '该工单申请金额已全部登记打款')
  assert.equal(quickDeductDisabledReason(settled, 0), '该工单申请金额已全部登记打款')
  for (const balance of [0, -100]) {
    assert.equal(quickDeductDisabledReason(candidate, balance), '当前可用佣金余额不足，无法按此工单扣除')
    assert.equal(quickDeductDisabledReason(unknownAmount, balance), '当前可用佣金余额不足，无法按此工单扣除')
  }
  assert.equal(quickDeductDisabledReason(candidate, 100), '')
  assert.equal(quickDeductDisabledReason(unknownAmount, 100), '')
})

test('chooses explicit ticket, actionable focused ticket, or sole actionable candidate in order', () => {
  const another = { ...candidate, ticket_id: 401 }
  const ctx = context([candidate, another], { ...candidate, is_withdraw_ticket: true })
  assert.equal(pickInitialTicket(ctx, 401, 456), 401)
  assert.equal(pickInitialTicket(ctx, null, 456), 456)
  assert.equal(pickInitialTicket(context([candidate, { ...another, candidate_state: 'settled' }]), null, null), 456)
  assert.equal(pickInitialTicket(context([candidate, another]), null, null), null)
  assert.equal(pickInitialTicket(null, null, null), null)
})

test('orders context, conflict, balance, required fields and Unicode length blockers', () => {
  const conflict = { kind: 'balance', expected: 25000, current: 20000 } as const
  const cases: [Partial<PanelState>, string][] = [
    [{ currentYuan: 250, ctxState: 'loading', conflict }, ''],
    [{ ctxState: 'error', conflict, currentYuan: -1 }, '佣金信息未载入，无法登记佣金变动；请重试载入或恢复原值'],
    [{ conflict, currentYuan: -1 }, '佣金余额已被他人更新，请先“采用最新余额并重置”'],
    [{ currentYuan: -1, method: '' }, '扣后佣金不能小于 ¥0.00'],
    [{ currentYuan: 21474836.48 }, '佣金余额不能超过 ¥21,474,836.47'],
    [{ baselineCents: -100, currentYuan: 0 }, '该用户当前佣金为负（历史数据），暂不支持在此登记变更'],
    [{ method: '  ', account: 'a'.repeat(256) }, '请填写提现方式'],
    [{ type: 'admin_deduct', userNote: '', adminNote: ' ' }, '手动扣除需至少填写用户可见说明或内部备注'],
    [{ method: '🚀'.repeat(65) }, '提现方式不能超过 64 个字符'],
    [{ account: 'x'.repeat(256) }, '收款账号不能超过 255 个字符'],
    [{ userNote: 'x'.repeat(256) }, '用户可见说明不能超过 255 个字符'],
    [{ adminNote: 'x'.repeat(501) }, '管理员内部备注不能超过 500 个字符'],
    [{ method: '🚀'.repeat(64), account: '中'.repeat(255) }, ''],
  ]
  for (const [overrides, expected] of cases) assert.equal(commissionBlocker({ ...state, ...overrides }), expected)
})

test('builds exact yuan and cents with type-scoped fields and trimmed notes', () => {
  const payout = buildCommissionPayload(state)
  assert.deepEqual(payout, {
    commission_balance: 50, commission_target_balance_cents: 5000, commission_expected_balance_cents: 25000,
    commission_change_type: 'withdraw_payout', commission_ticket_id: 456, commission_withdraw_method: '支付宝',
    commission_withdraw_account: '13812345678', commission_user_note: '已打款', commission_admin_note: '核对完成', commission_idempotency_key: 'demo-key',
  })
  for (const override of [{ type: 'admin_deduct' }, { currentYuan: 250.03 }] as const) {
    const payload = buildCommissionPayload({ ...state, ...override, adminNote: ' ', userNote: '事由' })
    assert.equal(payload.commission_change_type, 'type' in override ? 'admin_deduct' : 'admin_add')
    for (const field of ['commission_ticket_id', 'commission_withdraw_method', 'commission_withdraw_account', 'commission_admin_note'])
      assert.equal(field in payload, false)
    assert.equal(Math.round(payload.commission_balance! * 100), payload.commission_target_balance_cents)
  }
  assert.deepEqual(buildCommissionPayload({ ...state, currentYuan: 250 }), {})
  const noAccount = buildCommissionPayload({ ...state, account: '  ', selectedTicketId: null, key: null, userNote: '' })
  assert.equal('commission_withdraw_account' in noAccount || 'commission_ticket_id' in noAccount || 'commission_user_note' in noAccount || 'commission_idempotency_key' in noAccount, false)
})

test('changes the intent fingerprint for every edited field, ignoring surrounding space', () => {
  for (const change of [
    { currentYuan: 51 }, { baselineCents: 25001 }, { type: 'admin_deduct' }, { selectedTicketId: 401 },
    { method: 'USDT' }, { account: '7890' }, { userNote: '另一笔' }, { adminNote: '另一笔' },
  ] as const) assert.notEqual(intentFingerprint(state), intentFingerprint({ ...state, ...change }))
  assert.equal(intentFingerprint(state), intentFingerprint({ ...state, adminNote: '核对完成', key: 'different' }))
})

test('parses the two standardized 409 responses', () => {
  const balance = { status: 409, body: { data: { conflict_code: 'commission_balance_changed', expected_commission_balance: 25000, current_commission_balance: 12345 } } }
  assert.deepEqual(parseCommissionConflict(balance), { kind: 'balance', expected: 25000, current: 12345 })
  assert.deepEqual(parseCommissionConflict({ status: 409, body: { data: { conflict_code: 'idempotency_key_conflict' } } }), { kind: 'idempotency' })
  assert.equal(parseCommissionConflict({ ...balance, status: 422 }), null)
  assert.equal(parseCommissionConflict({ status: 409, body: { data: {} } }), null)
})

test('warns about the same ticket before mentioning another recent withdrawal', () => {
  const row: LedgerLite = {
    id: 1, type: 'withdraw_payout', balance_account: 'commission_balance', amount: -5000, before_balance: 25000, after_balance: 20000,
    ticket_id: 456, withdraw_method: '支付宝', withdraw_account_masked: null, user_note: null, admin_note: null, admin_email: null, created_at: 100000,
  }
  const recent = { ...row, id: 2, ticket_id: 401, amount: -1500, created_at: 199998 }
  assert.match(duplicateWarning([recent, row], 456, 200000), /工单 #456.*¥50.00/)
  assert.match(duplicateWarning([recent, row], 789, 200000), /24 小时内.*¥15.00/)
  assert.equal(duplicateWarning([row], null, 200000), '')
})

test('keeps short phrases unique and uses the Chinese separator', () => {
  assert.equal(appendPhrase(' ', '提现已打款'), '提现已打款')
  assert.equal(appendPhrase('核对', '提现已打款'), '核对；提现已打款')
  assert.equal(appendPhrase('提现已打款；核对', '提现已打款'), '提现已打款；核对')
})
