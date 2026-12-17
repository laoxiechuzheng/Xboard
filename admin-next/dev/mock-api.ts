// Dev-only in-memory mock of the panel API. All accounts, tickets and payments are fictional.
// Enable with XBOARD_DEV_MOCK=1 in admin-next/.env.development.local (or the environment) and run `pnpm dev`;
// XBOARD_DEV_MOCK=legacy mimics a panel without the traffic cycle backend (404 + legacy log rows).
// XBOARD_DEV_MOCK=ticket enables the resettable ticket conversation and payout fixtures.
// vite.config.ts only adds this plugin for `vite dev`, so it never reaches the build. All data is fake.
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import type { AffiliateOrderRow, CommissionContext, CommissionState, InviteRow, LedgerRow, LedgerType, OrderSummary, WithdrawCandidate } from '../src/api/affiliate.ts'
import type { CommissionUpdateResult } from '../src/api/user.ts'
import type { TicketMessage } from '../src/api/ticket.ts'
import { fmtCents, maskWithdrawAccount } from '../src/views/finance/affiliate/money.ts'

type Json = Record<string, unknown>

const GB = 1024 ** 3
const DAY = 86400
const MIN_CYCLE = 15 * DAY

const nowTs = () => Math.floor(Date.now() / 1000)

/** Local midnight today + days, then h:m:s (the dev box and the panel both run Asia/Shanghai). */
function at(days: number, h = 0, m = 0, s = 0): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + days)
  d.setHours(h, m, s, 0)
  return Math.floor(d.getTime() / 1000)
}

/** ts ± months, day clamped to the month end, time of day kept (DESIGN §2 boundary). */
function addMonths(ts: number, months: number): number {
  const d = new Date(ts * 1000)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + months)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, last))
  return Math.floor(d.getTime() / 1000)
}

/** DESIGN §3.2 planEnd for monthly plans. */
function planEnd(start: number, expiry: number | null): number | null {
  if (expiry === null) return null
  const candidates: number[] = []
  for (let k = 0; k < 240; k++) {
    const b = addMonths(expiry, -k)
    if (b <= start) break
    candidates.unshift(b)
  }
  let pick = expiry
  for (const b of candidates) {
    if (b - start >= MIN_CYCLE) {
      pick = b
      break
    }
  }
  return expiry - pick < MIN_CYCLE ? expiry : pick
}

function schedule(from: number, expiry: number | null, quota: number) {
  const out: Json[] = []
  let s = from
  while (expiry !== null && s < expiry && out.length < 12) {
    const e = planEnd(s, expiry) as number
    out.push({ index: out.length + 1, starts_at: s, ends_at: e, quota, is_final: e === expiry })
    s = e
  }
  return out
}

// ------------------------------------------------------------------ data

interface MockPlan {
  id: number
  name: string
  transfer_enable: number
  prices: Record<string, number>
  reset_traffic_method: number | null
}

const PLANS: MockPlan[] = [
  { id: 3, name: '98k Lite', transfer_enable: 128, prices: { monthly: 18, quarterly: 50 }, reset_traffic_method: 1 },
  { id: 7, name: '中型芒果', transfer_enable: 200, prices: { monthly: 45 }, reset_traffic_method: 1 },
  { id: 19, name: '天穹旗舰 · 三网巅峰入口', transfer_enable: 100, prices: { monthly: 99, quarterly: 279 }, reset_traffic_method: 1 },
  { id: 21, name: '普通 99 元档', transfer_enable: 1229, prices: { monthly: 99 }, reset_traffic_method: 1 },
  { id: 5, name: '不限时流量包', transfer_enable: 500, prices: { onetime: 60 }, reset_traffic_method: 2 },
]
const planById = (id: number | null | undefined) => PLANS.find((p) => p.id === Number(id)) ?? null

interface MockCycle {
  id: number
  seq: number
  kind: 'standard' | 'special'
  plan_id: number | null
  quota: number
  next_quota: number | null
  started_at: number
  ends_at: number | null
  ended_at: number | null
  start_reason: string
  end_reason: string | null
  order_id: number | null
  u_end?: number
  d_end?: number
  note: string | null
  events: Json[]
}

interface MockUser {
  id: number
  email: string
  plan_id: number | null
  transfer_enable: number
  u: number
  d: number
  expired_at: number | null
  next_reset_at: number | null
  last_reset_at: number | null
  reset_count: number
  created_at: number
  is_admin?: boolean
  cycles: MockCycle[]
}

// Ticket #6982-like story: 中型芒果 converted to a 40 GB special 天穹旗舰 cycle, then renewed one month.
// Started yesterday 23:03 with the "一个月" button (end of day one month later), then renewed one month.
const S3711 = at(0) - 3420
const E3711_OLD = addMonths(at(0, 23, 59, 59), 1)
const E3711 = addMonths(E3711_OLD, 1)

const USERS: MockUser[] = [
  {
    id: 3711,
    email: 'mango3711@example.com',
    plan_id: 19,
    transfer_enable: 40 * GB,
    u: 53241998,
    d: 400877322,
    expired_at: E3711,
    next_reset_at: E3711_OLD,
    last_reset_at: S3711,
    reset_count: 3,
    created_at: at(-80, 9, 12),
    cycles: [
      {
        id: 811,
        seq: 1,
        kind: 'standard',
        plan_id: 7,
        quota: 200 * GB,
        next_quota: null,
        started_at: at(-20, 10, 20),
        ends_at: at(10, 10, 20),
        ended_at: S3711,
        start_reason: 'bootstrap',
        end_reason: 'replaced',
        order_id: null,
        u_end: 5.1 * GB,
        d_end: 32.1 * GB,
        note: null,
        events: [],
      },
      {
        id: 812,
        seq: 2,
        kind: 'special',
        plan_id: 19,
        quota: 40 * GB,
        next_quota: 100 * GB,
        started_at: S3711,
        ends_at: E3711_OLD,
        ended_at: null,
        start_reason: 'admin',
        end_reason: null,
        order_id: null,
        note: '中型芒果剩余价值等值转换',
        events: [
          { at: S3711, type: 'plan_changed', by: 'admin', admin_id: 1, from: 7, to: 19 },
          { at: S3711, type: 'quota_changed', by: 'admin', admin_id: 1, before: 200 * GB, after: 40 * GB, scope: 'cycle' },
          { at: S3711 + 540, type: 'renewal', by: 'order', order_id: 18860, expired_before: E3711_OLD, expired_after: E3711 },
        ],
      },
    ],
  },
  // Same story before the admin's edit (edit drawer demo): 中型芒果 200 GB, about to be converted.
  {
    id: 3720,
    email: 'mango3720@example.com',
    plan_id: 7,
    transfer_enable: 200 * GB,
    u: 4.2 * GB,
    d: 33 * GB,
    expired_at: at(10, 10, 20),
    next_reset_at: null,
    last_reset_at: at(-20, 10, 20),
    reset_count: 2,
    created_at: at(-80, 9, 12),
    cycles: [
      {
        id: 820,
        seq: 1,
        kind: 'standard',
        plan_id: 7,
        quota: 200 * GB,
        next_quota: null,
        started_at: at(-20, 10, 20),
        ends_at: at(10, 10, 20),
        ended_at: null,
        start_reason: 'bootstrap',
        end_reason: null,
        order_id: null,
        note: null,
        events: [],
      },
    ],
  },
  {
    id: 1255,
    email: 'lite1255@example.com',
    plan_id: 3,
    transfer_enable: 128 * GB,
    u: 0.62 * GB,
    d: 1.29 * GB,
    expired_at: at(28, 23, 59, 59),
    next_reset_at: null,
    last_reset_at: at(-2, 23, 59, 59),
    reset_count: 2,
    created_at: at(-63, 21, 4),
    cycles: [
      {
        id: 905,
        seq: 1,
        kind: 'standard',
        plan_id: 3,
        quota: 128 * GB,
        next_quota: null,
        started_at: at(-2, 23, 59, 59),
        ends_at: at(28, 23, 59, 59),
        ended_at: null,
        start_reason: 'bootstrap',
        end_reason: null,
        order_id: null,
        note: null,
        events: [],
      },
    ],
  },
  {
    id: 2048,
    email: 'flagship2048@example.com',
    plan_id: 19,
    transfer_enable: 100 * GB,
    u: 2.4 * GB,
    d: 11.9 * GB,
    expired_at: at(78, 12, 0),
    next_reset_at: addMonths(at(78, 12, 0), -2),
    last_reset_at: at(-2, 14, 30),
    reset_count: 6,
    created_at: at(-200, 8, 0),
    cycles: [
      {
        id: 870,
        seq: 1,
        kind: 'standard',
        plan_id: 19,
        quota: 100 * GB,
        next_quota: null,
        started_at: at(-18, 12, 0),
        ends_at: at(13, 12, 0),
        ended_at: at(-2, 14, 30),
        start_reason: 'bootstrap',
        end_reason: 'advanced',
        order_id: null,
        u_end: 9.6 * GB,
        d_end: 90.4 * GB,
        note: null,
        events: [],
      },
      {
        id: 931,
        seq: 2,
        kind: 'standard',
        plan_id: 19,
        quota: 100 * GB,
        next_quota: null,
        started_at: at(-2, 14, 30),
        ends_at: addMonths(at(78, 12, 0), -2),
        ended_at: null,
        start_reason: 'advance',
        end_reason: null,
        order_id: null,
        note: null,
        events: [{ at: at(-2, 14, 30), type: 'usage_cleared', by: 'plugin', log_id: 31002, cleared: 100 * GB, reason: 'auto_advance' }],
      },
    ],
  },
  {
    id: 5120,
    email: 'forever5120@example.com',
    plan_id: 5,
    transfer_enable: 500 * GB,
    u: 12 * GB,
    d: 141 * GB,
    expired_at: null,
    next_reset_at: null,
    last_reset_at: null,
    reset_count: 0,
    created_at: at(-300, 10, 0),
    cycles: [
      {
        id: 700,
        seq: 1,
        kind: 'standard',
        plan_id: 5,
        quota: 500 * GB,
        next_quota: null,
        started_at: at(-120, 10, 0),
        ends_at: null,
        ended_at: null,
        start_reason: 'onetime',
        end_reason: null,
        order_id: 15002,
        note: null,
        events: [],
      },
    ],
  },
  {
    id: 6001,
    email: 'expired6001@example.com',
    plan_id: 3,
    transfer_enable: 128 * GB,
    u: 3 * GB,
    d: 40 * GB,
    expired_at: at(-1, 23, 59, 59),
    next_reset_at: null,
    last_reset_at: at(-31, 23, 59, 59),
    reset_count: 4,
    created_at: at(-150, 10, 0),
    cycles: [],
  },
  {
    id: 7002,
    email: 'noplan7002@example.com',
    plan_id: null,
    transfer_enable: 0,
    u: 0,
    d: 0,
    expired_at: null,
    next_reset_at: null,
    last_reset_at: null,
    reset_count: 0,
    created_at: at(-3, 18, 0),
    cycles: [],
  },
  {
    id: 1,
    email: 'admin@example.com',
    plan_id: null,
    transfer_enable: 0,
    u: 0,
    d: 0,
    expired_at: null,
    next_reset_at: null,
    last_reset_at: null,
    reset_count: 0,
    created_at: at(-400, 9, 0),
    is_admin: true,
    cycles: [],
  },
]
const userById = (id: number) => USERS.find((u) => u.id === id) ?? null

