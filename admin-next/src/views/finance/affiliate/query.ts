import type { LocationQuery } from 'vue-router'
import type { AttributionSource, BalanceAccount, CommissionState, LedgerType } from '@/api/affiliate'
import type { PageQuery } from '@/composables/usePagedTable'
import { attributionLabels, commissionLabels, ledgerLabels } from './labels'

export type AffiliateTab = 'invites' | 'orders' | 'ledger'
export type IdentityKey = 'invite_user_id' | 'user_id' | 'admin_id'
export type LedgerCategory = 'withdrawals' | 'deductions' | 'admin_ops' | 'credits'

interface DateFilter {
  start_at?: number
  end_at?: number
}

export interface InvitesFilter extends DateFilter {
  invite_user_id?: number
  user_id?: number
  invite_code?: string
  attribution_source?: AttributionSource
  has_order?: 'yes' | 'no'
}

export interface OrdersFilter extends DateFilter {
  invite_user_id?: number
  user_id?: number
  trade_no?: string
  order_status?: number
  commission_state?: CommissionState
  only_invited?: false
}

export interface LedgerFilter extends DateFilter {
  user_id?: number
  admin_id?: number
  category?: LedgerCategory
  type?: LedgerType
  balance_account?: BalanceAccount
  withdraw_method?: string
  ticket_id?: number
  keyword?: string
}

export interface TabFilters {
  invites: InvitesFilter
  orders: OrdersFilter
  ledger: LedgerFilter
}

export const tabs = ['invites', 'orders', 'ledger'] as const
const identityEmails = { invite_user_id: 'invite_user_email', user_id: 'user_email', admin_id: 'admin_email' } as const
export const identityKeys: Record<AffiliateTab, IdentityKey[]> = {
  invites: ['invite_user_id', 'user_id'],
  orders: ['invite_user_id', 'user_id'],
  ledger: ['user_id', 'admin_id'],
}

const atom = (v: LocationQuery[string]) => typeof v === 'string' ? v : undefined
const string = (v: LocationQuery[string], limit: number) => {
  const value = atom(v)?.trim()
  return value && [...value].length <= limit ? value : undefined
}
const integer = (v: LocationQuery[string], min: number) => {
  const raw = atom(v)
  const n = Number(raw)
  return raw && /^\d+$/.test(raw) && Number.isSafeInteger(n) && n >= min ? n : undefined
}
const has = <T extends string>(v: LocationQuery[string], keys: readonly T[]): T | undefined =>
  keys.find((key) => key === v)

export function parseIdentityInput(raw: string) {
  const value = raw.trim()
  if (/^\d{1,10}$/.test(value) && Number(value) > 0) return { kind: 'id', id: Number(value) } as const
  if (value.includes('@') && [...value].length <= 191) return { kind: 'email', email: value } as const
  return { kind: 'invalid' } as const
}

export function parseTabQuery(q: LocationQuery) {
  const tab = has(q.tab, tabs) ?? 'invites'
  const user_id = integer(q.user_id, 1)
  const invite_user_id = integer(q.invite_user_id, 1)
  const admin_id = integer(q.admin_id, 1)
  const start_at = integer(q.start_at, 0)
  const end = integer(q.end_at, 0)
  const end_at = end !== undefined && end >= (start_at ?? 0) ? end : undefined
  const dates = { start_at, end_at }
  const orderStatus = integer(q.order_status, 0)
  const invites: InvitesFilter = {
    user_id, invite_user_id, ...dates,
    invite_code: string(q.invite_code, 32),
    attribution_source: has(q.attribution_source, Object.keys(attributionLabels) as AttributionSource[]),
    has_order: has(q.has_order, ['yes', 'no'] as const),
  }
  const orders: OrdersFilter = {
    user_id, invite_user_id, ...dates,
    trade_no: string(q.trade_no, 36),
    order_status: orderStatus !== undefined && orderStatus <= 4 ? orderStatus : undefined,
    commission_state: has(q.commission_state, Object.keys(commissionLabels) as CommissionState[]),
    only_invited: q.only_invited === '0' && (user_id || q.user_email) ? false : undefined,
  }
  const ledger: LedgerFilter = {
    user_id, admin_id, ...dates,
    category: has(q.category, ['withdrawals', 'deductions', 'admin_ops', 'credits'] as const),
    type: has(q.type, Object.keys(ledgerLabels) as LedgerType[]),
    balance_account: has(q.balance_account, ['commission_balance', 'balance'] as const),
    withdraw_method: string(q.withdraw_method, 64),
    ticket_id: integer(q.ticket_id, 1),
    keyword: string(q.keyword, 100),
  }
  const ids = { user_id, invite_user_id, admin_id }
  const pendingEmails: Partial<Record<IdentityKey, string>> = {}
  for (const key of identityKeys[tab]) {
    const email = string(q[identityEmails[key]], 191)
    if (email && ids[key] === undefined) pendingEmails[key] = email
  }
  return { tab, invites, orders, ledger, pendingEmails }
}

export function serializeTabQuery<T extends AffiliateTab>(tab: T, filter: TabFilters[T]): Record<string, string> {
  const result: Record<string, string> = { tab }
  for (const [key, value] of Object.entries(filter)) {
    if (key.endsWith('_email') || value == null || value === '' || value === 'all' || value === true) continue
    if (key === 'only_invited' && !filter.user_id) continue
    result[key] = value === false ? '0' : String(value)
  }
  return result
}

export function rangeToSeconds([startMs, endMs]: [number, number]) {
  return { start_at: Math.floor(startMs / 1000), end_at: Math.floor(endMs / 1000) + 86399 }
}

export function secondsToRange(start?: number, end?: number): [number, number] | null {
  return start === undefined || end === undefined ? null : [start * 1000, (end - 86399) * 1000]
}

export function toApiParams<T extends AffiliateTab>(tab: T, filter: TabFilters[T], page: PageQuery) {
  const { tab: _, ...params } = serializeTabQuery(tab, filter)
  return { ...params, ...page }
}
