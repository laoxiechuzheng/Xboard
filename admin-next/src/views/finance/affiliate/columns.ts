import { defineComponent, h, type Component, type PropType, type VNodeChild } from 'vue'
import { NButton, NDropdown, NIcon, NTag, NTooltip, type DataTableColumns } from 'naive-ui'
import { ArrowForwardOutline, CardOutline, EllipsisHorizontal, GitCompareOutline, WarningOutline } from '@vicons/ionicons5'
import type { AffiliateOrderRow, InviteRow, LedgerRow } from '@/api/affiliate'
import { findEnum, ORDER_STATUS, ORDER_TYPE } from '@/api/order'
import { PERIOD_BY_LEGACY, type LegacyPeriod } from '@/api/plan'
import CopyText from '@/components/CopyText.vue'
import { formatTime } from '@/utils/format'
import { anomalyLabels, attributionLabels, balanceHint, commissionLabels, ledgerLabels, type StatusLabel } from './labels'
import { fmtCents, signedCents } from './money'
import OrderExpand from './OrderExpand.vue'
import LedgerExpand from './LedgerExpand.vue'

const icon = (component: Component, size: number, attrs = {}) => h(NIcon, { size, 'aria-hidden': true, ...attrs }, { default: () => h(component) })
const tip = (text: string, trigger: () => VNodeChild) => h(NTooltip, null, { trigger, default: () => text })
const tag = (value: StatusLabel | undefined, size: 'small' | 'tiny' = 'small') => value
  ? h(NTag, { size, round: true, bordered: false, type: value.type }, { default: () => value.label, icon: () => icon(value.icon, 13) })
  : '—'

export const StatusTag = defineComponent({
  props: { value: { type: Object as PropType<StatusLabel>, required: false } },
  setup: (props) => () => props.value?.hint ? tip(props.value.hint, () => tag(props.value)) : tag(props.value),
})
export const BalanceTag = defineComponent({
  setup: () => () => tip(balanceHint, () => tag({ label: '直入消费余额', type: 'info', icon: CardOutline }, 'tiny')),
})
export const ReassignedIcon = defineComponent({
  props: { email: String },
  setup: (props) => () => tip('购买人当前已改绑至 ' + (props.email ?? '无上级'), () => icon(GitCompareOutline, 14, { class: 'af-warning', 'aria-hidden': undefined, 'aria-label': '购买人当前已改绑' })),
})
const exactOrderStatus = (status: number) => findEnum(ORDER_STATUS, status)
export const orderStatusLabel = (status: number) => exactOrderStatus(status)?.label ?? '—'
export const shortTrade = (value: string) => value.length > 17 ? value.slice(0, 10) + '…' + value.slice(-6) : value
export const ledgerOperator = (row: LedgerRow) =>
  row.admin_email ?? (row.source === 'cron_commission' ? '系统（定时返佣）' : row.source === 'user_transfer' ? '用户本人' : '—')

const meta = (text: string) => h('div', { class: 'af-meta' }, text)
const money = (value: number, className = '') => h('span', { class: ['af-num', className] }, fmtCents(value))
const time = (value: number | null) => h('span', { class: 'af-num' }, formatTime(value, false))
const button = (label: string, click: () => void, className?: string) =>
  h(NButton, { text: true, size: 'small', type: 'primary', class: className, onClick: click }, { default: () => label })
const idText = (id: number | null, email: string | null, click: (id: number) => void, extra?: VNodeChild) => id === null
  ? h('div', { class: 'af-inline' }, [h('span', { class: 'af-meta' }, '无上级'), extra])
  : h('div', [
    h('div', { class: 'af-inline' }, [button(email ?? '#' + id, () => click(id), 'af-identity-link'), extra]),
    email ? h('span', { class: 'af-meta af-mono' }, '#' + id) : null,
  ])

export interface InviteActions {
  user: (id: number) => void
  inviter: (id: number) => void
  orders: (row: InviteRow) => void
  invited: (row: InviteRow) => void
  ledger: (row: InviteRow) => void
  manage: (row: InviteRow) => void
}