interface MockLog {
  id: number
  user_id: number
  at: number
  source: string
  reset_type: string
  up: number
  down: number
  /** null = legacy row without metadata */
  meta: Json | null
}

const LOGS: MockLog[] = [
  // 3711
  { id: 30533, user_id: 3711, at: S3711 + 540, source: 'order', reset_type: 'monthly', up: 0, down: 0, meta: null },
  {
    id: 30511,
    user_id: 3711,
    at: S3711,
    source: 'manual',
    reset_type: 'manual',
    up: 4.2 * GB,
    down: 33 * GB,
    meta: {
      reason: 'admin_restart',
      cycle_id: 812,
      prev_cycle_id: 811,
      admin_id: 1,
      quota_before: 200 * GB,
      quota_after: 40 * GB,
      expired_before: at(10, 10, 20),
      expired_after: E3711_OLD,
      note: '中型芒果剩余价值等值转换',
    },
  },
  { id: 29779, user_id: 3711, at: at(-20, 10, 20, 5), source: 'cron', reset_type: 'monthly', up: 3.1 * GB, down: 66.54 * GB, meta: null },
  { id: 28410, user_id: 3711, at: at(-50, 10, 20, 4), source: 'cron', reset_type: 'monthly', up: 10 * GB, down: 144.2 * GB, meta: null },
  { id: 27003, user_id: 3711, at: at(-80, 9, 12, 31), source: 'order', reset_type: 'monthly', up: 0, down: 0, meta: null },
  { id: 27002, user_id: 3711, at: at(-80, 9, 12, 30), source: 'order', reset_type: 'monthly', up: 0, down: 0, meta: null },
  // 2048: 换时 (plugin cleared first, so the old row says 0 B; the import backfilled metadata) + its noise twin
  {
    id: 31002,
    user_id: 2048,
    at: at(-2, 14, 30, 2),
    source: 'manual',
    reset_type: 'manual',
    up: 0,
    down: 0,
    meta: {
      reason: 'auto_advance',
      cleared: 100 * GB,
      cycle_id: 931,
      prev_cycle_id: 870,
      quota_before: 100 * GB,
      quota_after: 100 * GB,
      expired_before: at(78, 12, 0) + (at(13, 12, 0) - at(-2, 14, 30)),
      expired_after: at(78, 12, 0),
      shift_seconds: at(13, 12, 0) - at(-2, 14, 30),
      trigger: { source: 'traffic_report', server_id: 3 },
    },
  },
  { id: 31001, user_id: 2048, at: at(-2, 14, 30), source: 'manual', reset_type: 'manual', up: 0, down: 0, meta: null },
  {
    id: 29550,
    user_id: 2048,
    at: at(-18, 12, 0, 3),
    source: 'cron',
    reset_type: 'monthly',
    up: 8.8 * GB,
    down: 87.3 * GB,
    meta: { reason: 'cycle_rollover', cycle_id: 870, prev_cycle_id: 802 },
  },
  // 1255
  { id: 31120, user_id: 1255, at: at(-2, 23, 59, 59), source: 'cron', reset_type: 'monthly', up: 7.7 * GB, down: 112.6 * GB, meta: null },
  { id: 28801, user_id: 1255, at: at(-33, 23, 59, 59), source: 'cron', reset_type: 'monthly', up: 5.2 * GB, down: 92.6 * GB, meta: null },
  { id: 26002, user_id: 1255, at: at(-63, 21, 5, 1), source: 'order', reset_type: 'monthly', up: 0, down: 0, meta: null },
  { id: 26001, user_id: 1255, at: at(-63, 21, 5), source: 'order', reset_type: 'monthly', up: 0, down: 0, meta: null },
  // others: every reason once
  {
    id: 31210,
    user_id: 5120,
    at: at(-1, 16, 8),
    source: 'order',
    reset_type: 'purchase',
    up: 1.1 * GB,
    down: 18.4 * GB,
    meta: { reason: 'reset_package', order_id: 19002, cycle_id: 700 },
  },
  {
    id: 31188,
    user_id: 6001,
    at: at(-3, 11, 42),
    source: 'gift_card',
    reset_type: 'monthly',
    up: 0.4 * GB,
    down: 9.6 * GB,
    meta: { reason: 'gift_card_reset', cycle_id: 640 },
  },
  {
    id: 31150,
    user_id: 1255,
    at: at(-4, 20, 15),
    source: 'manual',
    reset_type: 'manual',
    up: 0,
    down: 6.5 * GB,
    meta: { reason: 'admin_usage_edit', admin_id: 1, cycle_id: 905, note: '节点故障补偿：扣回 6.5 GB' },
  },
  { id: 31090, user_id: 6001, at: at(-6, 9, 30), source: 'manual', reset_type: 'manual', up: 2 * GB, down: 21 * GB, meta: null },
  {
    id: 31010,
    user_id: 2048,
    at: at(-9, 13, 2),
    source: 'order',
    reset_type: 'monthly',
    up: 0.8 * GB,
    down: 3.7 * GB,
    meta: { reason: 'plan_change', order_id: 18750, quota_before: 128 * GB, quota_after: 100 * GB, cycle_id: 870 },
  },
  {
    id: 30980,
    user_id: 7002,
    at: at(-11, 18, 1),
    source: 'order',
    reset_type: 'monthly',
    up: 0.2 * GB,
    down: 1.3 * GB,
    meta: { reason: 'new_purchase', order_id: 18690, cycle_id: 851 },
  },
  {
    id: 30940,
    user_id: 6001,
    at: at(-14, 7, 45),
    source: 'order',
    reset_type: 'monthly',
    up: 0.5 * GB,
    down: 4.1 * GB,
    meta: { reason: 'renewal_reset', order_id: 18611, cycle_id: 640 },
  },
  { id: 30902, user_id: 5120, at: at(-16, 10, 0), source: 'order', reset_type: 'monthly', up: 0, down: 0, meta: null },
]
// Filler rollovers so paging and the 30-day stats have something to count.
for (let i = 0; i < 26; i++) {
  const legacy = i % 3 !== 0
  LOGS.push({
    id: 30000 + i * 17,
    user_id: [1255, 2048, 6001, 5120][i % 4],
    at: at(-1 - i, 23, 59, 59 - (i % 5)),
    source: i % 5 === 0 ? 'user_access' : 'cron',
    reset_type: 'monthly',
    up: (1 + (i % 7)) * GB,
    down: (20 + ((i * 13) % 90)) * GB,
    meta: legacy ? null : { reason: 'cycle_rollover', cycle_id: 600 + i },
  })
  if (i % 4 === 1) {
    LOGS.push({ id: 30001 + i * 17, user_id: 1255, at: at(-1 - i, 10, 0), source: 'order', reset_type: 'monthly', up: 0, down: 0, meta: null })
  }
}

const REASONS = new Set([
  'cycle_rollover', 'auto_advance', 'new_purchase', 'plan_change', 'onetime_purchase', 'renewal_reset', 'reset_package',
  'gift_card_reset', 'admin_reset', 'admin_restart', 'admin_usage_edit', 'order_reset',
])
function inferred(source: string) {
  if (source === 'order') return 'order_reset'
  if (source === 'manual' || source === 'api') return 'admin_reset'
  if (source === 'gift_card') return 'gift_card_reset'
  return 'cycle_rollover'
}
const metaReason = (l: MockLog) => (l.meta && REASONS.has(String(l.meta.reason)) ? String(l.meta.reason) : null)
const logReason = (l: MockLog) => metaReason(l) ?? inferred(l.source)
const logNoise = (l: MockLog) => l.up + l.down === 0 && !metaReason(l)
const num = (v: unknown) => (v === undefined || v === null ? null : Number(v))

const SOURCE_NAMES: Record<string, string> = { auto: '自动触发', manual: '手动触发', api: 'API调用', cron: '定时任务', user_access: '用户访问' }
const TYPE_NAMES: Record<string, string> = { monthly: '按月重置', manual: '手动重置', purchase: '购买重置包' }
const iso = (ts: number) => new Date(ts * 1000).toISOString()

function logRow(l: MockLog, legacy: boolean): Json {
  const u = userById(l.user_id)
  const total = Math.round(l.up + l.down)
  const row: Json = {
    id: l.id,
    user_id: l.user_id,
    user_email: u?.email ?? 'N/A',
    reset_type: l.reset_type,
    reset_type_name: TYPE_NAMES[l.reset_type] ?? l.reset_type,
    reset_time: iso(l.at),
    old_traffic: { upload: Math.round(l.up), download: Math.round(l.down), total, formatted: `${(total / GB).toFixed(2)} GB` },
    new_traffic: { upload: 0, download: 0, total: 0, formatted: '0 B' },
    trigger_source: l.source,
    trigger_source_name: SOURCE_NAMES[l.source] ?? l.source,
    metadata: l.meta,
    created_at: iso(l.at),
  }
  if (legacy) return row
  const m = l.meta ?? {}
  return {
    ...row,
    reason: logReason(l),
    is_noise: logNoise(l),
    cycle_id: num(m.cycle_id),
    order_id: num(m.order_id),
    admin_id: num(m.admin_id),
    note: (m.note as string) ?? null,
    cleared: num(m.cleared) ?? total,
    quota_before: num(m.quota_before),
    quota_after: num(m.quota_after),
    expired_before: num(m.expired_before),
    expired_after: num(m.expired_after),
    shift_seconds: num(m.shift_seconds),
  }
}

// ------------------------------------------------------------------ timeline / preview

