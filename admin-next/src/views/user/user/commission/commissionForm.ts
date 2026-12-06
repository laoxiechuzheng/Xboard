import type { CommissionContext, LedgerLite, PayoutDefaults, WithdrawCandidate } from '@/api/affiliate'
import type { CommissionUpdateResult } from '@/api/user'
import { fmtCents, maskWithdrawAccount } from '@/views/finance/affiliate/money'
import { formatTime } from '@/utils/format'

export const INT_MAX_CENTS = 2147483647
export type CommissionMode = 'none' | 'deduct' | 'add' | 'invalid_negative' | 'invalid_overflow' | 'invalid_baseline'
export type ContextState = 'idle' | 'loading' | 'ready' | 'error'
export type DeductType = 'withdraw_payout' | 'admin_deduct'
export type Conflict = { kind: 'balance'; expected: number; current: number } | { kind: 'idempotency' }

export interface PanelState {
  baselineCents: number | null
  currentYuan: number | null
  ctxState: ContextState
  conflict: Conflict | null
  type: DeductType
  selectedTicketId: number | null
  method: string
  account: string
  userNote: string
  adminNote: string
  key: string | null
  autoReplyTicket?: boolean
  replyTicketId?: number | null
}

export interface CommissionUpdateFields {
  commission_balance?: number
  commission_target_balance_cents?: number
  commission_expected_balance_cents?: number
  commission_change_type?: DeductType | 'admin_add'
  commission_ticket_id?: number
  commission_withdraw_method?: string
  commission_withdraw_account?: string
  commission_user_note?: string
  commission_admin_note?: string
  commission_idempotency_key?: string
  commission_auto_reply_ticket?: true
  commission_reply_ticket_id?: number
}

export const invalidMessages = {
  invalid_negative: '扣后佣金不能小于 ¥0.00',
  invalid_overflow: '佣金余额不能超过 ¥21,474,836.47',
  invalid_baseline: '该用户当前佣金为负（历史数据），暂不支持在此登记变更',
} as const

export function deriveMode(baselineCents: number | null, currentYuan: number | null): CommissionMode {
  if (baselineCents === null || currentYuan === null || !Number.isFinite(currentYuan)) return 'none'
  const current = Math.round(currentYuan * 100)
  if (current === baselineCents) return 'none'
  if (current < 0) return 'invalid_negative'
  if (current > INT_MAX_CENTS) return 'invalid_overflow'
  if (baselineCents < 0) return 'invalid_baseline'
  return current < baselineCents ? 'deduct' : 'add'
}

export function suggestDeductCents(ticket: WithdrawCandidate, baselineCents: number) {
  if (ticket.requested_amount === null) return null
  return Math.max(0, Math.min(baselineCents, ticket.requested_amount - ticket.settled_payout_amount))
}

export function quickDeductDisabledReason(ticket: WithdrawCandidate, baselineCents: number) {
  if (ticket.requested_amount !== null && ticket.requested_amount <= ticket.settled_payout_amount) {
    return '该工单申请金额已全部登记打款'
  }
  return baselineCents <= 0 ? '当前可用佣金余额不足，无法按此工单扣除' : ''
}

export const isActionable = (ticket: WithdrawCandidate) =>
  ticket.candidate_state === 'pending' || ticket.candidate_state === 'partially_settled'

export function orderedCandidates(ctx: CommissionContext | null): WithdrawCandidate[] {
  if (!ctx) return []
  const focused = ctx.focused_ticket
  if (!focused?.is_withdraw_ticket) return ctx.withdraw_tickets
  return [focused, ...ctx.withdraw_tickets.filter(({ ticket_id }) => ticket_id !== focused.ticket_id)]
}

export function pickInitialTicket(ctx: CommissionContext | null, preselectId: number | null, focusedId: number | null): number | null {
  if (preselectId !== null) return preselectId
  const focused = ctx?.focused_ticket
  if (focused?.is_withdraw_ticket && isActionable(focused) && (focusedId === null || focusedId === focused.ticket_id)) return focused.ticket_id
  const actionable = orderedCandidates(ctx).filter(isActionable)
  return actionable.length === 1 ? actionable[0].ticket_id : null
}

export const initialDeductType = (): DeductType => 'withdraw_payout'

const limits = [
  ['method', '提现方式', 64],
  ['account', '收款账号', 255],
  ['userNote', '用户可见说明', 255],
  ['adminNote', '管理员内部备注', 500],
] as const
export type CommissionField = typeof limits[number][0]

