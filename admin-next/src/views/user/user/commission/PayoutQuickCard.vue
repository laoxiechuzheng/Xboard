<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, useId, watch } from 'vue'
import { NAlert, NButton, NIcon, NInput, NInputNumber, NSelect, NTag, NTooltip } from 'naive-ui'
import {
  AlertCircle, CashOutline, CheckmarkCircle, CheckmarkCircleOutline, CheckmarkOutline,
  ChevronDownOutline, ChevronUpOutline, EyeOutline, InformationCircle, InformationCircleOutline, LockClosedOutline,
  OpenOutline, PauseCircleOutline, RepeatOutline, ShieldCheckmarkOutline, WalletOutline, WarningOutline,
} from '@vicons/ionicons5'
import type { CommissionContext, PayoutDefaults } from '@/api/affiliate'
import { ApiError } from '@/api/http'
import { updateUserRaw, type CommissionUpdateResult } from '@/api/user'
import { candidateLabels } from '@/views/finance/affiliate/labels'
import { fmtCents, maskWithdrawAccount } from '@/views/finance/affiliate/money'
import { message } from '@/utils/discrete'
import { uuidv4 } from '@/utils/uuid'
import AutoReplyTicketCard from './AutoReplyTicketCard.vue'
import CompareStrip from './CompareStrip.vue'
import RecentLedger from './RecentLedger.vue'
import WithdrawTicketPicker from './WithdrawTicketPicker.vue'
import {
  appendPhrase, buildDefaultPayoutUserNote, buildPayoutReplyPreview, buildQuickPayoutPayload, canReply, duplicateWarning,
  initialPayoutPresentation, intentFingerprint, isActionable, orderedCandidates, parseCommissionConflict, parseCommissionYuanCents, payoutBlocker,
  payoutFeedback, payoutPanelState, payoutTargetCents, resolveReplyTarget, suggestDeductCents, yuanToCents,
  type CommissionField, type Conflict, type ContextState, type QuickPayoutState,
} from './commissionForm'
import { usePayoutTick } from './usePayoutTick'
import './payout-motion.css'

const props = defineProps<{
  userId: number; userEmail: string; isSelf: boolean; ctx: CommissionContext | null; ctxState: ContextState
  baselineCents: number | null; focusedTicketId: number | null; paused: boolean; drawerSaving: boolean
  otherDirtyCount: number; reloadContext: () => Promise<boolean>
}>()
const emit = defineEmits<{
  paying: [boolean]; paid: [number]; 'restore-amount': []; 'close-drawer': [number?]
  'draft-change': [number | null]; 'expanded-change': [boolean]
}>()
const icons = { success: CheckmarkCircle, repeat: RepeatOutline, info: InformationCircle, warning: AlertCircle }
const id = useId()
const root = ref<HTMLElement>()
const body = ref<HTMLElement>()
const resultActions = ref<HTMLElement>()
const noteInput = ref<InstanceType<typeof NInput>>()
const expanded = ref(false)
const picker = ref(false)
const editMethod = ref(false)
const editAdminNote = ref(false)
const autoEnter = ref(false)
const prefilled = ref(false)
const paying = ref(false)
const waiting = ref(false)
const adopting = ref(false)
const result = ref<CommissionUpdateResult | null>(null)
const legacyResult = ref(false)
const conflict = ref<Conflict | null>(null)
const adoptFailed = ref(false)
const payoutCents = ref<number | null>(null)
const amountInputYuan = ref<number | null>(null)
const selectedTicketId = ref<number | null>(null)
const method = ref('')
const account = ref('')
const userNote = ref('')
const adminNote = ref('')
const autoReplyTicket = ref(false)
const manuallySelected = ref(false)
const amountTouched = ref(false)
let key: string | null = null
let fingerprint: string | null = null
let lastMethod = ''
let lastAccount = ''
let initialized = false
let alive = true
let waitTimer: ReturnType<typeof setTimeout> | undefined
let pendingFocus: 'amount' | 'pay' | 'heading' | null = null
type ErrorField = CommissionField | 'balance' | 'ticket' | 'reply'
const fieldErrors = reactive<Partial<Record<ErrorField, string>>>({})
const fieldMap: Record<string, ErrorField> = {
  commission_withdraw_method: 'method', commission_withdraw_account: 'account',
  commission_user_note: 'userNote', commission_admin_note: 'adminNote',
  commission_ticket_id: 'ticket', commission_target_balance_cents: 'balance', commission_expected_balance_cents: 'balance',
  commission_balance: 'balance', commission_auto_reply_ticket: 'reply', commission_reply_ticket_id: 'reply',
}

const defaults = computed(() => props.ctx?.payout_defaults)
const baseline = computed(() => props.baselineCents ?? 0)
const initialPresentation = computed(() => initialPayoutPresentation(defaults.value))
const candidates = computed(() => orderedCandidates(props.ctx))
const selected = computed(() => candidates.value.find((ticket) => ticket.ticket_id === selectedTicketId.value))
const remaining = computed(() => selected.value?.requested_amount == null ? null : Math.max(0, selected.value.requested_amount - selected.value.settled_payout_amount))
const selectedLabel = computed(() => selected.value ? candidateLabels[selected.value.candidate_state] : null)
const replyTarget = computed(() => resolveReplyTarget(props.ctx, selected.value, manuallySelected.value, props.isSelf))
const methods = computed(() => [...new Set([...(props.ctx?.site_config.withdraw_methods ?? []), method.value].filter(Boolean))]
  .map((value) => ({ label: value, value })))