function cycleJson(user: MockUser, c: MockCycle, current: boolean): Json {
  const used = current ? user.u + user.d : (c.u_end ?? 0) + (c.d_end ?? 0)
  return {
    id: c.id,
    seq: c.seq,
    kind: c.kind,
    plan_id: c.plan_id,
    plan_name: planById(c.plan_id)?.name ?? null,
    quota: c.quota,
    next_quota: c.next_quota,
    u: current ? user.u : (c.u_end ?? 0),
    d: current ? user.d : (c.d_end ?? 0),
    used,
    remaining: Math.max(0, c.quota - used),
    u_end: current ? null : (c.u_end ?? 0),
    d_end: current ? null : (c.d_end ?? 0),
    started_at: c.started_at,
    ends_at: c.ends_at,
    ended_at: c.ended_at,
    is_final: c.ends_at !== null && c.ends_at === user.expired_at,
    start_reason: c.start_reason,
    end_reason: c.end_reason,
    order_id: c.order_id,
    note: c.note,
    events: c.events,
  }
}

function resetMethod(plan: MockPlan | null) {
  return plan?.reset_traffic_method === 2 ? 'never' : 'monthly'
}

function advanceFor(user: MockUser, cur: MockCycle | null): Json {
  if (!cur) return { enabled: true, min_remaining_days: 30, eligible_if_exhausted: false, reason: 'no_cycle' }
  if (user.expired_at === null) return { enabled: true, min_remaining_days: 30, eligible_if_exhausted: false, reason: 'no_expiry' }
  if (cur.ends_at === null || cur.ends_at >= user.expired_at)
    return { enabled: true, min_remaining_days: 30, eligible_if_exhausted: false, reason: 'final_cycle' }
  const now = nowTs()
  if (user.expired_at - now < 30 * DAY)
    return { enabled: true, min_remaining_days: 30, eligible_if_exhausted: false, reason: 'remaining_too_short' }
  const shift = cur.ends_at - now
  return {
    enabled: true,
    min_remaining_days: 30,
    eligible_if_exhausted: true,
    reason: 'eligible',
    shift_seconds: shift,
    next_quota: cur.next_quota ?? cur.quota,
    expired_after: user.expired_at - shift,
  }
}

function timeline(user: MockUser, q: URLSearchParams): Json {
  const plan = planById(user.plan_id)
  const now = nowTs()
  const active = !!plan && (user.expired_at === null || user.expired_at > now)
  const cur = active ? (user.cycles.find((c) => c.ended_at === null) ?? null) : null
  const closed = user.cycles.filter((c) => c.ended_at !== null).sort((a, b) => b.seq - a.seq)
  const page = Math.max(1, Number(q.get('history_page') ?? 1))
  const size = Math.min(50, Math.max(1, Number(q.get('history_size') ?? 10)))
  const eventsSize = Math.min(50, Math.max(1, Number(q.get('events_size') ?? 20)))
  const logs = LOGS.filter((l) => l.user_id === user.id).sort((a, b) => b.at - a.at)
  return {
    now,
    user_id: user.id,
    plan: plan ? { id: plan.id, name: plan.name, quota: plan.transfer_enable * GB } : null,
    expired_at: user.expired_at,
    reset_method: resetMethod(plan),
    min_cycle_days: 15,
    current: cur ? cycleJson(user, cur, true) : null,
    upcoming:
      cur && cur.ends_at !== null && user.expired_at !== null && cur.ends_at < user.expired_at
        ? schedule(cur.ends_at, user.expired_at, cur.next_quota ?? cur.quota)
        : [],
    advance: user.id === 5120 ? { enabled: false, reason: 'disabled' } : advanceFor(user, cur),
    history: closed.slice((page - 1) * size, page * size).map((c) => cycleJson(user, c, false)),
    history_total: closed.length,
    events: logs.slice(0, eventsSize).map((l) => {
      const r = logRow(l, false)
      return {
        id: l.id,
        at: l.at,
        reason: r.reason,
        legacy: !metaReason(l),
        trigger_source: l.source,
        cleared: r.cleared,
        cleared_upload: l.meta?.cleared ? null : Math.round(l.up),
        cleared_download: l.meta?.cleared ? null : Math.round(l.down),
        quota_before: r.quota_before,
        quota_after: r.quota_after,
        expired_before: r.expired_before,
        expired_after: r.expired_after,
        shift_seconds: r.shift_seconds,
        cycle_id: r.cycle_id,
        order_id: r.order_id,
        note: r.note,
        is_noise: r.is_noise,
        admin_id: r.admin_id,
        metadata: l.meta,
      }
    }),
    events_total: logs.length,
    user: {
      id: user.id,
      email: user.email,
      transfer_enable: user.transfer_enable,
      u: user.u,
      d: user.d,
      expired_at: user.expired_at,
      next_reset_at: user.next_reset_at,
      last_reset_at: user.last_reset_at,
      reset_count: user.reset_count,
    },
  }
}

/**
 * DESIGN §3.6 in miniature, shaped like TrafficCycleService::previewAdminUpdate: effects / warnings are objects
 * with `type` plus details, and validation errors come back as `{type: 'invalid', message}` warnings.
 */
function preview(user: MockUser, q: URLSearchParams): Json {
  const now = nowTs()
  const has = (k: string) => q.has(k)
  const val = (k: string) => {
    const v = q.get(k)
    return v === null || v === '' ? null : Number(v)
  }
  const planId = has('plan_id') ? val('plan_id') : user.plan_id
  const plan = planById(planId)
  const expiry = has('expired_at') ? val('expired_at') : user.expired_at
  const quota = has('transfer_enable') ? (val('transfer_enable') ?? 0) : user.transfer_enable
  const u = has('u') ? (val('u') ?? 0) : user.u
  const d = has('d') ? (val('d') ?? 0) : user.d
  const mode = q.get('cycle_mode') === 'restart' ? 'restart' : 'keep'
  const scope = q.get('cycle_quota_scope') === 'cycle' ? 'cycle' : 'standing'
  const customEnds = val('cycle_ends_at')
  const active = !!plan && (expiry === null || expiry > now)
  const cur = user.cycles.find((c) => c.ended_at === null) ?? null
  const note = has('cycle_note') ? q.get('cycle_note') || null : (cur?.note ?? null)
  const effects: Json[] = []
  const warnings: Json[] = []
  const errors: string[] = []
  const quotaChanged = quota !== user.transfer_enable
  const planChanged = planId !== user.plan_id
  const usageEdited = u !== user.u || d !== user.d

  if (planChanged) effects.push({ type: 'plan_changed', from: user.plan_id, to: planId })
  if (expiry !== user.expired_at) effects.push({ type: 'expiry_changed', before: user.expired_at, after: expiry })
  if (!plan) warnings.push({ type: 'no_plan' })
  if (customEnds !== null && mode !== 'restart') errors.push('cycle_ends_at 只能在 cycle_mode=restart 时使用')

  const restart = active && (mode === 'restart' || !cur)
  let attrs: Json | null = null
  let kind = cur?.kind ?? 'standard'
  let next = cur?.next_quota ?? null
  if (restart) {
    effects.push({ type: 'cycle_restart' })
    kind = 'standard'
    next = quota
    if (quotaChanged && scope === 'cycle') {
      kind = 'special'
      next = plan ? plan.transfer_enable * GB : (cur?.next_quota ?? user.transfer_enable)
    } else if (!quotaChanged && cur?.kind === 'special') {
      kind = 'special'
      next = planChanged && plan ? plan.transfer_enable * GB : (cur.next_quota ?? cur.quota)
    }
    let ends = plan?.reset_traffic_method === 2 ? expiry : planEnd(now, expiry)
    if (customEnds !== null) {
      ends = customEnds
      if (customEnds <= now) {
        warnings.push({ type: 'ends_before_now', ends_at: customEnds })
        errors.push('cycle_ends_at 必须晚于当前时间')
      }
      if (expiry !== null && customEnds > expiry) {
        warnings.push({ type: 'ends_after_expiry', ends_at: customEnds, expired_at: expiry })
        errors.push('cycle_ends_at 不能晚于到期时间')
        ends = expiry
      }
    }
    if (cur && ends !== cur.ends_at) effects.push({ type: 'ends_changed', before: cur.ends_at, after: ends, why: 'restart' })
    attrs = { id: null, seq: cur ? cur.seq + 1 : null, started_at: now, ends_at: ends, start_reason: 'admin' }
  } else if (active && cur) {
    if (quotaChanged) {
      kind = scope === 'cycle' ? 'special' : 'standard'
      next = scope === 'cycle' ? (plan ? plan.transfer_enable * GB : (cur.next_quota ?? user.transfer_enable)) : quota
    } else if (planChanged && kind === 'special' && plan) {
      next = plan.transfer_enable * GB
    }
    let ends = cur.ends_at
    let why: string | null = null
    if (expiry !== user.expired_at) {
      if (expiry === null) ends = null
      else if (ends === null || expiry <= ends) [ends, why] = [expiry, 'expiry_shrunk']
      else if (expiry - ends < MIN_CYCLE) [ends, why] = [expiry, 'tail_merged']
    }
    if (ends !== cur.ends_at) effects.push({ type: 'ends_changed', before: cur.ends_at, after: ends, why })
    attrs = { id: cur.id, seq: cur.seq, started_at: cur.started_at, ends_at: ends, start_reason: cur.start_reason }
  }

  if (quotaChanged && attrs) {
    effects.push({
      type: kind === 'special' && scope === 'cycle' ? 'quota_cycle_only' : 'quota_standing',
      before: user.transfer_enable,
      after: quota,
      next_quota: next,
    })
  }
  // Usage after the save; like the backend (`$change['usage']`), `current` below reports it, so a restart shows 0.
  let upAfter = u
  let downAfter = d
  if (restart && mode === 'restart' && !usageEdited && user.u + user.d > 0) {
    effects.push({ type: 'usage_cleared', reason: 'admin_restart', cleared: user.u + user.d })
    upAfter = 0
    downAfter = 0
  } else if (usageEdited && u + d < user.u + user.d) {
    effects.push({ type: 'usage_cleared', reason: 'admin_usage_edit', cleared: user.u + user.d - u - d })
  }
  const used = upAfter + downAfter
  if (attrs) {
    if (quota < used) warnings.push({ type: 'quota_below_used', quota, used })
    const ends = attrs.ends_at as number | null
    const started = attrs.started_at as number
    if (ends !== null && ends !== expiry && ends - started < MIN_CYCLE)
      warnings.push({ type: 'short_cycle', seconds: ends - started, min_seconds: MIN_CYCLE })
  }

  const ends = (attrs?.ends_at ?? null) as number | null
  const current = attrs
    ? {
        ...attrs,
        kind,
        plan_id: planId,
        plan_name: plan?.name ?? null,
        quota,
        next_quota: next,
        u: upAfter,
        d: downAfter,
        used,
        remaining: Math.max(0, quota - used),
        u_end: null,
        d_end: null,
        ended_at: null,
        is_final: ends !== null && ends === expiry,
        end_reason: null,
        order_id: null,
        note,
        events: [],
      }
    : null
  return {
    current,
    upcoming: current && ends !== null && expiry !== null && ends < expiry ? schedule(ends, expiry, next ?? quota) : [],
    effects,
    warnings: [...warnings, ...errors.map((message) => ({ type: 'invalid', message }))],
  }
}