export function validateCommission(state: PanelState): { message: string; field?: CommissionField } {
  const mode = deriveMode(state.baselineCents, state.currentYuan)
  if (mode === 'none') return { message: '' }
  if (state.ctxState !== 'ready') return { message: '佣金信息未载入，无法登记佣金变动；请重试载入或恢复原值' }
  if (state.conflict) return { message: '佣金余额已被他人更新，请先“采用最新余额并重置”' }
  if (mode in invalidMessages) return { message: invalidMessages[mode as keyof typeof invalidMessages] }
  const withdrawal = mode === 'deduct' && state.type === 'withdraw_payout'
  if (withdrawal && !state.method.trim()) return { message: '请填写提现方式', field: 'method' }
  if (mode === 'deduct' && state.type === 'admin_deduct' && !state.userNote.trim() && !state.adminNote.trim()) {
    return { message: '手动扣除需至少填写用户可见说明或内部备注', field: 'userNote' }
  }
  for (const [field, label, max] of limits) {
    if (!withdrawal && (field === 'method' || field === 'account')) continue
    if ([...state[field].trim()].length > max) return { message: `${label}不能超过 ${max} 个字符`, field }
  }
  return { message: '' }
}

export const commissionBlocker = (state: PanelState) => validateCommission(state).message

export function intentFingerprint(state: PanelState): string {
  const mode = deriveMode(state.baselineCents, state.currentYuan)
  return JSON.stringify([
    Math.round((state.currentYuan ?? 0) * 100), state.baselineCents, mode === 'add' ? 'admin_add' : state.type,
    state.selectedTicketId, state.method.trim(), state.account.trim(), state.userNote.trim(), state.adminNote.trim(),
    state.autoReplyTicket ?? false, state.replyTicketId ?? null,
  ])
}

export function buildCommissionPayload(state: PanelState): CommissionUpdateFields {
  const mode = deriveMode(state.baselineCents, state.currentYuan)
  if (mode !== 'deduct' && mode !== 'add') return {}
  const target = Math.round(state.currentYuan! * 100)
  const changeType = mode === 'add' ? 'admin_add' : state.type
  const fields: CommissionUpdateFields = {
    commission_balance: target / 100,
    commission_target_balance_cents: target,
    commission_expected_balance_cents: state.baselineCents!,
    commission_change_type: changeType,
  }
  if (changeType === 'withdraw_payout') {
    if (state.selectedTicketId !== null) fields.commission_ticket_id = state.selectedTicketId
    fields.commission_withdraw_method = state.method.trim()
    if (state.account.trim()) fields.commission_withdraw_account = state.account.trim()
  }
  if (state.userNote.trim()) fields.commission_user_note = state.userNote.trim()
  if (state.adminNote.trim()) fields.commission_admin_note = state.adminNote.trim()
  if (state.key) fields.commission_idempotency_key = state.key
  return fields
}

export function parseCommissionConflict(error: unknown): Conflict | null {
  const e = error as { status?: number; body?: { data?: Record<string, unknown> } } | null
  if (e?.status !== 409) return null
  const data = e.body?.data
  if (data?.conflict_code === 'idempotency_key_conflict') return { kind: 'idempotency' }
  if (data?.conflict_code !== 'commission_balance_changed') return null
  const { expected_commission_balance: expected, current_commission_balance: current } = data
  return typeof expected === 'number' && typeof current === 'number' ? { kind: 'balance', expected, current } : null
}

export function duplicateWarning(recent: LedgerLite[], selectedTicketId: number | null, nowSec: number): string {
  const payouts = recent.filter((row) => row.type === 'withdraw_payout')
  const sameTicket = selectedTicketId !== null && payouts.find((row) => row.ticket_id === selectedTicketId)
  if (sameTicket) {
    const minutes = Math.max(0, Math.floor((nowSec - sameTicket.created_at) / 60))
    const when = minutes < 60 ? `${minutes} 分钟前` : minutes < 1440 ? `${Math.floor(minutes / 60)} 小时前` : formatTime(sameTicket.created_at, false)
    return `工单 #${selectedTicketId} 已于 ${when} 登记过打款 ${fmtCents(Math.abs(sameTicket.amount))}，请确认不是重复打款。`
  }
  const latest = payouts.find(({ created_at }) => created_at <= nowSec && created_at >= nowSec - 86400)
  return latest ? `24 小时内已登记过一笔提现打款 ${fmtCents(Math.abs(latest.amount))}，请确认不是重复打款。` : ''
}

export function appendPhrase(current: string, phrase: string): string {
  const existing = current.trim()
  if (!existing) return phrase
  return existing.includes(phrase) ? current : existing + '；' + phrase
}