const legacyTicket = computed(() => selected.value?.source === 'legacy_ticket_heuristic')
const methodOpen = computed(() => editMethod.value || !method.value.trim() || !!fieldErrors.method || !!fieldErrors.account)
const adminOpen = computed(() => editAdminNote.value || !!fieldErrors.adminNote)
const phase = computed(() => {
  if (result.value || legacyResult.value) return 'result'
  if (props.paused && selectedTicketId.value !== null) return 'paused'
  if (selectedTicketId.value === null || (props.ctxState !== 'ready' && !conflict.value)) return 'hidden'
  if (expanded.value) return 'expanded'
  if (initialPresentation.value === 'disabled' || (baseline.value <= 0 && initialPresentation.value !== 'settled')) return 'disabled'
  return initialPresentation.value === 'settled' ? 'settled' : 'collapsed'
})
const target = computed(() => payoutTargetCents(baseline.value, payoutCents.value ?? 0))
const invalidAmount = computed(() => payoutCents.value !== null && (payoutCents.value <= 0 || target.value < 0))
const validAmount = computed(() => payoutCents.value !== null && !invalidAmount.value)
const state = computed<QuickPayoutState>(() => ({
  baselineCents: baseline.value, payoutCents: payoutCents.value, ctxState: props.ctxState, conflict: conflict.value,
  selectedTicketId: selectedTicketId.value, method: method.value, account: account.value, userNote: userNote.value,
  adminNote: adminNote.value, key, autoReplyTicket: autoReplyTicket.value && canReply(replyTarget.value),
  replyTicketId: canReply(replyTarget.value) ? replyTarget.value.ticket_id : null,
}))
const blocker = computed(() => payoutBlocker(state.value, props.drawerSaving))
const serverBlocker = computed(() => Object.values(fieldErrors).find(Boolean))
const whyDisabled = computed(() => serverBlocker.value || blocker.value.message)
const previewDisabledReason = computed(() => !validAmount.value ? '请先输入有效打款金额'
  : !method.value.trim() ? '请先填写提现方式' : '')
const replyPreview = computed(() => validAmount.value && method.value.trim() && canReply(replyTarget.value) ? buildPayoutReplyPreview({
  email: props.userEmail, method: method.value, account: account.value, baseline: baseline.value, payoutCents: payoutCents.value!,
  selectedTicketId: selectedTicketId.value, replyTarget: replyTarget.value, requested: selected.value?.requested_amount ?? null,
  settled: selected.value?.settled_payout_amount ?? 0, userNote: userNote.value,
}) : null)
const defaultNote = computed(() => buildDefaultPayoutUserNote(payoutCents.value, method.value, account.value))
const { key: noteTick, active: noteTickActive } = usePayoutTick(() => defaultNote.value)
const duplicate = computed(() => duplicateWarning(props.ctx?.recent_ledger ?? [], selectedTicketId.value, Math.floor(Date.now() / 1000)))
const feedback = computed(() => result.value ? payoutFeedback(result.value) : null)
const followTicket = computed(() => result.value?.ticket_reply.ticket_id ?? result.value?.ticket_id ?? selectedTicketId.value)
const canFollow = computed(() => followTicket.value !== null && !!result.value
  && ['replied', 'failed'].includes(result.value.ticket_reply.status))
const canRepeat = computed(() => props.ctxState === 'ready' && defaults.value?.should_auto_expand && baseline.value > 0)
const chipRemaining = computed(() => remaining.value === null ? null : Math.min(remaining.value, baseline.value))
const amountFeedback = computed(() => {
  const cents = payoutCents.value
  const left = remaining.value
  if (fieldErrors.balance) return { text: fieldErrors.balance, tone: 'error' } as const
  if (cents === null) return { text: '输入后实时计算扣后余额' }
  if (cents <= 0) return { text: '打款金额需大于 ¥0.00', tone: 'error' } as const
  if (target.value < 0) return { text: `超过当前佣金 ${fmtCents(baseline.value)}，最多可扣 ${fmtCents(baseline.value)}`, tone: 'error' } as const
  if (left === null) return { text: '' }
  if (!amountTouched.value && left > baseline.value && cents === baseline.value) {
    return { text: `申请剩余 ${fmtCents(left)} 超过当前佣金，已按余额上限填入`, tone: 'warning' } as const
  }
  if (cents === left) return { text: '与申请剩余额一致', tone: 'success' } as const
  if (cents < left) return { text: `本次少于申请剩余 ${fmtCents(left)}，将按分批打款处理`, tone: 'info' } as const
  return { text: `本次超过申请剩余 ${fmtCents(left)}，请确认打款金额`, tone: 'warning' } as const
})
const amountStatus = computed(() => fieldErrors.balance || invalidAmount.value ? 'error'
  : payoutCents.value !== null && remaining.value !== null && payoutCents.value > remaining.value ? 'warning' : undefined)
const amountTheme = { peers: { Input: { borderFocus: '1px solid var(--warning-color)',
  borderHover: '1px solid color-mix(in srgb, var(--warning-color) 60%, var(--border-color))',
  boxShadowFocus: '0 0 0 3px color-mix(in srgb, var(--warning-color) 18%, transparent)' } } }
const countCodePoints = (value: string) => [...value].length

function clearErrors() {
  for (const name of Object.keys(fieldErrors) as ErrorField[]) delete fieldErrors[name]
}

function populate(next: PayoutDefaults, preserveDetails = false) {
  selectedTicketId.value = next.ticket_id
  manuallySelected.value = false
  if (!preserveDetails || !method.value) method.value = next.withdraw_method ?? ''
  if (!preserveDetails || !account.value) account.value = next.withdraw_account ?? ''
  lastMethod = next.withdraw_method ?? ''
  lastAccount = next.withdraw_account ?? ''
  payoutCents.value = next.suggested_payout_cents
  amountInputYuan.value = payoutCents.value === null ? null : payoutCents.value / 100
  prefilled.value = payoutCents.value !== null
  amountTouched.value = false
  autoReplyTicket.value = canReply(replyTarget.value) && replyTarget.value.shouldDefaultCheck
  expanded.value = initialPayoutPresentation(next) === 'expanded'
  if (expanded.value && payoutCents.value === null) pendingFocus = 'amount'
}