// ------------------------------------------------------------------ users / plans / orders

function userRow(u: MockUser): Json {
  const plan = planById(u.plan_id)
  return {
    id: u.id,
    email: u.email,
    invite_user_id: u.id === PAYOUT_USER_ID ? payoutInviter : null,
    telegram_id: null,
    balance: 0,
    commission_balance: (commissionBalances.get(u.id) ?? 0) / 100,
    commission_type: 0,
    commission_rate: null,
    discount: null,
    t: u.id === 3711 ? nowTs() - 30 : 0,
    u: Math.round(u.u),
    d: Math.round(u.d),
    total_used: Math.round(u.u + u.d),
    transfer_enable: Math.round(u.transfer_enable),
    banned: false,
    is_admin: !!u.is_admin,
    is_staff: false,
    last_login_at: null,
    last_login_ip: null,
    uuid: `00000000-0000-4000-8000-${String(u.id).padStart(12, '0')}`,
    token: `mocktoken${u.id}`,
    group_id: plan ? 1 : null,
    plan_id: u.plan_id,
    speed_limit: null,
    device_limit: plan ? 7 : null,
    online_count: u.id === 3711 ? 2 : 0,
    last_online_at: null,
    remind_expire: true,
    remind_traffic: true,
    expired_at: u.expired_at,
    next_reset_at: u.next_reset_at,
    last_reset_at: u.last_reset_at,
    reset_count: u.reset_count,
    remarks: null,
    created_at: u.created_at,
    updated_at: u.created_at,
    plan: plan ? { id: plan.id, name: plan.name } : null,
    group: plan ? { id: 1, name: '默认组' } : null,
    invite_user: null,
    subscribe_url: `https://sub.example.com/s/mocktoken${u.id}`,
  }
}

function planRow(p: MockPlan): Json {
  return {
    id: p.id,
    name: p.name,
    group_id: 1,
    group: { id: 1, name: '默认组' },
    transfer_enable: p.transfer_enable,
    speed_limit: null,
    device_limit: 7,
    capacity_limit: null,
    show: true,
    sell: true,
    renew: true,
    prices: p.prices,
    reset_traffic_method: p.reset_traffic_method,
    content: '',
    tags: [],
    sort: p.id,
    users_count: 0,
    active_users_count: 0,
    created_at: at(-400),
    updated_at: at(-10),
  }
}

interface MockOrder {
  id: number
  user_id: number
  plan_id: number
  type: number
  period: string
  trade_no: string
  total_amount: number
  status: number
  created_at: number
  paid_at: number | null
  expires_at: number | null
}

const ORDERS: MockOrder[] = [
  { id: 19120, user_id: 1255, plan_id: 19, type: 3, period: 'month_price', trade_no: 'a1f3c9d2e8b74c0f9e1d2c3b4a5f6e7d', total_amount: 8100, status: 0, created_at: at(0) - 1500, paid_at: null, expires_at: at(0) - 1500 + 72 * 3600 },
  { id: 19118, user_id: 6001, plan_id: 3, type: 2, period: 'month_price', trade_no: 'b2e4d6f8a0c24e6f8a0b2c4d6e8f0a1b', total_amount: 1800, status: 0, created_at: nowTs() - 1800, paid_at: null, expires_at: null },
  { id: 18860, user_id: 3711, plan_id: 19, type: 2, period: 'month_price', trade_no: 'c3d5e7f9b1d34f5a7b9c1d3e5f7a9b1c', total_amount: 9900, status: 3, created_at: S3711 + 400, paid_at: S3711 + 540, expires_at: null },
  { id: 18750, user_id: 2048, plan_id: 19, type: 3, period: 'quarter_price', trade_no: 'd4e6f8a0c2e44a6b8c0d2e4f6a8b0c2d', total_amount: 27900, status: 3, created_at: at(-9, 13, 0), paid_at: at(-9, 13, 2), expires_at: at(-9, 13, 0) + 48 * 3600 },
  { id: 18700, user_id: 7002, plan_id: 3, type: 1, period: 'month_price', trade_no: 'e5f7a9b1d3f54b7c9d1e3f5a7b9c1d3e', total_amount: 1800, status: 2, created_at: at(-12, 9, 0), paid_at: null, expires_at: null },
]

function orderRow(o: MockOrder): Json {
  const u = userById(o.user_id)
  const p = planById(o.plan_id)
  return {
    id: o.id,
    invite_user_id: null,
    user_id: o.user_id,
    plan_id: o.plan_id,
    coupon_id: null,
    payment_id: null,
    type: o.type,
    period: o.period,
    trade_no: o.trade_no,
    callback_no: o.paid_at ? 'manual_operation' : null,
    total_amount: o.total_amount,
    handling_amount: null,
    discount_amount: null,
    surplus_amount: null,
    surplus_credit: null,
    balance_amount: null,
    surplus_order_ids: null,
    status: o.status,
    commission_status: 0,
    commission_balance: 0,
    actual_commission_balance: null,
    paid_at: o.paid_at,
    expires_at: o.expires_at,
    created_at: o.created_at,
    updated_at: o.paid_at ?? o.created_at,
    plan: p ? { id: p.id, name: p.name } : null,
    user: u ? { id: u.id, email: u.email } : null,
    invite_user: null,
    payment: null,
  }
}

// ------------------------------------------------------------------ tickets

interface MockTicket {
  messages?: TicketMessage[]
  id: number
  user_id: number
  subject: string
  level: number
  status: number
  reply_status: number
  created_at: number
  updated_at: number
}

// 合成工单：同一用户 11 条，单页选 10 条即可验证翻页；另一用户的工单不应匹配。
const TICKETS: MockTicket[] = [
  ...[8013, 8014, 8015].map((id, i) => ({
    id, user_id: 3711, subject: ['[提现申请] 本工单由系统发出', '[提现申请] USDT 分批打款', '[提现申请] 历史工单'][i],
    level: 2, status: 0, reply_status: 0, created_at: at(-i, 9), updated_at: at(-i, 10),
  })),
  ...Array.from({ length: 11 }, (_, i) => ({
    id: 8011 - i,
    user_id: 3711,
    subject: i === 0 ? '模拟工单：订阅配置咨询' : i === 1 ? '模拟工单：已处理的套餐问题' : `模拟工单：历史记录 ${i + 1}`,
    level: i % 3,
    status: i % 2,
    reply_status: i % 2,
    created_at: at(-i - 1, 9),
    updated_at: at(-i - 1, 10),
  })),
  { id: 8012, user_id: 3720, subject: '模拟工单：其他用户', level: 0, status: 0, reply_status: 0, created_at: at(0, 9), updated_at: at(0, 10) },
]

function ticketUserBrief(id: number) {
  const user = userById(id)
  return user ? { id, email: user.email, is_admin: !!user.is_admin, is_staff: false } : null
}

function ticketRow({ messages, ...ticket }: MockTicket) {
  const user = userById(ticket.user_id)
  const lastReplyUserId = messages ? messages.at(-1)?.user_id ?? null : ticket.reply_status === 1 ? 1 : ticket.user_id
  return {
    ...ticket,
    user: user ? userRow(user) : null,
    last_reply_user_id: lastReplyUserId,
    last_reply_user: lastReplyUserId === null ? null : ticketUserBrief(lastReplyUserId),
  }
}

const TICKET_FILTER_FIELDS = ['id', 'user_id', 'level', 'status', 'reply_status'] as const
const TICKET_SORT_FIELDS = ['id', 'level', 'status', 'reply_status', 'updated_at', 'created_at'] as const

function fetchMockTicket(q: URLSearchParams, res: ServerResponse) {
  const id = q.get('id')
  if (id) {
    const ticket = TICKETS.find((row) => row.id === Number(id))
    if (!ticket) return send(res, 400, { status: 'fail', message: '工单不存在', data: null })
    return ok(res, {
      ...ticketRow(ticket),
      messages: ticket.messages ?? [{
        id: ticket.id,
        user_id: ticket.user_id,
        ticket_id: ticket.id,
        message: '这是一条模拟工单消息，用于本机界面验证。',
        created_at: ticket.created_at,
        updated_at: ticket.created_at,
        is_from_user: true,
        is_from_admin: false,
        user: ticketUserBrief(ticket.user_id),
      }, ...(mockPayoutMessages.get(ticket.id) ?? [])],
    })
  }

  const email = q.get('email')?.trim()
  const userId = email ? USERS.find((u) => u.email === email)?.id : undefined
  let rows = TICKETS.filter((ticket) => !email || ticket.user_id === userId)
  for (const [key, id] of q) {
    const match = /^filter\[(\d+)\]\[id\]$/.exec(key)
    if (!match) continue
    const param = `filter[${match[1]}][value]`
    if (id === 'subject') {
      const text = q.get(param)?.toLowerCase()
      if (text) rows = rows.filter((ticket) => ticket.subject.toLowerCase().includes(text))
    }
    const field = TICKET_FILTER_FIELDS.find((col) => col === id)
    if (!field) continue
    const values = Array.from(q).filter(([k]) => k.startsWith(`${param}[`)).map(([, v]) => Number(v))
    if (values.length) rows = rows.filter((ticket) => values.includes(ticket[field]))
  }
  const sort = Array.from(q).flatMap(([key, id]) => {
    const match = /^sort\[(\d+)\]\[id\]$/.exec(key)
    const field = TICKET_SORT_FIELDS.find((col) => col === id)
    return match && field ? [{ field, direction: q.get(`sort[${match[1]}][desc]`) === '1' ? -1 : 1 }] : []
  })
  rows.sort((a, b) => {
    for (const { field, direction } of sort) {
      const cmp = (a[field] - b[field]) * direction
      if (cmp) return cmp
    }
    return b.updated_at - a.updated_at
  })
  const { data, total } = paginate(rows, Number(q.get('current') ?? 1), Number(q.get('pageSize') ?? 20))
  return send(res, 200, { data: data.map(ticketRow), total })
}

// Only the ticket scenario owns mutable conversations, including the original user message.
function mockMessage(ticketId: number, id: number, admin: boolean, message: string, ts: number): TicketMessage {
  const userId = admin ? 1 : PAYOUT_USER_ID
  return {
    id, ticket_id: ticketId, user_id: userId, user: ticketUserBrief(userId),
    is_from_admin: admin, is_from_user: !admin, message, created_at: ts, updated_at: ts,
  }
}

