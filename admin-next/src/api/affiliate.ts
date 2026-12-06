import { http, type Query } from '@/api/http'

export type AttributionSource = 'invite_code' | 'reassigned' | 'legacy_unknown' | 'unassigned'
export type CommissionState = 'confirmed' | 'paying' | 'pending_confirm' | 'order_unpaid' | 'order_cancelled' | 'order_discounted' | 'no_commission' | 'invalid' | 'settled_zero'
export type CommissionAnomaly = 'duplicate_payout_logs' | 'marked_invalid_after_payout' | 'settled_without_log'
export type LedgerType = 'withdraw_payout' | 'admin_deduct' | 'admin_add' | 'transfer_to_balance' | 'commission_credit'
export type BalanceAccount = 'commission_balance' | 'balance'
export type CandidateState = 'pending' | 'partially_settled' | 'settled' | 'closed_unsettled'

interface Page<T, S, M = object> {
  items: T[]
  pagination: { current_page: number; per_page: number; total: number; last_page: number }
  summary: S
  meta: { currency: string; currency_symbol: string } & M
}

export interface InviteRow {
  user_id: number
  email: string | null
  registered_at: number
  invite_user_id: number | null
  invite_user_email: string | null
  register_invite_user_id: number | null
  register_invite_user_email: string | null
  register_invite_code_id: number | null
  register_invite_code: string | null
  attribution_source: AttributionSource
  has_consumed: boolean
  order_count: number
  paid_order_count: number
  consumed_amount: number
  pending_commission: number
  earned_commission: number
  last_order_at: number | null
  last_paid_at: number | null
}

export interface InviteSummary {
  total_invitees: number
  consumed_invitees: number
  unconsumed_invitees: number
  total_paid_orders: number
  total_consumed_amount: number
  total_pending_commission: number
  total_earned_commission: number
}

export interface AffiliateOrderRow {
  order_id: number
  trade_no: string
  plan_id: number | null
  plan_name: string | null
  order_type: number
  period: string | null
  order_status: number
  user_id: number
  user_email: string | null
  invite_user_id: number | null
  invite_user_email: string | null
  buyer_current_invite_user_id: number | null
  buyer_current_invite_user_email: string | null
  total_amount: number
  balance_amount: number
  paid_amount: number
  handling_amount: number
  order_commission_balance: number
  actual_commission_balance: number | null
  logged_commission_total: number
  commission_status: number | null
  commission_state: CommissionState
  commission_anomaly: CommissionAnomaly | null
  commission_logs: { id: number; invite_user_id: number; invite_user_email: string | null; get_amount: number; created_at: number }[]
  created_at: number
  paid_at: number | null
  commission_confirmed_at: number | null
}

export interface OrderSummary {
  scope: 'inviter' | 'global'
  order_count: number
  paid_order_count: number
  total_paid_amount: number
  pending_commission_total: number
  paying_commission_total: number
  confirmed_commission_total: number
}

export interface LedgerLite {
  id: number
  type: LedgerType
  balance_account: BalanceAccount
  amount: number
  before_balance: number
  after_balance: number
  ticket_id: number | null
  withdraw_method: string | null
  withdraw_account_masked: string | null
  user_note: string | null
  admin_note: string | null
  admin_email: string | null
  created_at: number
}

export interface LedgerRow extends LedgerLite {
  user_id: number
  user_email: string | null
  source: string
  abs_amount: number
  direction: 'in' | 'out'
  admin_id: number | null
  ticket_status: number | null
  order_id: number | null
  trade_no: string | null
  related_user_id: number | null
  related_user_email: string | null
  distribution_level: number | null
  withdraw_account: string | null
  idempotency_key: string | null
}

export interface LedgerSummary {
  total_count: number
  withdraw_payout_count: number
  withdraw_payout_amount: number
  admin_deduct_count: number
  admin_deduct_amount: number
  admin_add_count: number
  admin_add_amount: number
  transfer_out_count: number
  transfer_out_amount: number
  commission_credit_count: number
  commission_credit_amount: number
  commission_credit_to_commission_count: number
  commission_credit_to_commission_amount: number
  commission_credit_to_balance_count: number
  commission_credit_to_balance_amount: number
}

export interface WithdrawCandidate {
  ticket_id: number
  subject: string | null
  status: number | null
  source: 'structured' | 'legacy_ticket_heuristic' | null
  withdraw_method: string | null
  withdraw_account: string | null
  withdraw_account_masked: string | null
  requested_amount: number | null
  balance_snapshot: number | null
  settled_payout_count: number
  settled_payout_amount: number
  candidate_state: CandidateState
  created_at: number
}

export interface OpenTicketSummary {
  ticket_id: number
  subject: string | null
  status: number
  reply_status: number
  level: number
  is_withdraw_ticket: boolean
  source: WithdrawCandidate['source']
  created_at: number
}

export interface DefaultReplyTicket extends OpenTicketSummary {
  match_reason: 'focused_open_ticket' | 'latest_open_withdraw_ticket' | 'latest_open_ticket'
  should_default_check: boolean
}

export interface PayoutDefaults {
  should_auto_expand: boolean
  ticket_id: number | null
  withdraw_method: string | null
  withdraw_account: string | null
  withdraw_account_masked: string | null
  suggested_payout_cents: number | null
  remaining_requested_cents: number | null
  clipped_by_balance: boolean
  reason: 'focused_actionable_withdraw_ticket' | 'single_actionable_withdraw_ticket' | 'multiple_actionable_withdraw_tickets'
    | 'no_actionable_withdraw_ticket' | 'requested_amount_already_settled' | 'insufficient_commission_balance'
}

export interface CommissionContext {
  user: {
    id: number
    email: string
    commission_balance: number
    commission_balance_yuan: number
    invite_user_id: number | null
    invite_user_email: string | null
  }
  site_config: {
    withdraw_close: boolean
    withdraw_methods: string[]
    withdraw_limit_yuan: number
    withdraw_limit_cents: number
    currency: string
    currency_symbol: string
  }
  focused_ticket: (WithdrawCandidate & { is_withdraw_ticket: boolean }) | null
  withdraw_tickets: WithdrawCandidate[]
  recent_ledger: LedgerLite[]
  latest_open_ticket?: OpenTicketSummary | null
  default_reply_ticket?: DefaultReplyTicket | null
  payout_defaults?: PayoutDefaults
}

type Options = { silent?: boolean; signal?: AbortSignal }

export function fetchAffiliateInvites(params: Query, opts: Options = {}) {
  return http.get<Page<InviteRow, InviteSummary>>('/affiliate/invites', params, opts)
}

export function fetchAffiliateOrders(params: Query, opts: Options = {}) {
  return http.get<Page<AffiliateOrderRow, OrderSummary>>('/affiliate/orders', params, opts)
}

export function fetchAffiliateLedger(params: Query, opts: Options = {}) {
  return http.get<Page<LedgerRow, LedgerSummary, { withdraw_methods: string[] }>>('/affiliate/ledger', params, opts)
}

export function fetchCommissionContext(params: { user_id: number; ticket_id?: number | null }, opts: Options = {}) {
  return http.get<CommissionContext>('/user/commission/context', params, opts)
}