export function inviteColumns(actions: InviteActions): DataTableColumns<InviteRow> {
  const options = [
    { key: 'invited', label: 'TA 邀请的用户' },
    { key: 'ledger', label: '扣除与提现记录' },
    { key: 'manage', label: '在用户管理中打开' },
  ] as const
  return [
    { title: '被邀用户', key: 'user', width: 230, render: (row) => idText(row.user_id, row.email, actions.user) },
    { title: '当前邀请人', key: 'inviter', width: 220, render: (row) => h('div', [
      idText(row.invite_user_id, row.invite_user_email, actions.inviter),
      row.attribution_source === 'reassigned' ? meta('原注册邀请人：' + (row.register_invite_user_email ?? (row.register_invite_user_id ? '#' + row.register_invite_user_id : '—'))) : null,
    ]) },
    { title: '注册归因', key: 'attribution', width: 170, render: (row) => h('div', { class: 'af-inline af-wrap' }, [
      tag(attributionLabels[row.attribution_source]),
      row.register_invite_code ? h('code', { class: 'af-code' }, row.register_invite_code) : null,
    ]) },
    { title: '消费', key: 'consumption', width: 140, align: 'right', render: (row) => h('div', [
      money(row.consumed_amount), meta(row.paid_order_count + ' / ' + row.order_count + ' 单已付'),
    ]) },
    { title: '待确认佣金', key: 'pending', width: 110, align: 'right', render: (row) => money(row.pending_commission, row.pending_commission ? '' : 'af-meta') },
    { title: '已确认佣金', key: 'earned', width: 110, align: 'right', render: (row) => money(row.earned_commission, row.earned_commission > 0 ? 'af-success' : '') },
    { title: '注册时间', key: 'registered_at', width: 150, render: (row) => time(row.registered_at) },
    { title: '最近下单', key: 'last_order_at', width: 150, render: (row) => row.last_order_at ? tip('最近支付：' + formatTime(row.last_paid_at), () => time(row.last_order_at)) : '—' },
    { title: '操作', key: 'actions', width: 130, fixed: 'right', render: (row) => h('div', { class: 'af-inline' }, [
      button('TA 的订单 →', () => actions.orders(row)),
      h(NDropdown, { options: [...options], trigger: 'click', onSelect: (key: 'invited' | 'ledger' | 'manage') => actions[key](row) }, {
        default: () => h(NButton, { text: true, size: 'small', 'aria-label': '更多操作' }, { icon: () => icon(EllipsisHorizontal, 16) }),
      }),
    ]) },
  ]
}

export interface OrderActions {
  user: (id: number) => void
  inviter: (id: number) => void
  order: (number: string) => void
}

export function orderColumns(actions: OrderActions): DataTableColumns<AffiliateOrderRow> {
  return [
    { type: 'expand', width: 40, expandable: () => true, renderExpand: (row) => h(OrderExpand, { row }) },
    { title: '订单号', key: 'trade_no', width: 210, render: (row) => h('div', { class: 'af-inline' }, [
      button(row.trade_no, () => actions.order(row.trade_no), 'af-order-link'), h(CopyText, { text: row.trade_no, display: '' }),
    ]) },
    { title: '购买人', key: 'user', width: 210, render: (row) => idText(row.user_id, row.user_email, actions.user) },
    { title: '下单时邀请人', key: 'inviter', width: 210, render: (row) => idText(row.invite_user_id, row.invite_user_email, actions.inviter,
      row.buyer_current_invite_user_id !== row.invite_user_id ? h(ReassignedIcon, { email: row.buyer_current_invite_user_email ?? undefined }) : undefined,
    ) },
    { title: '套餐 / 周期', key: 'plan', width: 160, render: (row) => h('div', [
      h('div', { class: 'af-truncate', title: row.plan_name ?? undefined }, row.plan_name ?? '—'),
      meta([row.period && (PERIOD_BY_LEGACY[row.period as LegacyPeriod]?.orderLabel ?? row.period), findEnum(ORDER_TYPE, row.order_type)?.label].filter(Boolean).join(' · ')),
    ]) },
    { title: '实付金额', key: 'paid', width: 120, align: 'right', render: (row) => h('div', [
      money(row.paid_amount), row.balance_amount > 0 ? meta('余额抵 ' + fmtCents(row.balance_amount)) : null,
    ]) },
    { title: '订单状态', key: 'order_status', width: 90, render: (row) => {
      const state = exactOrderStatus(row.order_status)
      return state ? h(NTag, { size: 'small', round: true, bordered: false, type: state.value === 2 ? 'default' : state.type }, { default: () => state.label }) : '—'
    } },
    { title: '订单佣金', key: 'commission', width: 110, align: 'right', render: (row) => money(row.order_commission_balance) },
    { title: '已入账', key: 'credited', width: 110, align: 'right', render: (row) => money(row.logged_commission_total, row.logged_commission_total > 0 ? 'af-success' : '') },
    { title: '佣金状态', key: 'commission_state', width: 150, render: (row) => h('div', { class: 'af-inline' }, [
      h(StatusTag, { value: commissionLabels[row.commission_state] }),
      row.commission_anomaly && anomalyLabels[row.commission_anomaly]
        ? tip(anomalyLabels[row.commission_anomaly].title, () => icon(WarningOutline, 15, { class: 'af-error', 'aria-hidden': undefined, 'aria-label': '存在佣金异常' }))
        : null,
    ]) },
    { title: '下单时间', key: 'created_at', width: 150, render: (row) => time(row.created_at) },
  ]
}