let nextMessageId = 1000
function resetTicketFixture() {
  resetPayoutFixture('single')
  nextMessageId = 1000
  const now = nowTs()
  const created = now - 2 * DAY - 900
  payoutTickets[0].created_at = created
  TICKETS.length = 0
  TICKETS.push({
    id: 108, user_id: PAYOUT_USER_ID, subject: payoutTickets[0].subject!, level: 2, status: 0, reply_status: 0,
    created_at: created, updated_at: now - 900,
    messages: [
      mockMessage(108, 101, false, '您好，请问这笔佣金提现大概什么时候到账？', created),
      mockMessage(108, 102, true, '您好，已经收到您的提现申请。\n款项会在审核通过后发出。\n请留意收款账户的到账通知。\n如有其他问题，欢迎继续留言。', created + DAY),
      mockMessage(108, 103, false, '好的，收到后我会再确认，谢谢！', now - 900),
    ],
  }, {
    id: 109, user_id: PAYOUT_USER_ID, subject: '升级套餐后剩余流量如何结转到新的计费周期？', level: 1, status: 1, reply_status: 0,
    created_at: now - 3600, updated_at: now - 1800,
    messages: [
      mockMessage(109, 201, false, '我想升级套餐，之前剩下的流量还能用吗？', now - 3600),
      mockMessage(109, 202, true, '您好，升级时可在订单中查看折抵金额和新的流量额度。', now - 2700),
      mockMessage(109, 203, false, '已经找到订单明细了，谢谢！', now - 1800),
    ],
  }, {
    id: 110, user_id: PAYOUT_USER_ID, subject: '订阅配置咨询', level: 0, status: 0, reply_status: 1,
    created_at: now - 7200, updated_at: now - 7200 + 19 * 60,
    messages: Array.from({ length: 20 }, (_, i) => mockMessage(110, 301 + i, i % 2 === 1,
      i % 2 ? '请刷新订阅，确认已同步最新配置。' : '我已重新导入订阅，需要再刷新吗？', now - 7200 + i * 60)),
  })
}

async function mutateMockTicket(path: string, body: Json, res: ServerResponse) {
  const fail = (message: string) => send(res, 400, { status: 'fail', message, data: null, error: null })
  const id = path.endsWith('-message') || path === '/__mock/ticket-remove' ? body.ticket_id : body.id
  const ticket = TICKETS.find((row) => row.id === id)
  if (!ticket?.messages) return fail('工单不存在')
  const messages = ticket.messages
  if (path === '/ticket/reply') {
    messages.push(mockMessage(ticket.id, nextMessageId++, true, String(body.message), nowTs()))
    ticket.reply_status = 1
    ticket.updated_at = nowTs()
    return ok(res, true)
  }
  if (path === '/ticket/reopen' || path === '/ticket/close') {
    const status = path === '/ticket/close' ? 1 : 0
    if (!status) await new Promise((resolve) => setTimeout(resolve, 400))
    if (ticket.status !== status) {
      ticket.status = status
      ticket.updated_at = nowTs()
      const payout = payoutTickets.find((row) => row.ticket_id === id)
      if (payout) {
        payout.status = status
        if (payout.candidate_state !== 'settled') {
          payout.candidate_state = status ? 'closed_unsettled' : payout.settled_payout_count ? 'partially_settled' : 'pending'
        }
      }
    }
    if (status) return ok(res, true)
  } else {
    if (path !== '/__mock/ticket-remove') await new Promise((resolve) => setTimeout(resolve, path === '/ticket/delete-message' ? 800 : 400))
    const index = messages.findIndex((row) => row.id === body.message_id)
    if (index < 0) return fail('工单消息不存在')
    if (path === '/ticket/update-message') {
      const text = typeof body.message === 'string' ? body.message.trim() : ''
      if (!text || Buffer.byteLength(text) > 65535) {
        return send(res, 422, { message: text ? '消息内容不能超过 65535 字节' : '消息不能为空' })
      }
      if (messages[index].message !== text) Object.assign(messages[index], { message: text, updated_at: nowTs() })
    } else {
      const previous = messages.at(-1)?.user_id
      messages.splice(index, 1)
      const latest = messages.at(-1)
      ticket.reply_status = latest?.is_from_admin ? 1 : 0
      if (latest?.user_id !== previous) ticket.updated_at = nowTs()
    }
  }
  return ok(res, { ...ticketRow(ticket), messages })
}

// ------------------------------------------------------------------ http plumbing

/** filter[0][id]=email&filter[0][value]=eq:x -> [{ id, value }] */
function bracketFilters(q: URLSearchParams): { id: string; value: string }[] {
  const out: Record<string, { id: string; value: string }> = {}
  for (const [k, v] of q) {
    const m = k.match(/^filter\[(\d+)\]\[(id|value)\]$/)
    if (!m) continue
    out[m[1]] ??= { id: '', value: '' }
    out[m[1]][m[2] as 'id' | 'value'] = v
  }
  return Object.values(out)
}

function readBody(req: IncomingMessage): Promise<Json> {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (c: Buffer) => (raw += c.toString('utf8')))
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Json) : {})
      } catch {
        resolve({})
      }
    })
  })
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}
const ok = (res: ServerResponse, data: unknown) => send(res, 200, { status: 'success', message: '操作成功', data, error: null })
const notFound = (res: ServerResponse) => send(res, 404, { message: 'mock: no handler' })

const lastWrites: Record<string, Json> = {}

function paginate<T>(rows: T[], page: number, size: number) {
  return { total: rows.length, current_page: page, per_page: size, last_page: Math.max(1, Math.ceil(rows.length / size)), data: rows.slice((page - 1) * size, page * size) }
}


const affiliateMeta = { currency: 'CNY', currency_symbol: '¥' }
const withdrawMethods = ['支付宝', 'USDT']
const commissionBalances = new Map([[3711, 25000], [3720, 99999], [7002, -1200]])
const recordedCommissionWrites = new Map<string, { signature: string; result: CommissionUpdateResult }>()

const affiliateOrders: AffiliateOrderRow[] = ([
  'confirmed', 'pending_confirm', 'paying', 'order_unpaid', 'order_cancelled', 'order_discounted', 'no_commission', 'invalid', 'settled_zero',
] as const).map((state, i) => {
  const base = ORDERS[2]
  const buyer = USERS[i % 4]
  const inviter = USERS[i % 2 === 0 ? 4 : 1]
  const another = USERS[5]
  const created = at(-i - 1, 12)
  const status = state === 'order_unpaid' ? 0 : state === 'order_cancelled' ? 2 : state === 'order_discounted' ? 4 : state === 'paying' ? 1 : 3
  const paid = status !== 0 && status !== 2
  const logs = i === 0 ? [
    { id: 311, invite_user_id: inviter.id, invite_user_email: inviter.email, get_amount: 990, created_at: created + 3600 },
    { id: 312, invite_user_id: inviter.id, invite_user_email: inviter.email, get_amount: 990, created_at: created + 7200 },
    { id: 313, invite_user_id: another.id, invite_user_email: another.email, get_amount: 330, created_at: created + 7210 },
  ] : []
  return {
    order_id: i === 0 ? base.id : 8800 + i,
    trade_no: i === 0 ? base.trade_no : '20261129' + String(300000 + i) + 'abcdef0123456789',
    plan_id: base.plan_id, plan_name: planById(base.plan_id)?.name ?? null, order_type: base.type,
    period: base.period, order_status: status, user_id: buyer.id, user_email: buyer.email,
    invite_user_id: inviter.id, invite_user_email: inviter.email,
    buyer_current_invite_user_id: i === 0 ? another.id : inviter.id,
    buyer_current_invite_user_email: i === 0 ? another.email : inviter.email,
    total_amount: 9900, balance_amount: paid ? 1200 : 0, paid_amount: paid ? 11100 : 0, handling_amount: 300,
    order_commission_balance: paid && state !== 'no_commission' ? 1980 : 0,
    actual_commission_balance: i === 0 ? 2310 : null,
    logged_commission_total: logs.reduce((sum, log) => sum + log.get_amount, 0),
    commission_status: state === 'invalid' ? 3 : state === 'settled_zero' || state === 'confirmed' ? 2 : state === 'paying' ? 1 : 0,
    commission_state: state,
    commission_anomaly: i === 0 ? 'duplicate_payout_logs' : state === 'settled_zero' ? 'settled_without_log' : null,
    commission_logs: logs,
    created_at: created, paid_at: paid ? created + 120 : null, commission_confirmed_at: logs.at(-1)?.created_at ?? null,
  }
})

const affiliateInvites: InviteRow[] = Array.from({ length: 26 }, (_, i) => {
  const buyer = i < 6 ? USERS[i] : { id: 1024 + i, email: 'invitee' + (1024 + i) + '@example.com', created_at: at(-i - 1, 9) }
  const inviter = i === 2 ? USERS[5] : USERS[4]
  const attribution = i === 3 ? 'unassigned' : i === 1 ? 'reassigned' : i % 3 === 2 ? 'legacy_unknown' : 'invite_code'
  const original = attribution === 'reassigned' ? USERS[5] : inviter
  const hasCode = attribution === 'invite_code' || attribution === 'reassigned'
  const consumed = i % 2 === 0
  return {
    user_id: buyer.id, email: buyer.email, registered_at: buyer.created_at,
    invite_user_id: attribution === 'unassigned' ? null : inviter.id,
    invite_user_email: attribution === 'unassigned' ? null : inviter.email,
    register_invite_user_id: hasCode ? original.id : null, register_invite_user_email: hasCode ? original.email : null,
    register_invite_code_id: hasCode ? 15 : null, register_invite_code: hasCode ? 'AB12CD34' : null,
    attribution_source: attribution, has_consumed: consumed, order_count: consumed ? 3 : 1, paid_order_count: consumed ? 2 : 0,
    consumed_amount: consumed ? 19800 : 0, pending_commission: consumed ? 990 : 0, earned_commission: consumed ? 990 : 0,
    last_order_at: at(-i - 1, 12), last_paid_at: consumed ? at(-i - 1, 12, 5) : null,
  }
})

