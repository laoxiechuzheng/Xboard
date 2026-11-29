import {
  AlertCircleOutline, BanOutline, CheckmarkCircleOutline, CloseCircleOutline, GiftOutline,
  GitCompareOutline, HelpCircleOutline, HourglassOutline, PieChartOutline, RemoveCircleOutline,
  SwapHorizontalOutline, SyncOutline, TicketOutline, TimeOutline, TrendingDownOutline, TrendingUpOutline, WalletOutline,
} from '@vicons/ionicons5'
import type { Component } from 'vue'
import type { AttributionSource, CandidateState, CommissionAnomaly, CommissionState, LedgerType } from '@/api/affiliate'

export interface StatusLabel {
  label: string
  type: 'default' | 'success' | 'warning' | 'error' | 'info'
  icon: Component
  hint?: string
}

export const commissionLabels: Record<CommissionState, StatusLabel> = {
  pending_confirm: { label: '待确认', type: 'warning', icon: TimeOutline, hint: '已付款，等待自动/手动确认' },
  paying: { label: '发放中', type: 'info', icon: SyncOutline, hint: '佣金状态为发放中，尚未写入返佣日志' },
  confirmed: { label: '已确认入账', type: 'success', icon: CheckmarkCircleOutline, hint: '已产生返佣入账日志' },
  settled_zero: { label: '已处理无入账', type: 'warning', icon: AlertCircleOutline, hint: '状态为有效但无入账日志' },
  invalid: { label: '佣金无效', type: 'error', icon: BanOutline, hint: '管理员标记无效' },
  order_discounted: { label: '已折抵未返佣', type: 'default', icon: SwapHorizontalOutline, hint: '升级折抵前未发放，系统不会再自动确认' },
  no_commission: { label: '无返佣资格', type: 'default', icon: RemoveCircleOutline, hint: '0 元单 / 首次返佣后的续费 / 无邀请人等' },
  order_unpaid: { label: '订单待支付', type: 'default', icon: HourglassOutline, hint: '未支付订单不计佣金' },
  order_cancelled: { label: '订单已取消', type: 'default', icon: CloseCircleOutline, hint: '已取消订单不计佣金' },
}

export const anomalyLabels: Record<CommissionAnomaly, { title: string; text: string }> = {
  duplicate_payout_logs: { title: '疑似重复发放', text: '同一收款人对该订单存在多条正额返佣日志，请核对佣金流水是否重复入账。' },
  marked_invalid_after_payout: { title: '发放后被标记无效', text: '订单佣金已标记无效，但此前已有返佣入账；如需扣回请在用户编辑中登记“手动调整扣除”。' },
  settled_without_log: { title: '有效但无入账记录', text: '佣金状态为有效，却没有任何返佣日志（可能分销比例为 0 或状态被手工修改）。' },
}

export const attributionLabels: Record<AttributionSource, StatusLabel> = {
  invite_code: { label: '邀请码注册', type: 'success', icon: TicketOutline },
  reassigned: { label: '后台改绑', type: 'warning', icon: GitCompareOutline },
  legacy_unknown: { label: '未记录（历史邀请）', type: 'default', icon: HelpCircleOutline },
  unassigned: { label: '无上级', type: 'default', icon: RemoveCircleOutline },
}

export const ledgerLabels: Record<LedgerType, StatusLabel & { direction: 'in' | 'out' }> = {
  withdraw_payout: { label: '提现打款', type: 'warning', icon: WalletOutline, direction: 'out' },
  admin_deduct: { label: '手动扣除', type: 'error', icon: TrendingDownOutline, direction: 'out' },
  admin_add: { label: '手动增加', type: 'success', icon: TrendingUpOutline, direction: 'in' },
  transfer_to_balance: { label: '划转至余额', type: 'info', icon: SwapHorizontalOutline, direction: 'out' },
  commission_credit: { label: '返佣入账', type: 'success', icon: GiftOutline, direction: 'in' },
}

export const candidateLabels: Record<CandidateState, StatusLabel> = {
  pending: { label: '待打款', type: 'warning', icon: TimeOutline },
  partially_settled: { label: '部分已打款', type: 'info', icon: PieChartOutline },
  settled: { label: '已打款', type: 'success', icon: CheckmarkCircleOutline },
  closed_unsettled: { label: '已关闭未打款', type: 'default', icon: CloseCircleOutline },
}

export const sourceLabels: Readonly<Record<string, string>> = {
  admin_user_update: '后台编辑用户',
  legacy_user_update: '旧版后台编辑',
  user_transfer: '用户自助划转',
  cron_commission: '定时返佣',
}

export const balanceHint = '站点关闭提现时返佣直接入账消费余额；此行的变动前/后仅为入账瞬间的消费余额快照，不属于佣金余额链。'
export const legacyHint = '上线前创建的提现工单，未记录提现方式与金额，仅供参考。'
