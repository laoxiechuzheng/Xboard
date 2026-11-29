import type { CommissionContext, LedgerLite, WithdrawCandidate } from '@/api/affiliate'
import { fmtCents } from '@/views/finance/affiliate/money'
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