export const yuanToCents = (value: number | null) => value === null ? null : Math.round(value * 100)
export function parseCommissionYuanCents(input: string): number | null {
  const text = input.trim()
  if (!/^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(text)) return null
  const cents = Math.round(Number(text) * 100)
  return Number.isSafeInteger(cents) ? cents : null
}
export const payoutTargetCents = (balance: number, amount: number) => balance - amount

export function initialPayoutPresentation(defaults?: PayoutDefaults) {
  if (defaults?.ticket_id == null) return 'hidden'
  if (defaults.reason === 'requested_amount_already_settled') return 'settled'
  if (defaults.reason === 'insufficient_commission_balance') return 'disabled'
  return defaults.should_auto_expand ? 'expanded' : 'collapsed'
}

export type ReplyTarget =
  | { kind: 'self' | 'none' }
  | { kind: 'closed'; ticket_id: number }
  | { kind: 'withdraw' | 'regular'; ticket_id: number; subject: string | null; shouldDefaultCheck: boolean }

export const canReply = (target: ReplyTarget): target is Extract<ReplyTarget, { kind: 'withdraw' | 'regular' }> =>
  target.kind === 'withdraw' || target.kind === 'regular'

export function resolveReplyTarget(ctx: CommissionContext | null, selected: WithdrawCandidate | undefined, manuallySelected: boolean, isSelf: boolean): ReplyTarget {
  if (isSelf) return { kind: 'self' }
  if (manuallySelected && !selected) return { kind: 'none' }
  if (manuallySelected && selected?.status === 1) return { kind: 'closed', ticket_id: selected.ticket_id }
  const openSelected = selected && (selected.status === 0 || (selected.status === null && isActionable(selected)))
  if (manuallySelected && openSelected) {
    return { kind: 'withdraw', ticket_id: selected.ticket_id, subject: selected.subject, shouldDefaultCheck: true }
  }
  const target = ctx?.default_reply_ticket
  if (target?.status === 0) {
    return { kind: target.is_withdraw_ticket ? 'withdraw' : 'regular', ticket_id: target.ticket_id,
      subject: target.subject, shouldDefaultCheck: target.should_default_check }
  }
  if (ctx?.default_reply_ticket === undefined && openSelected) {
    return { kind: 'withdraw', ticket_id: selected.ticket_id, subject: selected.subject, shouldDefaultCheck: true }
  }
  return { kind: 'none' }
}

// Match the ledger service's plain-text normalization before masking or counting code points.
const removeControls = (value: string) => value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
const singleLine = (value: string) => removeControls(value).replace(/\r\n|\r|\n/g, ' ').trim()
const plainText = (value: string) => value.replaceAll('<', '＜').replaceAll('>', '＞')

export function buildDefaultPayoutUserNote(payoutCents: number | null, method: string, account: string): string {
  const prefix = `已打款 ${payoutCents === null ? '{金额}' : (payoutCents / 100).toFixed(2)} 元`
  const cleanMethod = singleLine(method)
  let masked = maskWithdrawAccount(singleLine(account))
  const render = () => prefix + (cleanMethod || masked
    ? `（${[cleanMethod, masked && '账号 ' + masked].filter(Boolean).join(' · ')}）` : '')
  let result = render()
  if ([...result].length <= 255) return result
  if (masked !== null) {
    const avail = 255 - ([...result].length - [...masked].length)
    if (avail >= 2) {
      masked = [...masked].slice(0, avail - 1).join('') + '…'
      result = render()
    }
  }
  return [...result].length <= 255 ? result : [...result].slice(0, 254).join('') + '…'
}

export interface ReplyPreview {
  beforePlaceholders: string
  afterPlaceholders: string
}

export function buildPayoutReplyPreview({ email, method, account, payoutCents, baseline, selectedTicketId, replyTarget,
  requested, settled, userNote }: {
  email: string; method: string; account: string; payoutCents: number; baseline: number; selectedTicketId: number | null;
  replyTarget: ReplyTarget; requested: number | null; settled: number; userNote: string;
}): ReplyPreview {
  const afterBalance = payoutTargetCents(baseline, payoutCents)
  const cumulative = settled + payoutCents
  const partial = selectedTicketId !== null && canReply(replyTarget) && replyTarget.ticket_id === selectedTicketId
    && requested !== null && requested > 0 && cumulative < requested && afterBalance > 0
  const masked = maskWithdrawAccount(singleLine(account))
  const cleanLine = (value: string) => plainText(singleLine(value))
  const note = plainText(removeControls(userNote)).replace(/\r\n|\r/g, '\n').replace(/\n(?:[ \t]*\n){2,}/g, '\n\n').trim()
  const contact = '若尚未到账或对明细有疑问，请直接回复联系我们，感谢您的支持。'
  const close = '如确认收款无误，可随时关闭本工单；'
  const ending = partial
    ? `本笔为分批打款（本工单累计已打 ${fmtCents(cumulative)} / 申请 ${fmtCents(requested)}），当前账户剩余佣金 ${fmtCents(afterBalance)}，后续打款完成后会继续同步。`
    : (afterBalance > 0 ? `当前剩余佣金 ${fmtCents(afterBalance)} 已保留在您的账户中，可继续累计使用。` : '') + close
  return {
    beforePlaceholders: [
      `您好，您的佣金提现已完成${partial ? '部分' : ''}打款，本次打款与佣金变动明细如下：`, '',
      `用户账号：${cleanLine(email)}`, `提现方式：${cleanLine(method)}`,
      ...(masked === null ? [] : [`收款账号：${cleanLine(masked)}`]),
      `本次打款：${fmtCents(payoutCents)}`, `扣除前佣金：${fmtCents(baseline)}`, `扣除后佣金：${fmtCents(afterBalance)}`, '',
    ].join('\n'),
    afterPlaceholders: (note ? `\n打款说明：${note}` : '') + '\n\n' + ending + contact,
  }
}