watch(defaults, (next) => {
  if (initialized || next?.ticket_id == null) return
  initialized = true
  autoEnter.value = initialPayoutPresentation(next) === 'expanded'
  populate(next)
}, { immediate: true })
watch(() => {
  const reply = replyTarget.value
  return canReply(reply) ? `${reply.kind}:${reply.ticket_id}:${reply.shouldDefaultCheck}` : reply.kind
}, () => {
  autoReplyTicket.value = !adopting.value && canReply(replyTarget.value) && replyTarget.value.shouldDefaultCheck
  delete fieldErrors.reply
})
watch(() => [phase.value, validAmount.value, payoutCents.value] as const, ([view, valid, cents]) => {
  emit('draft-change', valid && view !== 'result' && view !== 'hidden' && view !== 'paused' ? cents : null)
  emit('expanded-change', view === 'expanded')
}, { immediate: true })
watch([body, () => props.drawerSaving], () => { if (body.value) void nextTick(moveFocus) }, { flush: 'post' })
watch(resultActions, (actions) => {
  if (!actions) return
  const focus = actions.querySelector<HTMLElement>('[data-result-focus]')
  focus?.focus({ preventScroll: true })
  scrollIntoView('nearest')
}, { flush: 'post' })
onBeforeUnmount(() => { alive = false; clearTimeout(waitTimer) })

function scrollIntoView(block: ScrollLogicalPosition) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  root.value?.scrollIntoView({ block, behavior: reduced ? 'auto' : 'smooth' })
}

function moveFocus() {
  if (!pendingFocus || props.paused || props.drawerSaving || !body.value) return
  const selectors = { amount: '.amount-input input', pay: '.pay-button:not(:disabled)', heading: 'h3' }
  const fallback = pendingFocus === 'pay' ? body.value.querySelector<HTMLElement>('.amount-input input') : null
  const element = body.value.querySelector<HTMLElement>(selectors[pendingFocus]) ?? fallback
  element?.focus({ preventScroll: true })
  pendingFocus = null
}

function openCard(fromFooter = false) {
  if (props.paused || props.drawerSaving || baseline.value <= 0) return
  expanded.value = true
  pendingFocus = fromFooter ? 'pay' : payoutCents.value === null ? 'amount' : 'heading'
  if (body.value) void nextTick(moveFocus)
}

function focusDraft() {
  scrollIntoView('center')
  openCard(true)
}

function chooseTicket(ticketId: number | null) {
  if (ticketId === null || ticketId === selectedTicketId.value) { picker.value = false; return }
  selectedTicketId.value = ticketId
  manuallySelected.value = true
  const ticket = selected.value
  if (!ticket) return
  const nextMethod = ticket.withdraw_method ?? ''
  const nextAccount = ticket.withdraw_account ?? ''
  if (!method.value || method.value === lastMethod) method.value = nextMethod
  if (!account.value || account.value === lastAccount) account.value = nextAccount
  lastMethod = nextMethod
  lastAccount = nextAccount
  if (!amountTouched.value) {
    payoutCents.value = suggestDeductCents(ticket, baseline.value) || null
    amountInputYuan.value = payoutCents.value === null ? null : payoutCents.value / 100
  }
  clearErrors()
  autoReplyTicket.value = canReply(replyTarget.value) && replyTarget.value.shouldDefaultCheck
  picker.value = false
  void nextTick(() => body.value?.querySelector<HTMLElement>('.switch-ticket')?.focus({ preventScroll: true }))
}

function setAmount(cents: number | null) {
  amountTouched.value = true
  payoutCents.value = cents
  amountInputYuan.value = cents === null ? null : cents / 100
  delete fieldErrors.balance
}

function previewAmount(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return
  amountTouched.value = true
  payoutCents.value = parseCommissionYuanCents(event.target.value)
  delete fieldErrors.balance
}

function syncAmountAfterBlur() {
  void nextTick(() => { payoutCents.value = yuanToCents(amountInputYuan.value) })
}

function clearAmount() {
  setAmount(null)
  body.value?.querySelector<HTMLElement>('.amount-input input')?.focus({ preventScroll: true })
}

function rewriteNote() {
  userNote.value = defaultNote.value
  delete fieldErrors.userNote
  noteInput.value?.focus()
}

function newAttempt() {
  conflict.value = null
  fingerprint = null
  key = null
}

async function adoptBalance() {
  if (adopting.value) return
  adopting.value = true
  adoptFailed.value = false
  const ok = await props.reloadContext()
  if (!alive) return
  adopting.value = false
  if (ok) newAttempt()
  else adoptFailed.value = true
}

async function pay() {
  if (paying.value || props.paused || props.drawerSaving || whyDisabled.value) return
  const intent = intentFingerprint(payoutPanelState(state.value))
  if (!key || intent !== fingerprint) key = uuidv4()
  fingerprint = intent
  const payload = buildQuickPayoutPayload(props.userId, { ...state.value, key })
  paying.value = true
  emit('paying', true)
  waitTimer = setTimeout(() => { waiting.value = true }, 4000)
  try {
    const response = await updateUserRaw(payload, { silent: true })
    if (!alive) return
    if (response?.data !== true) throw new Error('佣金更新响应异常')
    result.value = response.commission_result ?? null
    legacyResult.value = !result.value
    const status = feedback.value
    if (status) message[status.tone](status.toast, status.tone === 'warning' ? { duration: 8000 } : undefined)
    else message.info('扣款登记成功，正在核对最新佣金余额')
    key = fingerprint = null
    emit('paid', result.value?.after_balance ?? payload.commission_target_balance_cents!)
  } catch (error) {
    if (!alive) return
    conflict.value = parseCommissionConflict(error)
    if (conflict.value) {
      void nextTick(() => scrollIntoView('start'))
    } else if (error instanceof ApiError && error.status === 422) {
      for (const [name, errors] of Object.entries(error.errors ?? {})) {
        const field = fieldMap[name]
        if (field) fieldErrors[field] = String(Array.isArray(errors) ? errors[0] : errors)
      }
      message.error(error.message)
    } else {
      message.error(error instanceof ApiError && error.status > 0 && error.status < 500
        ? error.message : '扣除请求未完成，请重试；重复提交不会重复扣款')
    }
  } finally {
    clearTimeout(waitTimer)
    if (alive) {
      waiting.value = false
      paying.value = false
      emit('paying', false)
    }
  }
}