const affiliateLedger: LedgerRow[] = ([
  'withdraw_payout', 'commission_credit', 'admin_deduct', 'admin_add', 'transfer_to_balance', 'commission_credit', 'withdraw_payout',
] as const).map((type, i) => {
  const withdrawal = type === 'withdraw_payout'
  const credit = type === 'commission_credit'
  const transfer = type === 'transfer_to_balance'
  const amount = [-5000, 990, -1800, 5000, -2200, 990, -10000][i]
  const before = [30000, 1200, 29000, 24000, 26200, 25210, 35210][i]
  return {
    id: 501 - i, user_id: 3711, user_email: USERS[0].email, type, balance_account: i === 1 ? 'balance' : 'commission_balance',
    source: credit ? 'cron_commission' : transfer ? 'user_transfer' : 'admin_user_update',
    amount, abs_amount: Math.abs(amount), direction: amount < 0 ? 'out' : 'in', before_balance: before, after_balance: before + amount,
    admin_id: credit || transfer ? null : 1, admin_email: credit || transfer ? null : 'admin@example.com',
    ticket_id: withdrawal ? 8014 : null, ticket_status: withdrawal ? 0 : null,
    order_id: credit ? affiliateOrders[0].order_id : null, trade_no: credit ? affiliateOrders[0].trade_no : null,
    related_user_id: credit ? 1255 : null, related_user_email: credit ? USERS[2].email : null, distribution_level: credit ? 1 : null,
    withdraw_method: withdrawal ? 'USDT' : null, withdraw_account: withdrawal ? 'TQn9Y2kh7395ZqtxfsLPwAgwR1r6KcbLSE' : null,
    withdraw_account_masked: withdrawal ? 'TQn9****bLSE' : null,
    user_note: withdrawal ? '提现已分批打款，请查收。' : (i === 2 ? '人工核账调整' : null),
    admin_note: withdrawal ? '已核对收款账号。付款流水 202611290001，余款等待下一次打款。' : null,
    idempotency_key: credit || transfer ? null : '550e8400-e29b-41d4-a716-44665544000' + i,
    created_at: nowTs() - 1800 - i * DAY,
  }
})

const withdrawCandidates: WithdrawCandidate[] = [
  { ticket_id: 8013, subject: '[提现申请] 本工单由系统发出', status: 0, source: 'structured', withdraw_method: '支付宝', withdraw_account: '13812345678', withdraw_account_masked: '138****5678', requested_amount: 20000, balance_snapshot: 25000, settled_payout_count: 0, settled_payout_amount: 0, candidate_state: 'pending', created_at: nowTs() - 1200 },
  { ticket_id: 8014, subject: '[提现申请] USDT 分批打款', status: 0, source: 'structured', withdraw_method: 'USDT', withdraw_account: 'TQn9Y2kh7395ZqtxfsLPwAgwR1r6KcbLSE', withdraw_account_masked: 'TQn9****bLSE', requested_amount: 30000, balance_snapshot: 30000, settled_payout_count: 2, settled_payout_amount: 15000, candidate_state: 'partially_settled', created_at: nowTs() - DAY },
  { ticket_id: 8015, subject: '[提现申请] 历史工单', status: 0, source: 'legacy_ticket_heuristic', withdraw_method: null, withdraw_account: null, withdraw_account_masked: null, requested_amount: null, balance_snapshot: null, settled_payout_count: 0, settled_payout_amount: 0, candidate_state: 'pending', created_at: nowTs() - 2 * DAY },
]

const PAYOUT_USER_ID = 1080
const payoutCases = ['single', 'no-amount', 'multi', 'legacy-ticket', 'regular', 'none', 'self', 'slow', 'warnings',
  'failed', 'conflict', 'settled', 'closed', 'zero'] as const
type PayoutCase = typeof payoutCases[number]
let payoutCase: PayoutCase | null = null
let payoutInviter: number | null = null
let payoutTickets: WithdrawCandidate[] = []
let payoutLedger: CommissionContext['recent_ledger'] = []
const mockPayoutMessages = new Map<number, Json[]>()
let nextLedger = 1024

function resetPayoutFixture(fixture: PayoutCase) {
  payoutCase = fixture
  payoutInviter = 999999
  const before = USERS.findIndex(({ id }) => id === PAYOUT_USER_ID)
  if (before >= 0) USERS.splice(before, 1)
  USERS.unshift({ ...USERS.find(({ id }) => id === 3711)!, id: PAYOUT_USER_ID, email: fixture === 'self' ? 'admin@example.com' : 'alice@example.com' })
  commissionBalances.set(PAYOUT_USER_ID, fixture === 'zero' ? 0 : 21438)
  recordedCommissionWrites.clear()
  mockPayoutMessages.clear()
  delete lastWrites.update
  nextLedger = 1024
  for (let i = TICKETS.length - 1; i >= 0; i--) if (TICKETS[i].user_id === PAYOUT_USER_ID) TICKETS.splice(i, 1)
  const main: WithdrawCandidate = {
    ...withdrawCandidates[0], ticket_id: 108, subject: '[提现申请] 本工单由系统自动开启', balance_snapshot: 21438,
    created_at: nowTs() - 1800,
  }
  if (fixture === 'no-amount') main.requested_amount = null
  if (fixture === 'legacy-ticket') Object.assign(main, {
    source: 'legacy_ticket_heuristic', withdraw_method: null, withdraw_account: null, withdraw_account_masked: null, requested_amount: null,
  })
  if (fixture === 'settled') Object.assign(main, { settled_payout_amount: 20000, settled_payout_count: 1 })
  if (fixture === 'none' || fixture === 'regular') main.status = 1
  payoutTickets = [main]
  if (fixture === 'multi' || fixture === 'closed') payoutTickets.push({
    ...withdrawCandidates[1], ticket_id: 109, status: fixture === 'closed' ? 1 : 0,
    candidate_state: fixture === 'closed' ? 'closed_unsettled' : 'partially_settled',
  })
  for (const candidate of payoutTickets) TICKETS.push({
    id: candidate.ticket_id, user_id: PAYOUT_USER_ID, subject: candidate.subject!, status: candidate.status!, reply_status: 0,
    level: 2, created_at: candidate.created_at, updated_at: candidate.created_at,
  })
  if (fixture === 'regular') TICKETS.push({
    id: 110, user_id: PAYOUT_USER_ID, subject: '订阅配置咨询', status: 0, reply_status: 0, level: 1,
    created_at: nowTs() - 900, updated_at: nowTs() - 900,
  })
  payoutLedger = [{
    id: 1023, type: 'withdraw_payout', balance_account: 'commission_balance', amount: -5000,
    before_balance: 26438, after_balance: 21438, ticket_id: 107, withdraw_method: '支付宝',
    withdraw_account_masked: '138****5678', user_note: '已打款 50.00 元（支付宝）', admin_note: null,
    admin_email: 'admin@example.com', created_at: nowTs() - 2 * DAY,
  }]
}

function affiliatePage<T, S, M extends object>(rows: T[], summary: S, meta: M, q: URLSearchParams) {
  const { data: items, ...pagination } = paginate(rows, Number(q.get('current') ?? 1), Number(q.get('pageSize') ?? 20))
  return { items, pagination, summary, meta: { ...affiliateMeta, ...meta } }
}

function inAffiliateRange(timestamp: number, q: URLSearchParams) {
  return timestamp >= Number(q.get('start_at') ?? 0) && timestamp <= Number(q.get('end_at') ?? Infinity)
}

function filteredInvites(q: URLSearchParams) {
  const user = Number(q.get('user_id'))
  const inviter = Number(q.get('invite_user_id'))
  const attribution = q.get('attribution_source')
  const code = q.get('invite_code')
  const hasOrder = q.get('has_order')
  const rows = affiliateInvites.filter((row) =>
    (!user || row.user_id === user) && (!inviter || row.invite_user_id === inviter) &&
    (user || attribution === 'unassigned' || row.invite_user_id !== null) &&
    (!attribution || attribution === 'all' || attribution === row.attribution_source) &&
    (!code || code === row.register_invite_code) &&
    (!hasOrder || hasOrder === 'all' || row.has_consumed === (hasOrder === 'yes')) && inAffiliateRange(row.registered_at, q),
  )
  const consumed = rows.filter((row) => row.has_consumed).length
  return affiliatePage(rows, {
    total_invitees: rows.length, consumed_invitees: consumed, unconsumed_invitees: rows.length - consumed,
    total_paid_orders: rows.reduce((sum, row) => sum + row.paid_order_count, 0),
    total_consumed_amount: rows.reduce((sum, row) => sum + row.consumed_amount, 0),
    total_pending_commission: rows.reduce((sum, row) => sum + row.pending_commission, 0),
    total_earned_commission: rows.reduce((sum, row) => sum + row.earned_commission, 0),
  }, {}, q)
}

function filteredOrders(q: URLSearchParams) {
  const user = Number(q.get('user_id'))
  const inviter = Number(q.get('invite_user_id'))
  const status = q.get('order_status')
  const state = q.get('commission_state')
  const rows = affiliateOrders.filter((row) =>
    (!user || row.user_id === user) &&
    (!inviter || row.invite_user_id === inviter || row.commission_logs.some((log) => log.invite_user_id === inviter)) &&
    (q.get('only_invited') !== '0' || user) && row.trade_no.startsWith(q.get('trade_no') ?? '') &&
    (status === null || row.order_status === Number(status)) && (!state || state === 'all' || row.commission_state === state) &&
    inAffiliateRange(row.created_at, q),
  )
  const commission = (state: CommissionState) => rows.filter((row) => row.commission_state === state)
    .reduce((sum, row) => sum + (!inviter ? row.order_commission_balance : row.invite_user_id === inviter ? Math.round(row.order_commission_balance * 0.5) : 0), 0)
  const summary: OrderSummary = {
    scope: inviter ? 'inviter' : 'global', order_count: rows.length, paid_order_count: rows.filter((row) => row.paid_at).length,
    total_paid_amount: rows.reduce((sum, row) => sum + row.paid_amount, 0),
    pending_commission_total: commission('pending_confirm'), paying_commission_total: commission('paying'),
    confirmed_commission_total: rows.flatMap((row) => row.commission_logs).filter((log) => !inviter || log.invite_user_id === inviter).reduce((sum, log) => sum + log.get_amount, 0),
  }
  return affiliatePage(rows, summary, {}, q)
}

const ledgerCategories: Record<string, LedgerType[]> = {
  withdrawals: ['withdraw_payout'],
  deductions: ['withdraw_payout', 'admin_deduct', 'transfer_to_balance'],
  admin_ops: ['withdraw_payout', 'admin_deduct', 'admin_add'],
  credits: ['commission_credit'],
}