export const LedgerAmount = defineComponent({
  props: { row: { type: Object as PropType<LedgerRow>, required: true } },
  setup: (props) => () => {
    const row = props.row
    const label = (row.direction === 'out' ? '扣减 ' : '增加 ') + (Math.abs(row.amount) / 100).toFixed(2) + ' 元'
    return h('span', {
      class: ['af-num', 'af-ledger-amount', row.direction === 'in' ? 'af-success' : row.type === 'withdraw_payout' ? 'af-warning' : 'af-error'],
      'aria-label': label,
    }, signedCents(row.amount))
  },
})

export const TicketStatus = defineComponent({
  props: { status: Number },
  setup: (props) => () => props.status === 0 || props.status === 1 ? h('span', { class: ['af-ticket-status', props.status === 0 ? 'active' : ''] }, props.status === 0 ? '开启' : '已关闭') : null,
})

export interface LedgerActions {
  user: (id: number) => void
  ticket: (row: LedgerRow) => void
  order: (number: string) => void
}

export function ledgerColumns(actions: LedgerActions): DataTableColumns<LedgerRow> {
  return [
    { type: 'expand', width: 40, expandable: () => true, renderExpand: (row) => h(LedgerExpand, { row }) },
    { title: '时间', key: 'created_at', width: 150, render: (row) => time(row.created_at) },
    { title: '用户', key: 'user', width: 210, render: (row) => idText(row.user_id, row.user_email, actions.user) },
    { title: '类型', key: 'type', width: 170, render: (row) => h('div', { class: 'af-inline af-wrap' }, [
      tag(ledgerLabels[row.type]), row.balance_account === 'balance' ? h(BalanceTag) : null,
    ]) },
    { title: '金额', key: 'amount', width: 120, align: 'right', render: (row) => h(LedgerAmount, { row }) },
    { title: '余额变动', key: 'balances', width: 190, render: (row) => {
      const direct = row.balance_account === 'balance'
      const line = () => h('span', { class: ['af-inline', 'af-num', 'af-balance', direct && 'af-meta'] }, [
        fmtCents(row.before_balance), icon(ArrowForwardOutline, 12, { class: 'af-meta' }), direct ? h('sup', '*') : null, fmtCents(row.after_balance),
      ])
      return direct ? tip(balanceHint, line) : line()
    } },
    { title: '关联', key: 'relation', width: 170, render: (row) => h('div', [
      row.ticket_id ? h('div', { class: 'af-inline' }, [button('工单 #' + row.ticket_id, () => actions.ticket(row)), h(TicketStatus, { status: row.ticket_status ?? undefined })]) : null,
      row.trade_no ? button('…' + row.trade_no.slice(-6), () => actions.order(row.trade_no!), 'af-mono') : null,
      row.related_user_email ? meta('来自 ' + row.related_user_email) : null,
      row.distribution_level ? h(NTag, { size: 'tiny' }, { default: () => 'L' + row.distribution_level }) : null,
      !row.ticket_id && !row.trade_no && !row.related_user_email && !row.distribution_level ? '—' : null,
    ]) },
    { title: '提现方式 / 账号', key: 'withdraw', width: 170, render: (row) => h('div', [
      row.withdraw_method ?? '—', row.withdraw_account_masked ? h('div', { class: 'af-meta af-mono' }, row.withdraw_account_masked) : null,
    ]) },
    { title: '用户可见说明', key: 'user_note', width: 200, ellipsis: { tooltip: true }, render: (row) => row.user_note ?? '—' },
    { title: '操作人', key: 'operator', width: 180, render: (row) => h('div', [
      ledgerOperator(row), row.admin_email && row.admin_id ? meta('#' + row.admin_id) : null,
    ]) },
  ]
}