function repeat() {
  if (!canRepeat.value || !defaults.value) return
  result.value = null
  legacyResult.value = false
  userNote.value = adminNote.value = ''
  clearErrors()
  // Account and method belong to a ticket. Reuse edited details only for that same ticket.
  populate(defaults.value, defaults.value.ticket_id === selectedTicketId.value)
  pendingFocus ??= 'heading'
}

function dismiss() {
  if (!props.otherDirtyCount) { emit('close-drawer'); return }
  result.value = null
  legacyResult.value = false
  if (defaults.value?.ticket_id != null) populate(defaults.value)
  else selectedTicketId.value = null
  expanded.value = false
  payoutCents.value = amountInputYuan.value = null
  prefilled.value = false
  pendingFocus = null
}

function follow() {
  if (followTicket.value === null) return
  if (props.focusedTicketId !== null && !props.otherDirtyCount) {
    emit('close-drawer', followTicket.value)
  } else window.open(`#/user/ticket?status=all&user_id=${props.userId}&id=${followTicket.value}`, '_blank', 'noopener')
}

defineExpose({ focusDraft })
</script>

<template>
  <section v-if="phase !== 'hidden'" ref="root" :class="['payout-card', { 'auto-enter': autoEnter }]" role="region" :aria-labelledby="id + '-title'">
    <transition name="pc-swap" mode="out-in">
      <div v-if="phase === 'result'" key="result" :class="['payout-result', feedback?.tone]" :data-payout-result="feedback?.icon === 'repeat' ? 'idempotent_replay' : result?.ticket_reply.status">
        <h3 :id="id + '-title'" class="payout-sr-only">快捷提现打款</h3>
        <div v-if="result && feedback" :role="feedback.tone === 'warning' ? 'alert' : 'status'" aria-live="polite">
          <div class="result-head">
            <n-icon size="18" class="result-icon" aria-hidden="true"><component :is="icons[feedback.icon]" /></n-icon>
            <strong>已扣除 {{ fmtCents(Math.abs(result.amount)) }}</strong>
            <span>· 佣金 {{ fmtCents(result.before_balance) }} → {{ fmtCents(result.after_balance) }}</span>
            <span class="result-ledger mono">流水 #{{ result.ledger_id }}</span>
          </div>
          <div :class="['result-text', { failed: result.ticket_reply.status === 'failed' }]">{{ feedback.text }}</div>
          <div v-if="result.ticket_reply.status === 'replied' && result.ticket_reply.notify_warnings.length" class="warning small">
            回复已写入工单；站外推送/邮件通知未成功，可忽略或稍后手动提醒用户
          </div>
        </div>
        <div v-else role="status">扣款登记成功，正在核对最新佣金余额</div>
        <div ref="resultActions" class="result-actions">
          <n-button v-if="canFollow" size="small" :type="focusedTicketId !== null ? 'primary' : 'default'" :secondary="focusedTicketId === null"
            :data-result-focus="focusedTicketId !== null ? '' : undefined" @click="follow">
            <template v-if="focusedTicketId === null" #icon><n-icon><open-outline /></n-icon></template>
            {{ result?.ticket_reply.status === 'failed' ? '去工单手动回复' : focusedTicketId !== null ? '查看工单回复' : '打开工单' }}
          </n-button>
          <n-button v-if="canRepeat" size="small" secondary :disabled="paused || drawerSaving" @click="repeat">再登记一笔</n-button>
          <n-button size="small" :type="focusedTicketId === null || !canFollow ? 'primary' : 'default'" :quaternary="focusedTicketId !== null && canFollow"
            :data-result-focus="focusedTicketId === null || !canFollow ? '' : undefined" @click="dismiss">
            {{ otherDirtyCount ? '返回继续编辑' : '完成并关闭' }}
          </n-button>
        </div>
      </div>

      <div v-else-if="phase === 'expanded'" :id="id + '-body'" key="expanded" ref="body" class="payout-expanded">
        <div class="expanded-content">
          <div class="payout-fields" :inert="paying || drawerSaving || adopting">
            <header class="title-row">
              <n-icon size="16" class="tone" aria-hidden="true"><wallet-outline /></n-icon>
              <h3 :id="id + '-title'" tabindex="-1">快捷提现打款</h3>
              <n-tag v-if="selectedTicketId === focusedTicketId" size="tiny" type="primary">当前工单</n-tag>
              <n-tag v-if="selectedLabel" size="small" round :bordered="false" :type="selectedLabel.type">{{ selectedLabel.label }}</n-tag>
              <span class="mono muted">#{{ selectedTicketId }}</span>
              <n-button size="tiny" quaternary class="collapse-button" :aria-controls="id + '-body'" aria-expanded="true" aria-label="暂不打款，收起快捷打款" @click="expanded = false">
                <template #icon><n-icon><chevron-up-outline /></n-icon></template><span class="collapse-text">暂不打款</span>
              </n-button>
            </header>
            <transition name="payout-conflict">
              <n-alert v-if="conflict" type="error" :bordered="false" :title="conflict.kind === 'balance' ? '佣金余额已被更新' : '提交标识冲突'" data-payout-conflict>
                <template v-if="conflict.kind === 'balance'">
                  <div class="conflict-values">
                    <div>你编辑时的基线 <s>{{ fmtCents(conflict.expected) }}</s></div>
                    <div>数据库最新余额 <strong>{{ fmtCents(conflict.current) }}</strong></div>
                  </div>
                  <n-button size="small" :loading="adopting" secondary type="error" @click="adoptBalance">采用最新余额并重新计算</n-button>
                  <div v-if="adoptFailed" class="error small" role="alert">佣金信息载入失败，请重试</div>
                </template>
                <n-button v-else size="small" secondary type="error" @click="newAttempt">重新生成并保持填写</n-button>
              </n-alert>
            </transition>
            <div v-if="defaults?.reason === 'multiple_actionable_withdraw_tickets'" class="info small">
              <n-icon size="13" aria-hidden="true"><information-circle-outline /></n-icon>
              检测到 {{ candidates.filter(isActionable).length }} 笔待处理申请，已预选最新一笔，可切换
            </div>
            <div v-else-if="defaults?.should_auto_expand" class="muted small">检测到待处理提现申请，输入实际打款金额即可一键扣除并回复工单</div>

            <div>
              <div :class="['target-summary', { legacy: legacyTicket }]">
                <div class="summary-value">
                  <strong class="mono">#{{ selectedTicketId }}</strong>
                  <span v-if="method" class="summary-method">{{ method }}</span>
                  <span v-if="maskWithdrawAccount(account)"> · {{ maskWithdrawAccount(account) }}</span>
                  <span v-if="selected?.requested_amount != null"> · 申请 {{ fmtCents(selected.requested_amount) }}</span>
                  <span v-if="selected?.settled_payout_amount" class="info"> · 已打 {{ fmtCents(selected.settled_payout_amount) }}</span>
                  <n-tag v-if="legacyTicket" size="tiny" round>历史工单</n-tag>
                </div>
                <n-button v-if="candidates.length >= 2" text size="tiny" type="primary" class="switch-ticket" :aria-controls="id + '-picker'" :aria-expanded="picker" icon-placement="right" @click="picker = !picker">
                  切换工单<template #icon><n-icon :class="['payout-chevron', { rotated: picker }]"><chevron-down-outline /></n-icon></template>
                </n-button>
                <div v-if="legacyTicket" class="warning small">历史工单未记录方式与账号，请在下方手动填写</div>
                <div v-else-if="selected?.source === 'structured'" class="success small">
                  <n-icon size="12" aria-hidden="true"><checkmark-circle-outline /></n-icon> 方式与账号已自动带入，可修改
                </div>
                <n-button text size="tiny" class="edit-method-button" :disabled="!method.trim() || !!fieldErrors.method || !!fieldErrors.account"
                  :aria-controls="id + '-method-fields'" :aria-expanded="methodOpen" @click="editMethod = !editMethod">修改方式/账号</n-button>
              </div>
              <div :id="id + '-picker'" :class="['payout-collapse', { open: picker }]" :inert="!picker">
                <div class="payout-clip">
                  <withdraw-ticket-picker class="picker-fields" :tickets="candidates" :model-value="selectedTicketId" :focused-id="focusedTicketId"
                    :minimum="ctx?.site_config.withdraw_limit_cents ?? 0" :user-id="userId" :allow-deselect="false" @update:model-value="chooseTicket" />
                </div>
              </div>
              <div v-if="fieldErrors.ticket" class="error small" role="alert">{{ fieldErrors.ticket }}</div>
              <div :id="id + '-method-fields'" :class="['payout-collapse', { open: methodOpen }]" :inert="!methodOpen">
                <div class="payout-clip">
                  <div class="method-fields">
                    <div>
                      <label :id="id + '-method'">提现方式<span class="required">*</span></label>
                      <n-select :value="method || null" :options="methods" size="small" filterable tag clearable
                        :status="fieldErrors.method ? 'error' : !method.trim() ? 'warning' : undefined"
                        :input-props="{ maxlength: 64, 'aria-labelledby': id + '-method' }" placeholder="请选择或输入提现方式（必填）"
                        @update:value="method = $event ?? ''; delete fieldErrors.method" />
                      <span v-if="fieldErrors.method" class="error small">{{ fieldErrors.method }}</span>
                    </div>
                    <div>
                      <label :for="id + '-account'">收款账号快照 <span class="muted small">选填</span></label>
                      <n-input v-model:value="account" size="small" clearable :maxlength="255" :count-graphemes="countCodePoints"
                        :input-props="{ id: id + '-account' }" :status="fieldErrors.account ? 'error' : undefined"
                        placeholder="如 13812345678 或钱包地址" @update:value="delete fieldErrors.account">
                        <template #prefix><n-icon size="13" class="muted" aria-hidden="true"><lock-closed-outline /></n-icon></template>
                      </n-input>
                      <span v-if="fieldErrors.account" class="error small">{{ fieldErrors.account }}</span>
                      <span v-if="maskWithdrawAccount(account)" class="muted small">用户前台将显示为 <strong class="mono">{{ maskWithdrawAccount(account) }}</strong>；审计日志不落明文。</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="amount-section">
              <label :for="id + '-amount'">本次已打款金额（元）<span class="required">*</span></label>
              <div class="amount-row">
                <n-input-number :value="amountInputYuan" :class="['amount-input', { prefilled }]"
                  :precision="2" :min="0" :show-button="false" size="large" :status="amountStatus" :theme-overrides="amountTheme"
                  :input-props="{ id: id + '-amount', 'aria-describedby': id + '-amount-feedback ' + id + '-compare', 'aria-required': true }"
                  placeholder="输入实际打款金额，如 200" @input="previewAmount" @blur="syncAmountAfterBlur"
                  @update:value="setAmount(yuanToCents($event))" @keydown.enter.prevent @animationend="prefilled = false">
                  <template #prefix><span class="amount-prefix">¥</span></template>
                </n-input-number>
                <div class="chips">
                  <button v-if="remaining !== null && remaining > 0" class="chip" type="button" :disabled="baseline <= 0"
                    :aria-pressed="payoutCents === chipRemaining" @click="setAmount(chipRemaining)">
                    申请剩余 {{ fmtCents(remaining) }}<template v-if="remaining > baseline">（按余额 {{ fmtCents(baseline) }}）</template>
                  </button>
                  <button v-if="baseline > 0" class="chip" type="button" :aria-pressed="payoutCents === baseline" @click="setAmount(baseline)">全部余额 {{ fmtCents(baseline) }}</button>
                  <button v-if="payoutCents !== null" class="chip ghost" type="button" @click="clearAmount">清空</button>
                </div>
              </div>
            </div>
            <compare-strip :id="id + '-compare'" class="payout-math" size="lg" :show-restore="false" :labels="['当前佣金', '本次扣除', '扣后余额']"
              :baseline-cents="baseline" :target-cents="target" direction="deduct" :invalid="invalidAmount" :placeholder="payoutCents === null" />
            <div :id="id + '-amount-feedback'" :class="['amount-feedback', amountFeedback.tone ?? 'muted']">
              <n-icon v-if="amountFeedback.tone === 'success'" aria-hidden="true"><checkmark-outline /></n-icon>
              {{ amountFeedback.text }}
              <n-button v-if="target < 0 && baseline > 0" text size="tiny" type="primary" class="use-balance" @click="setAmount(baseline)">按全部余额</n-button>
            </div>

            <div class="note user-note">
              <div class="note-head">
                <label :for="id + '-user-note'" class="title-row"><n-icon size="14" aria-hidden="true"><eye-outline /></n-icon><strong>用户可见说明</strong><n-tag size="tiny" type="info" round>将展示给用户</n-tag></label>
                <div class="phrases"><button v-for="phrase in ['提现已打款', '提现已分批打款']" :key="phrase" type="button" @click="userNote = appendPhrase(userNote, phrase); delete fieldErrors.userNote">{{ phrase }}</button></div>
              </div>
              <n-input ref="noteInput" v-model:value="userNote" type="textarea" size="small" :maxlength="255" :count-graphemes="countCodePoints" show-count
                :autosize="{ minRows: 1, maxRows: 4 }" :input-props="{ id: id + '-user-note' }" :status="fieldErrors.userNote ? 'error' : undefined"
                placeholder="留空将使用下方默认说明" @update:value="delete fieldErrors.userNote" />
              <span v-if="fieldErrors.userNote" class="error small">{{ fieldErrors.userNote }}</span>
              <transition name="pc-swap" mode="out-in">
                <div v-if="!userNote.trim()" key="default" class="default-note">
                  <n-icon size="13" aria-hidden="true"><information-circle-outline /></n-icon>
                  <span class="lead">留空将自动写入：</span>
                  <span :key="noteTick" :class="['text', { 'payout-tick': noteTickActive }]">
                    <template v-if="payoutCents === null">已打款 <span class="muted">{金额}</span>{{ defaultNote.slice('已打款 {金额}'.length) }}</template>
                    <template v-else>{{ defaultNote }}</template>
                  </span>
                  <n-button text size="tiny" @click="rewriteNote">改写</n-button>
                </div>
                <div v-else key="custom" class="small muted">
                  <n-icon class="info" aria-hidden="true"><checkmark-outline /></n-icon> 将使用你填写的说明
                  <n-button text size="tiny" @click="userNote = ''; delete fieldErrors.userNote">恢复默认</n-button>
                </div>
              </transition>
            </div>

            <div class="secondary">
              <button type="button" class="admin-toggle" :aria-expanded="adminOpen" :aria-controls="id + '-admin-panel'" @click="editAdminNote = !editAdminNote">
                <n-icon size="14" aria-hidden="true"><shield-checkmark-outline /></n-icon><strong>管理员内部备注</strong>
                <span class="muted small secondary-summary">{{ adminNote ? [...adminNote].slice(0, 16).join('') : '选填，仅后台可见' }}</span>
                <n-icon :class="['payout-chevron', { rotated: adminOpen }]" size="14" aria-hidden="true"><chevron-down-outline /></n-icon>
              </button>
              <recent-ledger :rows="ctx?.recent_ledger ?? []" :ticket-id="selectedTicketId" :user-id="userId" compact />
              <div :id="id + '-admin-panel'" :class="['payout-collapse', 'admin-panel', { open: adminOpen }]" :inert="!adminOpen">
                <div class="payout-clip">
                  <div class="note admin-note">
                    <label :for="id + '-admin-note'">管理员内部备注 <span class="muted small">仅后台可见</span></label>
                    <n-input v-model:value="adminNote" type="textarea" size="small" :maxlength="500" :count-graphemes="countCodePoints"
                      show-count :autosize="{ minRows: 2, maxRows: 4 }" :input-props="{ id: id + '-admin-note' }"
                      :status="fieldErrors.adminNote ? 'error' : undefined" placeholder="流水号、核对依据等，仅管理员可见" @update:value="delete fieldErrors.adminNote" />
                    <span v-if="fieldErrors.adminNote" class="error small">{{ fieldErrors.adminNote }}</span>
                  </div>
                </div>
              </div>
              <div v-if="duplicate" class="warning small duplicate"><n-icon aria-hidden="true"><warning-outline /></n-icon> {{ duplicate }}</div>
            </div>

            <auto-reply-ticket-card :target="replyTarget" :model-value="autoReplyTicket" :preview="replyPreview" :error="fieldErrors.reply"
              :preview-disabled-reason="previewDisabledReason"
              @update:model-value="autoReplyTicket = $event; delete fieldErrors.reply" />
          </div>
          <div class="actions">
            <div :class="['small', otherDirtyCount ? 'info' : 'muted']">
              <n-icon size="13" aria-hidden="true"><information-circle-outline /></n-icon>
              {{ otherDirtyCount ? `只扣佣并记账；其他 ${otherDirtyCount} 项修改仍需点底部「保存用户资料」` : '只扣佣并记账，不保存抽屉中其他修改' }}
            </div>
            <div class="pay-action">
              <n-tooltip :disabled="!whyDisabled || paying">
                <template #trigger>
                  <span>
                    <n-button type="warning" size="medium" class="pay-button" :loading="paying" :disabled="!!whyDisabled || paying || adopting" @click="pay">
                      <template #icon><n-icon><cash-outline /></n-icon></template>
                      {{ paying ? '正在扣除…' : '立即扣除' + (payoutCents === null ? '' : ' ' + fmtCents(-payoutCents, { sign: 'minus' })) }}
                    </n-button>
                  </span>
                </template>
                {{ whyDisabled }}
              </n-tooltip>
              <div v-if="waiting" class="muted small" role="status">正在通知外部插件，可能需要较长时间，请勿关闭抽屉…</div>
            </div>
          </div>
        </div>
      </div>

      <div v-else :key="phase" :class="['compact', phase]" :inert="drawerSaving" @click="phase === 'collapsed' && openCard()">
        <n-icon size="15" class="tone" aria-hidden="true"><component :is="phase === 'paused' ? PauseCircleOutline : WalletOutline" /></n-icon>
        <strong :id="id + '-title'" :class="{ 'payout-sr-only': phase === 'paused' }">快捷提现打款</strong>
        <template v-if="phase === 'paused'">
          <span class="paused-text">快捷打款已暂停：你正在上方手动修改佣金余额，改动将随「保存用户资料」登记</span>
          <n-button text size="tiny" type="primary" @click="$emit('restore-amount')">恢复原值并继续快捷打款</n-button>
        </template>
        <template v-else-if="phase === 'disabled'">
          <span class="compact-summary">佣金余额 {{ fmtCents(baseline) }}，暂无可扣除金额 · 待处理申请 #{{ selectedTicketId }}</span>
          <n-tag size="tiny" round :bordered="false">无需操作</n-tag>
        </template>
        <template v-else-if="phase === 'settled'">
          <span class="compact-summary">#{{ defaults?.ticket_id }} 申请额 {{ fmtCents(selected?.requested_amount ?? selected?.settled_payout_amount) }} 已全部登记打款</span>
          <n-button v-if="baseline > 0" size="tiny" secondary type="primary" aria-expanded="false" :aria-controls="id + '-body'" @click="openCard()">仍要打款</n-button>
        </template>
        <template v-else>
          <span class="compact-summary" :class="{ warning: payoutCents !== null }">
            <template v-if="payoutCents !== null">· 草稿 {{ fmtCents(-payoutCents, { sign: 'minus' }) }} 未扣除</template>
            <template v-else>· #{{ selectedTicketId }} {{ method }}<template v-if="selected?.requested_amount != null"> · 申请 {{ fmtCents(selected.requested_amount) }}</template></template>
          </span>
          <n-button size="tiny" secondary type="primary" class="expand-button" aria-expanded="false" :aria-controls="id + '-body'" icon-placement="right" @click.stop="openCard()">
            展开打款<template #icon><n-icon><chevron-down-outline /></n-icon></template>
          </n-button>
        </template>
      </div>
    </transition>
  </section>