function filteredLedger(q: URLSearchParams) {
  const user = Number(q.get('user_id'))
  const admin = Number(q.get('admin_id'))
  const ticket = Number(q.get('ticket_id'))
  const type = q.get('type')
  const category = ledgerCategories[q.get('category') ?? '']
  const account = q.get('balance_account')
  const method = q.get('withdraw_method')
  const keyword = q.get('keyword')?.toLowerCase()
  const rows = affiliateLedger.filter((row) =>
    (!user || user === row.user_id) && (!admin || admin === row.admin_id) && (!ticket || ticket === row.ticket_id) &&
    (type ? type === row.type : !category || category.includes(row.type)) &&
    (!account || account === 'all' || account === row.balance_account) && (!method || method === row.withdraw_method) &&
    (!keyword || [row.user_note, row.admin_note, row.trade_no, row.withdraw_method].some((v) => v?.toLowerCase().includes(keyword))) &&
    inAffiliateRange(row.created_at, q),
  )
  const byType = (value: LedgerType) => rows.filter((row) => row.type === value)
  const sum = (items: LedgerRow[]) => items.reduce((total, row) => total + row.abs_amount, 0)
  const payout = byType('withdraw_payout'), deduct = byType('admin_deduct'), add = byType('admin_add'), transfer = byType('transfer_to_balance'), credit = byType('commission_credit')
  const direct = credit.filter((row) => row.balance_account === 'balance')
  return affiliatePage(rows, {
    total_count: rows.length,
    withdraw_payout_count: payout.length, withdraw_payout_amount: sum(payout),
    admin_deduct_count: deduct.length, admin_deduct_amount: sum(deduct), admin_add_count: add.length, admin_add_amount: sum(add),
    transfer_out_count: transfer.length, transfer_out_amount: sum(transfer), commission_credit_count: credit.length, commission_credit_amount: sum(credit),
    commission_credit_to_commission_count: credit.length - direct.length, commission_credit_to_commission_amount: sum(credit) - sum(direct),
    commission_credit_to_balance_count: direct.length, commission_credit_to_balance_amount: sum(direct),
  }, { withdraw_methods: withdrawMethods }, q)
}

function commissionContext(user: MockUser, ticketId: number): CommissionContext {
  const balance = commissionBalances.get(user.id) ?? 0
  const candidates = user.id === PAYOUT_USER_ID ? payoutTickets : user.id === 3711 ? withdrawCandidates : []
  const focused = candidates.find((ticket) => ticket.ticket_id === ticketId)
  const open = TICKETS.filter((ticket) => ticket.user_id === user.id && ticket.status === 0)
    .sort((a, b) => b.created_at - a.created_at || b.id - a.id)
  const summary = (ticket: MockTicket) => {
    const candidate = candidates.find((row) => row.ticket_id === ticket.id)
    return {
      ticket_id: ticket.id, subject: ticket.subject, status: ticket.status, reply_status: ticket.reply_status, level: ticket.level,
      created_at: ticket.created_at, source: candidate?.source ?? null, is_withdraw_ticket: !!candidate,
    }
  }
  const latest = open[0] ? summary(open[0]) : null
  const focusedOpen = open.find((row) => row.id === ticketId)
  const latestWithdraw = open.find((row) => candidates.some((candidate) => candidate.ticket_id === row.id))
  const defaultTicket = focusedOpen ?? latestWithdraw ?? open[0]
  const available = candidates.filter(({ candidate_state }) => candidate_state === 'pending' || candidate_state === 'partially_settled')
  const preferred = focused && available.includes(focused) ? focused : available[0]
  const remaining = preferred?.requested_amount == null ? null : Math.max(0, preferred.requested_amount - preferred.settled_payout_amount)
  const canExpand = !!preferred && remaining !== 0 && balance > 0
  return {
    user: { id: user.id, email: user.email, commission_balance: balance, commission_balance_yuan: balance / 100,
      invite_user_id: user.id === PAYOUT_USER_ID ? payoutInviter : null, invite_user_email: null },
    site_config: { ...affiliateMeta, withdraw_close: false, withdraw_methods: withdrawMethods, withdraw_limit_yuan: 200, withdraw_limit_cents: 20000 },
    focused_ticket: focused ? { ...focused, is_withdraw_ticket: true } : null,
    withdraw_tickets: candidates,
    recent_ledger: user.id === PAYOUT_USER_ID ? payoutLedger.slice(0, 5) : affiliateLedger.filter((row) => row.user_id === user.id && row.balance_account === 'commission_balance').slice(0, 5)
      .map(({ id, type, balance_account, amount, before_balance, after_balance, ticket_id, withdraw_method, withdraw_account_masked, user_note, admin_note, admin_email, created_at }) => ({
        id, type, balance_account, amount, before_balance, after_balance, ticket_id, withdraw_method, withdraw_account_masked, user_note, admin_note, admin_email, created_at,
      })),
    latest_open_ticket: latest,
    default_reply_ticket: defaultTicket ? {
      ...summary(defaultTicket),
      match_reason: focusedOpen ? 'focused_open_ticket' : latestWithdraw ? 'latest_open_withdraw_ticket' : 'latest_open_ticket',
      should_default_check: !!(focusedOpen || latestWithdraw),
    } : null,
    payout_defaults: {
      ticket_id: preferred?.ticket_id ?? null, withdraw_method: preferred?.withdraw_method ?? null,
      withdraw_account: preferred?.withdraw_account ?? null, withdraw_account_masked: preferred?.withdraw_account_masked ?? null,
      should_auto_expand: canExpand, suggested_payout_cents: canExpand && remaining !== null ? Math.min(balance, remaining) : null,
      remaining_requested_cents: remaining, clipped_by_balance: canExpand && remaining !== null && remaining > balance,
      reason: !preferred ? 'no_actionable_withdraw_ticket' : remaining === 0 ? 'requested_amount_already_settled' : balance <= 0
        ? 'insufficient_commission_balance' : preferred === focused ? 'focused_actionable_withdraw_ticket'
        : available.length >= 2 ? 'multiple_actionable_withdraw_tickets' : 'single_actionable_withdraw_ticket',
    },
  }
}

function sendCommissionResult(res: ServerResponse, commission_result: CommissionUpdateResult) {
  return send(res, 200, { status: 'success', message: '操作成功', data: true, error: null, commission_result })
}

async function updateMockCommission(body: Json, res: ServerResponse) {
  const target = body.commission_target_balance_cents
  const id = Number(body.id)
  const fixture = id === PAYOUT_USER_ID ? payoutCase : null
  if (fixture && 'invite_user_email' in body) payoutInviter = null
  if (typeof target !== 'number') {
    const user = fixture && userById(id)
    if (user && typeof body.email === 'string') user.email = body.email
    if (user && (typeof body.plan_id === 'number' || body.plan_id === null)) user.plan_id = body.plan_id
    return ok(res, true)
  }
  const expected = Number(body.commission_expected_balance_cents)
  const current = commissionBalances.get(id) ?? 0
  const key = String(body.commission_idempotency_key ?? '')
  const signature = JSON.stringify(Object.entries(body).sort(([a], [b]) => a.localeCompare(b)))
  const previous = recordedCommissionWrites.get(key)
  if (previous) {
    if (previous.signature === signature) {
      const { result } = previous
      return sendCommissionResult(res, { ...result, idempotent_replay: true, ticket_reply: {
        ...result.ticket_reply, status: 'skipped', reason: result.ticket_reply.requested ? 'idempotent_replay' : 'not_requested',
        message_id: null, notify_warnings: [],
      } })
    }
    return send(res, 409, { status: 'fail', message: '该幂等请求标识已被其他操作占用，请刷新页面后重试', data: { conflict_code: 'idempotency_key_conflict' }, error: null })
  }
  if (expected === 99999 || expected !== current || (fixture === 'conflict' && current === 21438)) {
    const latest = fixture === 'conflict' && current === 21438 ? 16438 : current === 99999 ? 87500 : current
    commissionBalances.set(id, latest)
    return send(res, 409, {
      status: 'fail', message: '该用户佣金余额已发生变化，请刷新确认最新余额后再提交',
      data: { conflict_code: 'commission_balance_changed', expected_commission_balance: expected, current_commission_balance: latest, current_commission_balance_yuan: latest / 100 },
      error: null,
    })
  }
  commissionBalances.set(id, target)
  const candidate = (fixture ? payoutTickets : withdrawCandidates).find((row) => row.ticket_id === body.commission_ticket_id)
  const ticket = TICKETS.find((row) => row.id === body.commission_reply_ticket_id && row.user_id === id)
  const requested = body.commission_auto_reply_ticket === true
  const type = body.commission_change_type === 'admin_add' ? 'admin_add' : body.commission_change_type === 'admin_deduct' ? 'admin_deduct' : 'withdraw_payout'
  const result: CommissionUpdateResult = {
    idempotent_replay: false, ledger_id: nextLedger++, type, amount: target - current, before_balance: current,
    after_balance: target, ticket_id: candidate?.ticket_id ?? null,
    withdraw_method: typeof body.commission_withdraw_method === 'string' ? body.commission_withdraw_method : null,
    withdraw_account_masked: typeof body.commission_withdraw_account === 'string' ? maskWithdrawAccount(body.commission_withdraw_account) : null,
    user_note: typeof body.commission_user_note === 'string' ? body.commission_user_note : null,
    user_note_auto_generated: false,
    ticket_reply: {
      requested, status: 'skipped', reason: requested ? ticket?.status === 1 ? 'ticket_closed' : 'no_open_ticket' : 'not_requested',
      ticket_id: ticket?.id ?? null, ticket_subject: ticket?.subject ?? null, message_id: null, notify_warnings: [],
    },
  }
  if (type === 'withdraw_payout' && !result.user_note) {
    const details = [result.withdraw_method, result.withdraw_account_masked && '账号 ' + result.withdraw_account_masked].filter(Boolean).join(' · ')
    result.user_note = '已打款 ' + ((current - target) / 100).toFixed(2) + ' 元' + (details ? '（' + details + '）' : '')
    result.user_note_auto_generated = true
  }
  if (fixture === 'slow') await new Promise((resolve) => setTimeout(resolve, 5500))
  if (requested && ticket?.status === 0 && fixture !== 'self') {
    if (fixture === 'failed') Object.assign(result.ticket_reply, { status: 'failed', reason: 'reply_write_failed' })
    else {
      const repliedAt = nowTs()
      const processedAt = `${dateKey(repliedAt)} ${new Date(repliedAt * 1000).toTimeString().slice(0, 5)}`
      const requestedCents = candidate?.requested_amount ?? 0
      const settledCents = (candidate?.settled_payout_amount ?? 0) + current - target
      const partial = candidate?.ticket_id === ticket.id && requestedCents > 0 && settledCents < requestedCents && target > 0
      const ending = partial
        ? `本笔为分批打款（本工单累计已打 ${fmtCents(settledCents)} / 申请 ${fmtCents(requestedCents)}），当前账户剩余佣金 ${fmtCents(target)}，后续打款完成后会继续同步。`
        : (target > 0 ? `当前剩余佣金 ${fmtCents(target)} 已保留在您的账户中，可继续累计使用。` : '') + '如确认收款无误，可随时关闭本工单；'
      const reply = { id: ticket.messages ? nextMessageId++ : result.ledger_id + 4500, user_id: 1, ticket_id: ticket.id, created_at: repliedAt, updated_at: repliedAt,
        is_from_user: false, is_from_admin: true, user: { id: 1, email: 'admin@example.com', is_admin: true, is_staff: false },
        message: [`您好，您的佣金提现已完成${partial ? '部分' : ''}打款，本次打款与佣金变动明细如下：`, '',
          `用户账号：${userById(id)?.email}`, `提现方式：${result.withdraw_method}`,
          ...(result.withdraw_account_masked ? [`收款账号：${result.withdraw_account_masked}`] : []),
          `本次打款：${fmtCents(current - target)}`, `扣除前佣金：${fmtCents(current)}`, `扣除后佣金：${fmtCents(target)}`,
          `流水编号：#${result.ledger_id}`, `处理时间：${processedAt}`,
          ...(!result.user_note_auto_generated && result.user_note ? [`打款说明：${result.user_note}`] : []),
          '', ending + '若尚未到账或对明细有疑问，请直接回复联系我们，感谢您的支持。'].join('\n'),
      }
      if (ticket.messages) ticket.messages.push(reply)
      else mockPayoutMessages.set(ticket.id, [...(mockPayoutMessages.get(ticket.id) ?? []), reply])
      ticket.reply_status = 1
      ticket.updated_at = reply.updated_at
      Object.assign(result.ticket_reply, { status: 'replied', reason: null, message_id: reply.id, notify_warnings: fixture === 'warnings' ? ['hook_failed'] : [] })
    }
  }
  if (fixture) {
    if (candidate) {
      candidate.settled_payout_amount += current - target
      candidate.settled_payout_count++
      candidate.candidate_state = candidate.requested_amount !== null && candidate.settled_payout_amount >= candidate.requested_amount ? 'settled' : 'partially_settled'
    }
    payoutLedger.unshift({ ...result, id: result.ledger_id, balance_account: 'commission_balance', admin_note: null,
      admin_email: 'admin@example.com', created_at: nowTs() })
  }
  if (key) recordedCommissionWrites.set(key, { signature, result })
  return sendCommissionResult(res, result)
}