export interface QuickPayoutState extends Omit<PanelState, 'currentYuan' | 'type' | 'baselineCents'> {
  baselineCents: number; payoutCents: number | null
}

export function payoutBlocker(state: QuickPayoutState, saving = false): { message: string; field?: CommissionField } {
  if (state.payoutCents === null) return { message: '请输入打款金额' }
  if (!Number.isSafeInteger(state.payoutCents) || state.payoutCents <= 0) return { message: '打款金额需大于 ¥0.00' }
  if (state.payoutCents > state.baselineCents) return { message: '超过当前佣金余额' }
  if (!state.method.trim()) return { message: '请填写提现方式', field: 'method' }
  if (saving) return { message: '正在保存用户资料…' }
  if (state.conflict) return { message: state.conflict.kind === 'balance' ? '请先采用最新余额' : '请重新生成提交标识' }
  if (state.selectedTicketId === null) return { message: '请选择提现工单' }
  return validateCommission(payoutPanelState(state))
}

export function payoutPanelState(state: QuickPayoutState): PanelState {
  return { ...state, type: 'withdraw_payout', currentYuan: payoutTargetCents(state.baselineCents, state.payoutCents ?? 0) / 100 }
}

export function buildQuickPayoutPayload(id: number, state: QuickPayoutState): { id: number } & CommissionUpdateFields {
  return { id, ...buildCommissionPayload(payoutPanelState(state)),
    ...(state.autoReplyTicket && state.replyTicketId != null
      ? { commission_auto_reply_ticket: true, commission_reply_ticket_id: state.replyTicketId } : {}),
  }
}

export function payoutFeedback(result: CommissionUpdateResult) {
  const reply = result.ticket_reply
  const amount = `已扣除 ${fmtCents(Math.abs(result.amount))}`
  if (result.idempotent_replay || reply.reason === 'idempotent_replay') return {
    tone: 'info', icon: 'repeat', text: '这是一次重复提交，服务器已返回首次扣款结果，未重复扣款或回复',
    toast: '该笔扣款此前已成功，未重复扣除',
  } as const
  if (reply.status === 'replied') return {
    tone: 'success', icon: 'success', text: `已自动回复工单 #${reply.ticket_id}` + (reply.ticket_subject ? `「${reply.ticket_subject}」` : ''),
    toast: reply.notify_warnings.length ? `${amount}，工单 #${reply.ticket_id} 已写入回复（站外推送/邮件通知降级，可忽略）`
      : `${amount}，并已自动回复工单 #${reply.ticket_id}`,
  } as const
  if (reply.status === 'failed') return {
    tone: 'warning', icon: 'warning', text: '扣款已生效，但自动回复工单失败，请前往工单手动回复（勿重复扣款）',
    toast: `${amount}，但自动回复工单失败，请前往工单手动回复`,
  } as const
  if (reply.reason === 'not_requested') return {
    tone: 'success', icon: 'success', text: '未勾选自动回复，工单未变更', toast: `${amount} 已记录在案`,
  } as const
  const explanations = {
    no_open_ticket: '用户当前无未关闭工单', ticket_closed: `工单 #${reply.ticket_id} 已在扣款前关闭`,
    ticket_not_found: `工单 #${reply.ticket_id} 已不存在`, self_operation_skipped: '编辑自己账号时跳过', missing_admin_id: '未识别管理员身份',
  }
  const reason = explanations[reply.reason as keyof typeof explanations] ?? '工单回复状态不可用'
  return { tone: 'info', icon: 'info', text: `未自动回复工单：${reason}`, toast: `${amount}；未自动回复工单（${reason}）` } as const
}
