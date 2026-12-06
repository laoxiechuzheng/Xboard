import test from 'node:test'
import assert from 'node:assert/strict'
import type { CommissionContext, LedgerLite, PayoutDefaults, WithdrawCandidate } from '@/api/affiliate'
import type { CommissionUpdateResult } from '@/api/user'
import {
  appendPhrase, buildCommissionPayload, commissionBlocker, deriveMode, duplicateWarning, intentFingerprint,
  buildDefaultPayoutUserNote, buildPayoutReplyPreview, buildQuickPayoutPayload, initialPayoutPresentation,
  parseCommissionConflict, parseCommissionYuanCents, payoutBlocker, payoutFeedback, payoutPanelState, payoutTargetCents, pickInitialTicket,
  quickDeductDisabledReason, resolveReplyTarget, suggestDeductCents, yuanToCents, type PanelState, type QuickPayoutState,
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
  latest_open_ticket: null, default_reply_ticket: null, payout_defaults: undefined,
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

const defaults: PayoutDefaults = {
  ticket_id: 456, withdraw_method: '支付宝', withdraw_account: '13812345678', withdraw_account_masked: '138****5678',
  remaining_requested_cents: 20000, suggested_payout_cents: 20000, clipped_by_balance: false,
  should_auto_expand: true, reason: 'single_actionable_withdraw_ticket',
}
const quick: QuickPayoutState = {
  ...state, baselineCents: 21438, payoutCents: 20000, userNote: '', adminNote: '', autoReplyTicket: true, replyTicketId: 456,
}

test('F-01: builds and truncates the default note by Unicode code point', () => {
  assert.equal(buildDefaultPayoutUserNote(20000, '支付宝', '13812345678'), '已打款 200.00 元（支付宝 · 账号 138****5678）')
  assert.equal(buildDefaultPayoutUserNote(1, '支付宝', ' '), '已打款 0.01 元（支付宝）')
  assert.equal(buildDefaultPayoutUserNote(123456, '', 'alice@example.com'), '已打款 1234.56 元（账号 al***e@example.com）')
  assert.equal(buildDefaultPayoutUserNote(20000, '', ''), '已打款 200.00 元')
  assert.equal(buildDefaultPayoutUserNote(null, '', 'ab'), '已打款 {金额} 元（账号 **）')
  assert.equal(buildDefaultPayoutUserNote(20000, 'USDT', 'TXYZ123456789ab'), '已打款 200.00 元（USDT · 账号 TXYZ****89ab）')
  assert.equal(buildDefaultPayoutUserNote(20000, '\x00 支付\r\n宝\r测试\n版 ', ' 1381\x7f2345678\n '),
    '已打款 200.00 元（支付 宝 测试 版 · 账号 138****5678）')
  const long = buildDefaultPayoutUserNote(20000, '支付宝', 'alice@' + '🚀'.repeat(300) + '.example.com')
  assert.equal([...long].length, 255)
  assert.match(long, /^已打款 200\.00 元（支付宝 · 账号 al\*\*\*e@🚀+…）$/u)
  const noRoom = buildDefaultPayoutUserNote(20000, '🚀'.repeat(300), 'alice@example.com')
  assert.equal(noRoom, [...('已打款 200.00 元（' + '🚀'.repeat(300))].slice(0, 254).join('') + '…')
})

test('F-02: computes quick and hand-entered deductions in integer cents', () => {
  assert.equal(payoutTargetCents(21438, 20000), 1438)
  assert.equal(payoutTargetCents(yuanToCents(0.3)!, yuanToCents(0.1)!), 20)
  assert.equal(parseCommissionYuanCents(' .30 '), 30)
  assert.equal(parseCommissionYuanCents('214.38'), 21438)
  for (const input of ['', '.', '1.001', '1e2', '-20', '9999999999999999999999999']) assert.equal(parseCommissionYuanCents(input), null)
  assert.equal(payoutBlocker(quick).message, '')
  assert.equal(payoutBlocker({ ...quick, payoutCents: 30000 }).message, '超过当前佣金余额')
  assert.equal(payoutBlocker({ ...quick, payoutCents: 0 }).message, '打款金额需大于 ¥0.00')
  const form = { commission_balance: 214.38 }
  assert.equal(buildQuickPayoutPayload(5, quick).commission_balance, 14.38)
  assert.equal(deriveMode(21438, form.commission_balance), 'none')
  assert.equal(form.commission_balance, 214.38)
  form.commission_balance = payoutTargetCents(21438, 20000) / 100
  assert.equal(deriveMode(21438, form.commission_balance), 'deduct')
})

test('F-03: pairs expansion and default reply with explicit selection and rolling compatibility', () => {
  const ctx = context([candidate])
  const ordinary = {
    ticket_id: 455, subject: '咨询', status: 0, reply_status: 1, level: 0, is_withdraw_ticket: false, source: null,
    created_at: 120, match_reason: 'latest_open_ticket', should_default_check: false,
  } as const
  assert.equal(initialPayoutPresentation(defaults), 'expanded')
  assert.deepEqual([defaults.withdraw_method, defaults.withdraw_account, defaults.suggested_payout_cents], ['支付宝', '13812345678', 20000])
  assert.equal(initialPayoutPresentation({ ...defaults, should_auto_expand: false, reason: 'requested_amount_already_settled' }), 'settled')
  assert.equal(initialPayoutPresentation(ctx.payout_defaults), 'hidden')
  assert.deepEqual(resolveReplyTarget({ ...ctx, default_reply_ticket: ordinary }, candidate, false, false),
    { kind: 'regular', ticket_id: 455, subject: '咨询', shouldDefaultCheck: false })
  assert.deepEqual(resolveReplyTarget({ ...ctx, default_reply_ticket: ordinary }, { ...candidate, status: 1 }, true, false),
    { kind: 'closed', ticket_id: 456 })
  const reply = resolveReplyTarget(ctx, candidate, true, false)
  assert.deepEqual(reply, { kind: 'withdraw', ticket_id: 456, subject: '提现', shouldDefaultCheck: true })
  const input = { email: 'alice@example.com', method: '支付宝', account: '13812345678', payoutCents: 20000, baseline: 21438,
    selectedTicketId: 456, replyTarget: reply, requested: 30000, settled: 1000, userNote: '\r\n请核对 <已到账>\x00' }
  const partial = buildPayoutReplyPreview(input)
  assert.match(partial.beforePlaceholders, /^您好，您的佣金提现已完成部分打款，本次打款与佣金变动明细如下：/)
  assert.match(partial.beforePlaceholders, /收款账号：138\*\*\*\*5678/)
  assert.match(partial.afterPlaceholders, /打款说明：请核对 ＜已到账＞\n\n本笔为分批打款（本工单累计已打 ¥210\.00 \/ 申请 ¥300\.00），当前账户剩余佣金 ¥14\.38/)
  for (const options of [{ selectedTicketId: null }, { selectedTicketId: 455 }, { requested: 21000 }, { requested: 0 }, { baseline: 20000 }]) {
    assert.match(buildPayoutReplyPreview({ ...input, ...options }).beforePlaceholders, /^您好，您的佣金提现已完成打款/)
  }
})

test('F-04: scopes quick payload and idempotency to the exact commission and reply intent', () => {
  const active = intentFingerprint(payoutPanelState(quick))
  const off = { ...quick, autoReplyTicket: false }
  assert.notEqual(active, intentFingerprint(payoutPanelState(off)))
  assert.notEqual(active, intentFingerprint(payoutPanelState({ ...quick, replyTicketId: 455 })))
  const payload = buildQuickPayoutPayload(5, quick)
  assert.deepEqual(payload, {
    id: 5, commission_balance: 14.38, commission_target_balance_cents: 1438, commission_expected_balance_cents: 21438,
    commission_change_type: 'withdraw_payout', commission_ticket_id: 456, commission_withdraw_method: '支付宝',
    commission_withdraw_account: '13812345678', commission_idempotency_key: 'demo-key',
    commission_auto_reply_ticket: true, commission_reply_ticket_id: 456,
  })
  const disabled = buildQuickPayoutPayload(5, { ...off, userNote: ' ' })
  for (const field of ['commission_auto_reply_ticket', 'commission_reply_ticket_id', 'commission_user_note', 'invite_user_email', 'email', 'plan_id']) {
    assert.equal(field in disabled, false)
  }
})

test('F-05: maps automatic reply outcomes and replays to their precise feedback', () => {
  const result: CommissionUpdateResult = {
    idempotent_replay: false, ledger_id: 1024, type: 'withdraw_payout', amount: -20000, before_balance: 21438,
    after_balance: 1438, ticket_id: 108, withdraw_method: '支付宝', withdraw_account_masked: '138****5678', user_note: null,
    user_note_auto_generated: false,
    ticket_reply: { requested: true, status: 'replied', reason: null, ticket_id: 108, ticket_subject: '测试提现', message_id: 1, notify_warnings: [] },
  }
  assert.equal(payoutFeedback(result).toast, '已扣除 ¥200.00，并已自动回复工单 #108')
  assert.equal(payoutFeedback({ ...result, ticket_reply: { ...result.ticket_reply, notify_warnings: ['hook_failed'] } }).toast,
    '已扣除 ¥200.00，工单 #108 已写入回复（站外推送/邮件通知降级，可忽略）')
  for (const [reason, tone, excerpt] of [
    ['not_requested', 'success', '未勾选自动回复'], ['idempotent_replay', 'info', '未重复扣款或回复'],
    ['ticket_closed', 'info', '工单 #108 已在扣款前关闭'], ['ticket_not_found', 'info', '工单 #108 已不存在'],
    ['no_open_ticket', 'info', '用户当前无未关闭工单'], ['self_operation_skipped', 'info', '编辑自己账号时跳过'],
    ['missing_admin_id', 'info', '未识别管理员身份'], ['reply_write_failed', 'warning', '勿重复扣款'],
  ] as const) {
    const feedback = payoutFeedback({ ...result, ticket_reply: { ...result.ticket_reply, reason, status: tone === 'warning' ? 'failed' : 'skipped' } })
    assert.equal(feedback.tone, tone)
    assert.ok(feedback.text.includes(excerpt))
  }
})