function dateKey(ts: number) {
  const d = new Date(ts * 1000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

async function handle(path: string, q: URLSearchParams, req: IncomingMessage, res: ServerResponse, legacy: boolean) {
  const body = req.method === 'POST' ? await readBody(req) : {}
  const history = path.match(/^\/traffic-reset\/user\/(\d+)\/history$/)
  if (history) {
    const user = userById(Number(history[1]))
    if (!user) return send(res, 404, { message: 'No query results for model [App\\Models\\User]' })
    const limit = Math.min(50, Number(q.get('limit') ?? 10))
    const rows = LOGS.filter((l) => l.user_id === user.id)
      .sort((a, b) => b.at - a.at)
      .slice(0, limit)
      .map((l) => {
        const { id, reset_type, reset_type_name, reset_time, old_traffic, trigger_source, trigger_source_name, metadata } = logRow(l, true)
        return { id, reset_type, reset_type_name, reset_time, old_traffic, trigger_source, trigger_source_name, metadata }
      })
    const { id, email, reset_count, last_reset_at, next_reset_at } = user
    return send(res, 200, { data: { user: { id, email, reset_count, last_reset_at, next_reset_at }, history: rows } })
  }
  switch (path) {
    case '/plugin/getPlugins':
      return ok(res, [])
    case '/plan/fetch':
      return ok(res, PLANS.map(planRow))
    case '/ticket/fetch':
      return fetchMockTicket(q, res)
    case '/affiliate/invites':
      return legacy ? notFound(res) : ok(res, filteredInvites(q))
    case '/affiliate/orders':
      return legacy ? notFound(res) : ok(res, filteredOrders(q))
    case '/affiliate/ledger':
      return legacy ? notFound(res) : ok(res, filteredLedger(q))
    case '/user/commission/context': {
      if (legacy) return notFound(res)
      const user = userById(Number(q.get('user_id')))
      if (!user) return send(res, 400, { status: 'fail', message: '用户不存在', data: null, error: null })
      return ok(res, commissionContext(user, Number(q.get('ticket_id'))))
    }
    case '/user/fetch': {
      let rows = USERS
      for (const f of bracketFilters(q)) {
        const v = f.value.replace(/^(eq|like):/, '')
        if (f.id === 'id') rows = rows.filter((u) => u.id === Number(v))
        if (f.id === 'email') rows = rows.filter((u) => (f.value.startsWith('eq:') ? u.email === v : u.email.includes(v)))
      }
      return send(res, 200, paginate(rows.map(userRow), Number(q.get('current') ?? 1), Number(q.get('pageSize') ?? 20)))
    }
    case '/user/update':
      lastWrites.update = body
      console.log('[dev-mock] user/update', JSON.stringify(body))
      return updateMockCommission(body, res)
    case '/user/loginLog/fetch':
      return send(res, 200, paginate([], 1, 20))
    case '/user/trafficCycle/fetch':
    case '/user/trafficCycle/preview': {
      if (legacy) return notFound(res)
      const user = userById(Number(q.get('user_id') ?? q.get('id')))
      if (!user) return send(res, 400, { status: 'fail', message: '用户不存在', data: null, error: null })
      return ok(res, path.endsWith('fetch') ? timeline(user, q) : preview(user, q))
    }
    case '/traffic-reset/logs': {
      let rows = [...LOGS].sort((a, b) => b.at - a.at)
      const uid = q.get('user_id')
      const email = q.get('user_email')
      const reason = q.get('reason')
      const source = q.get('trigger_source')
      const start = q.get('start_date')
      const end = q.get('end_date')
      if (uid) rows = rows.filter((l) => l.user_id === Number(uid))
      if (email) rows = rows.filter((l) => userById(l.user_id)?.email.includes(email))
      if (source) rows = rows.filter((l) => l.source === source)
      if (start) rows = rows.filter((l) => dateKey(l.at) >= start)
      if (end) rows = rows.filter((l) => dateKey(l.at) <= end)
      if (!legacy && reason) rows = rows.filter((l) => logReason(l) === reason)
      if (!legacy && q.get('hide_noise') === '1') rows = rows.filter((l) => !logNoise(l))
      const page = Number(q.get('page') ?? 1)
      const size = Number(q.get('per_page') ?? 20)
      const p = paginate(rows.map((l) => logRow(l, legacy)), page, size)
      return send(res, 200, { data: p.data, pagination: { current_page: page, last_page: p.last_page, per_page: size, total: p.total } })
    }
    case '/order/fetch': {
      const page = Number(body.current ?? q.get('current') ?? 1)
      const size = Number(body.pageSize ?? q.get('pageSize') ?? 20)
      const rows = [...ORDERS].sort((a, b) => b.created_at - a.created_at).map((o) => {
        const r = orderRow(o)
        if (legacy) delete r.expires_at
        return r
      })
      return send(res, 200, paginate(rows, page, size))
    }
    case '/order/detail': {
      const o = ORDERS.find((x) => x.id === Number(body.id))
      if (!o) return send(res, 400, { status: 'fail', message: '订单不存在', data: null, error: null })
      return ok(res, { ...orderRow(o), commission_log: [] })
    }
    case '/order/assign': {
      lastWrites.assign = body
      console.log('[dev-mock] order/assign', JSON.stringify(body))
      const user = USERS.find((u) => u.email === String(body.email ?? '').trim().toLowerCase())
      if (!user) return send(res, 400, { status: 'fail', message: '该用户不存在', data: null, error: null })
      const tradeNo = `mock${Date.now().toString(16)}`
      const hours = Number(body.expire_hours ?? 72)
      ORDERS.unshift({
        id: ORDERS[0].id + 1,
        user_id: user.id,
        plan_id: Number(body.plan_id),
        type: 3,
        period: String(body.period),
        trade_no: tradeNo,
        total_amount: Number(body.total_amount ?? 0),
        status: 0,
        created_at: nowTs(),
        paid_at: null,
        expires_at: nowTs() + hours * 3600,
      })
      return ok(res, tradeNo)
    }
    default:
      return notFound(res)
  }
}

export function devMockApi(mode: string): Plugin {
  const legacy = mode === 'legacy'
  return {
    name: 'xboard-dev-mock',
    apply: 'serve',
    configureServer(server) {
      if (mode === 'ticket') resetTicketFixture()
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://mock.local')
        const path = url.pathname
        if (mode === 'ticket' && req.method === 'POST') {
          if (path === '/__mock/ticket-scenario') {
            resetTicketFixture()
            return ok(res, true)
          }
          if (path === '/__mock/ticket-remove') {
            return mutateMockTicket(path, {
              ticket_id: Number(url.searchParams.get('ticket_id')), message_id: Number(url.searchParams.get('message_id')),
            }, res)
          }
        }
        if (mode === 'payout' && path === '/__mock/payout-scenario' && req.method === 'POST') {
          const scenario = payoutCases.find((item) => item === url.searchParams.get('case'))
          if (!scenario) return send(res, 400, { message: 'Unknown payout fixture' })
          resetPayoutFixture(scenario)
          return ok(res, true)
        }
        if (path === '/__mock/last-writes') return send(res, 200, lastWrites)
        if (path === '/api/v2/passport/auth/login') return ok(res, { auth_data: 'Bearer dev-mock-token', is_admin: true })
        if (path === '/api/v2/user/info') return ok(res, { email: 'admin@example.com', avatar_url: '' })
        const m = path.match(/^\/api\/v2\/[^/]+(\/.*)$/)
        if (!m) return next()
        if (mode === 'ticket') {
          if (req.method === 'POST' && /^\/ticket\/(reply|close|reopen|update-message|delete-message)$/.test(m[1])) {
            return readBody(req).then((body) => mutateMockTicket(m[1], body, res))
              .catch((e: unknown) => send(res, 500, { message: String(e) }))
          }
          if (m[1] === '/stat/getStatUser') {
            const ts = at(-1)
            return send(res, 200, { data: [{
              id: 1, user_id: Number(url.searchParams.get('user_id')), server_rate: '1.00', u: GB, d: 2 * GB,
              record_type: 'd', record_at: ts, created_at: ts, updated_at: ts,
            }], total: 1 })
          }
        }
        handle(m[1], url.searchParams, req, res, legacy).catch((e: unknown) => send(res, 500, { message: String(e) }))
      })
      server.config.logger.info(`  [dev-mock] panel API mocked (${legacy ? 'legacy panel' : 'traffic cycle backend'})`)
    },
  }
}