</template>

<style scoped>
.payout-card {
  --tone: var(--primary-color);
  --tone-bg: color-mix(in srgb, var(--tone) 5%, transparent);
  --tone-bg-2: color-mix(in srgb, var(--tone) 12%, transparent);
  --tone-border: color-mix(in srgb, var(--tone) 28%, var(--border-color));
  --tone-ring: 0 0 0 3px color-mix(in srgb, var(--tone) 16%, transparent);
  --pay: var(--warning-color);
  --pay-bg: color-mix(in srgb, var(--pay) 8%, var(--card-color));
  --pay-border: color-mix(in srgb, var(--pay) 45%, var(--border-color));
  --payout-gap: 12px;
  margin: 0 0 16px;
  border-radius: 12px;
  min-width: 0; font-size: 13px; line-height: 1.6; color: var(--text-color);
  scroll-margin-block: 12px;
}
.payout-expanded, .compact, .payout-result {
  border: 1px solid var(--tone-border); background: var(--tone-bg);
  box-shadow: inset 3px 0 0 var(--tone);
  border-radius: 12px; min-width: 0;
}
.payout-expanded { padding: 14px 16px 12px; }
.payout-fields { display: flex; flex-direction: column; gap: var(--payout-gap); min-width: 0; }
.payout-fields > *, .secondary > *, .title-row, .summary-value { min-width: 0; }
.title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; }
.title-row h3 { margin: 0; font-size: 14px; font-weight: 650; color: var(--text-strong); }
.collapse-button { margin-left: auto; }
.tone { color: var(--tone); flex: none; }
.small { font-size: 12px; }
.mono { font-family: var(--font-mono); font-size: 12px; }
.muted { color: var(--text-muted); }
.warning { color: var(--warning-color); }
.info { color: var(--info-color); }
.success { color: var(--success-color); }
.error, .required { color: var(--error-color); }
.required { margin-left: 2px; }
.target-summary {
  display: grid; grid-template-columns: minmax(0,1fr) auto; align-items: center;
  gap: 2px 8px; border: 1px solid var(--border-color); background: var(--card-color);
  border-radius: 10px; padding: 8px 10px; font-size: 12.5px;
}
.target-summary.legacy { border-style: dashed; border-color: var(--pay-border); }
.summary-value { grid-column: 1; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.summary-value strong { font-size: 13px; font-weight: 600; color: var(--text-strong); }
.summary-method { margin-inline-start: 4px; }
.summary-value :deep(.n-tag) { margin-inline-start: 4px; }
.target-summary > .small { grid-column: 1; }
.switch-ticket, .edit-method-button { grid-column: 2; justify-self: end; }
.edit-method-button { grid-row: 2; }
.method-fields, .conflict-values { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; }
.method-fields, .picker-fields { margin-top: 8px; }
.method-fields label, .amount-section label { font-weight: 600; color: var(--text-strong); }
.conflict-values { margin-bottom: 6px; font-variant-numeric: tabular-nums; }
.conflict-values s { color: var(--text-muted); }
.amount-section label { display: block; margin-bottom: 4px; }
.amount-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.amount-input { width: 240px; }
.amount-prefix { font-size: 16px; font-weight: 600; color: var(--text-muted); }
.amount-input :deep(.n-input__input-el) {
  font-size: 22px; font-weight: 650; font-variant-numeric: tabular-nums; letter-spacing: .01em; color: var(--text-strong);
}
.amount-input :deep(.n-input) { --n-height: 48px !important; }
.amount-input :deep(.n-input--focus) { box-shadow: 0 0 0 3px color-mix(in srgb, var(--pay) 18%, transparent); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
.chip {
  height: 28px; padding: 0 10px; border-radius: 14px; border: 1px solid var(--pay-border);
  background: color-mix(in srgb, var(--pay) 6%, transparent); color: var(--text-color);
  font: inherit; font-size: 12px; font-variant-numeric: tabular-nums; cursor: pointer; white-space: nowrap;
}
.chip:hover:not(:disabled) { background: color-mix(in srgb, var(--pay) 14%, transparent); }
.chip:focus-visible { outline: 2px solid color-mix(in srgb, var(--pay) 60%, var(--border-color)); outline-offset: 2px; }
.chip[aria-pressed="true"] { background: color-mix(in srgb, var(--pay) 16%, transparent); border-color: var(--pay); font-weight: 600; }
.chip:disabled { opacity: .5; cursor: not-allowed; }
.chip.ghost { border-color: var(--border-color); background: transparent; color: var(--text-muted); }
.payout-math { --tone: var(--pay); --tone-border: var(--pay-border); }
.amount-feedback { min-height: 18px; font-size: 12px; }
.use-balance { margin-inline-start: 6px; }
.note {
  --tone: var(--info-color);
  --tone-bg: color-mix(in srgb, var(--tone) 6%, transparent);
  --tone-border: color-mix(in srgb, var(--tone) 40%, var(--border-color));
  display: grid; gap: 6px; padding: 10px 12px; border-radius: 10px;
  border: 1px solid var(--tone-border); background: var(--tone-bg); min-width: 0;
}
.admin-note { --tone: var(--text-muted); border-style: dashed; }
.note-head, .phrases { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.note-head { justify-content: space-between; }
.phrases button {
  border: 1px solid var(--tone-border); background: var(--tone-bg); color: var(--text-color);
  border-radius: 20px; padding: 1px 8px; font: inherit; font-size: 12px; cursor: pointer;
}
.phrases button:hover { background: color-mix(in srgb, var(--tone) 12%, transparent); }
.default-note {
  display: flex; align-items: flex-start; gap: 6px; padding: 6px 10px; border-radius: 8px;
  background: var(--card-color); border: 1px dashed color-mix(in srgb, var(--info-color) 35%, var(--border-color));
  font-size: 12px; line-height: 1.55; color: var(--text-muted); min-width: 0;
}
.default-note .lead, .default-note :deep(.n-icon), .default-note :deep(.n-button) { flex: none; white-space: nowrap; }
.default-note .text { color: var(--text-strong); font-weight: 500; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; min-width: 0; }
.default-note :deep(.n-icon) { margin-top: 2px; color: var(--info-color); }
.default-note :deep(.n-button) { margin-inline-start: auto; }
.secondary { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 8px; align-items: start; }
.secondary .admin-panel, .secondary .duplicate { grid-column: 1 / -1; }
.admin-toggle {
  display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 10px;
  background: var(--card-color); border: 1px dashed var(--border-color); font: inherit;
  color: var(--text-color); text-align: left; font-size: 12.5px; cursor: pointer;
}
.admin-toggle strong, .admin-toggle :deep(.n-icon) { flex: none; }
.admin-toggle :deep(.n-icon:last-child) { margin-left: auto; }
.admin-toggle:hover { border-color: var(--tone-border); }
.secondary-summary, .result-text { overflow-wrap: anywhere; }
.actions {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding-top: 12px; margin-top: 2px; border-top: 1px dashed var(--divider-color);
}
.pay-action { min-width: 168px; }
.pay-button { min-width: 168px; font-weight: 600; font-variant-numeric: tabular-nums; }
.pay-button:focus-visible { outline: 2px solid color-mix(in srgb, var(--warning-color) 55%, transparent); outline-offset: 2px; }
.compact { display: flex; align-items: center; padding: 8px 12px; min-height: 40px; gap: 0; }
.compact:not(.paused) > :is(strong,span,.n-tag,.n-button) { margin-left: 6px; }
.compact strong { color: var(--text-strong); white-space: nowrap; }
.compact-summary { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-muted); font-size: 12px; }
.compact-summary.warning { color: var(--pay); }
.compact.collapsed { cursor: pointer; }
.compact.collapsed:hover { background: var(--tone-bg-2); }
.compact.collapsed:focus-within { outline: 2px solid color-mix(in srgb, var(--primary-color) 55%, var(--border-color)); outline-offset: 2px; }
.compact.paused { --tone: var(--text-muted); border-style: dashed; box-shadow: none; gap: 4px 8px; font-size: 12.5px; }
.paused-text { flex: 1; }
.compact.disabled { opacity: .72; }
.payout-result {
  --tone: var(--success-color); --tone-bg: color-mix(in srgb, var(--tone) 6%, transparent);
  --tone-border: color-mix(in srgb, var(--tone) 40%, var(--border-color));
  padding: 12px 14px; border-radius: 10px;
}
.payout-result.info { --tone: var(--info-color); }
.payout-result.warning { --tone: var(--warning-color); }
.result-head { display: flex; align-items: center; flex-wrap: wrap; gap: 2px 6px; color: var(--text-color); font-variant-numeric: tabular-nums; }
.result-head strong { font-size: 14px; font-weight: 650; color: var(--text-strong); }
.result-icon { color: var(--tone); }
.result-ledger { margin-inline-start: auto; color: var(--text-muted); }
.result-text { font-size: 12.5px; color: var(--tone); }
.result-text.failed { font-size: 13px; font-weight: 600; }
.result-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.payout-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

@media (max-width: 767px) {
  .payout-card { --payout-gap: 10px; }
  .payout-expanded { padding: 12px 12px 10px; }
  .compact.paused { flex-wrap: wrap; }
  .compact.paused > .n-button { margin-inline-end: auto; }
}
@media (max-width: 559px) {
  .amount-input { width: 100%; }
  .method-fields, .secondary { grid-template-columns: minmax(0,1fr); }
}
@media (max-width: 400px) {
  .default-note { flex-wrap: wrap; }
  .default-note .text { flex-basis: 100%; order: 1; }
  .collapse-text { display: none; }
  .collapse-button :deep(.n-button__icon) { margin: 0; }
  .actions { flex-direction: column; align-items: stretch; }
  .pay-button { width: 100%; height: 40px; }
  .compact.paused > .n-button { margin-inline-start: 23px; }
}
</style>
