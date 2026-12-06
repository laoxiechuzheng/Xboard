<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId, watch } from 'vue'
import { NAlert, NButton, NIcon, NInput, NInputNumber, NRadioButton, NRadioGroup, NSelect, NSpin, NTag, NTooltip } from 'naive-ui'
import {
  AlertCircleOutline, ArrowForwardOutline, CheckmarkOutline, CloseOutline, EyeOutline, InformationCircleOutline,
  LockClosedOutline, ReceiptOutline, RefreshOutline, ShieldCheckmarkOutline, SparklesOutline, TrendingUpOutline,
} from '@vicons/ionicons5'
import type { CommissionContext, WithdrawCandidate } from '@/api/affiliate'
import { ApiError } from '@/api/http'
import { candidateLabels } from '@/views/finance/affiliate/labels'
import { fmtCents, maskWithdrawAccount } from '@/views/finance/affiliate/money'
import { uuidv4 } from '@/utils/uuid'
import { formatTime } from '@/utils/format'
import { message } from '@/utils/discrete'
import CompareStrip from './CompareStrip.vue'
import WithdrawTicketPicker from './WithdrawTicketPicker.vue'
import RecentLedger from './RecentLedger.vue'
import {
  appendPhrase, buildCommissionPayload, deriveMode, initialDeductType, intentFingerprint, invalidMessages,
  isActionable, orderedCandidates, parseCommissionConflict, parseCommissionYuanCents, payoutTargetCents, pickInitialTicket, quickDeductDisabledReason, suggestDeductCents, validateCommission, yuanToCents,
  type CommissionField, type Conflict, type ContextState, type DeductType, type PanelState,
} from './commissionForm'

const props = defineProps<{
  userId: number
  baselineCents: number | null
  currentYuan: number | null
  ctx: CommissionContext | null
  ctxState: ContextState
  ctxError: string
  focusedTicketId: number | null
  payoutCardAvailable?: boolean
}>()
const emit = defineEmits<{
  'set-amount': [number]
  'reload-context': [{ resetAmount: boolean }]
  'focus-input': []
}>()
const root = ref<HTMLElement>()
const heading = ref<HTMLElement>()
const quickHeadingFromPointer = ref(false)
const id = useId()
const conflict = ref<Conflict | null>(null)
const resetting = ref(false)
const resetFailed = ref(false)
const guideDismissed = ref(false)
const guideExpanded = ref(false)
const guideMessage = ref<number | null>(null)
const announce = ref('')
const clippedAmount = ref<number | null>(null)
const type = ref<DeductType>(initialDeductType())
const selectedTicketId = ref<number | null>(null)
const method = ref('')
const account = ref('')
const userNote = ref('')
const adminNote = ref('')
type ErrorField = CommissionField | 'ticket' | 'type' | 'balance' | 'intent'
const fieldErrors = reactive<Partial<Record<ErrorField, string>>>({})
let preselect: number | null = null
let ticketTouched = false
let typeTouched = false
let lastMethod = ''
let lastAccount = ''
let key: string | null = null
let lastFingerprint: string | null = null
let focusHeading = false

const mode = computed(() => deriveMode(props.baselineCents, props.currentYuan))
const target = computed(() => Math.round((props.currentYuan ?? 0) * 100))
const baseline = computed(() => props.baselineCents ?? 0)
const deduction = computed(() => baseline.value - target.value)
const deductionInputYuan = ref(0)
const editingDeduction = ref(false)
function setDeduction(yuan: number | null) {
  const cents = yuanToCents(yuan)
  if (cents !== null) {
    deductionInputYuan.value = cents / 100
    emit('set-amount', payoutTargetCents(baseline.value, cents) / 100)
  }
}
function startDeductionEdit() {
  deductionInputYuan.value = deduction.value / 100
  editingDeduction.value = true
}
function previewDeduction(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return
  const cents = parseCommissionYuanCents(event.target.value)
  if (cents !== null && cents > 0 && cents <= baseline.value) emit('set-amount', payoutTargetCents(baseline.value, cents) / 100)
}
const active = computed(() => mode.value !== 'none')
const isDeduct = computed(() => mode.value === 'deduct')
const isAdd = computed(() => mode.value === 'add')
const isPayout = computed(() => isDeduct.value && type.value === 'withdraw_payout')
const invalid = computed(() => invalidMessages[mode.value as keyof typeof invalidMessages])
const candidates = computed(() => orderedCandidates(props.ctx))
const guideTickets = computed(() => candidates.value.filter(isActionable))
const visibleGuide = computed(() => guideExpanded.value ? guideTickets.value : guideTickets.value.slice(0, 2))
const selected = computed(() => candidates.value.find((ticket) => ticket.ticket_id === selectedTicketId.value))
const remaining = computed(() => selected.value?.requested_amount == null ? null : Math.max(0, selected.value.requested_amount - selected.value.settled_payout_amount))
const methods = computed(() => [...new Set([...(props.ctx?.site_config.withdraw_methods ?? []), selected.value?.withdraw_method].filter((item): item is string => !!item))].map((value) => ({ label: value, value })))
const phrases = computed(() => isAdd.value ? ['人工补发佣金', '活动奖励'] : isPayout.value ? ['提现已打款', '提现已分批打款'] : ['人工核账调整', '违规返佣扣回'])
const focusedId = computed(() => props.ctx?.focused_ticket?.is_withdraw_ticket ? props.ctx.focused_ticket.ticket_id : null)

function selectTicket(ticketId: number | null, touched = false) {
  if (touched) ticketTouched = true
  selectedTicketId.value = ticketId
  delete fieldErrors.ticket
  const ticket = candidates.value.find((item) => item.ticket_id === ticketId)
  const structured = ticket?.source === 'structured' ? ticket : null
  const nextMethod = structured?.withdraw_method ?? ''
  const nextAccount = structured?.withdraw_account ?? ''
  if (!method.value || method.value === lastMethod) method.value = nextMethod
  if (!account.value || account.value === lastAccount) account.value = nextAccount
  lastMethod = nextMethod
  lastAccount = nextAccount
}

function changeType(value: DeductType) {
  type.value = value
  typeTouched = true
  delete fieldErrors.type
  if (value === 'withdraw_payout' && !ticketTouched && selectedTicketId.value === null) {
    selectTicket(pickInitialTicket(props.ctx, preselect, props.focusedTicketId))
    preselect = null
  }
}

function applyTicketQuickDeduct(ticket: WithdrawCandidate, event: MouseEvent) {
  if (quickDeductDisabledReason(ticket, baseline.value)) return
  const suggested = suggestDeductCents(ticket, baseline.value)
  // A direct payout action is explicit, even after switching the deduction type.
  type.value = 'withdraw_payout'
  preselect = ticket.ticket_id
  if (suggested === null) {
    guideMessage.value = ticket.ticket_id
    emit('focus-input')
    return
  }
  const requestRemaining = (ticket.requested_amount ?? 0) - ticket.settled_payout_amount
  clippedAmount.value = requestRemaining > suggested ? requestRemaining : null
  const amount = baseline.value - suggested
  if (isDeduct.value) {
    selectTicket(ticket.ticket_id)
    preselect = null
  } else {
    focusHeading = true
    // Chromium can retain :focus-visible when the clicked guide button is removed.
    quickHeadingFromPointer.value = event.detail > 0
  }
  emit('set-amount', amount / 100)
  announce.value = '已按工单 #' + ticket.ticket_id + ' 填入扣后佣金 ' + fmtCents(amount)
}

watch(mode, (value) => {
  if (value !== 'deduct') editingDeduction.value = false
  if (value === 'deduct') {
    if (!typeTouched) type.value = initialDeductType()
    if (preselect !== null || (!ticketTouched && type.value === 'withdraw_payout')) {
      selectTicket(pickInitialTicket(props.ctx, preselect, props.focusedTicketId))
      preselect = null
    }
  }
  if (value === 'none') {
    clippedAmount.value = null
    clearFieldErrors()
  }
})

function focusQuickHeading() {
  if (!focusHeading) return
  focusHeading = false
  heading.value?.focus()
}

watch(method, () => delete fieldErrors.method)
watch(account, () => delete fieldErrors.account)
watch(target, () => delete fieldErrors.balance)
watch([userNote, adminNote], () => {
  delete fieldErrors.userNote
  delete fieldErrors.adminNote
})

function state(): PanelState {
  return {
    baselineCents: props.baselineCents, currentYuan: props.currentYuan, ctxState: props.ctxState, conflict: conflict.value,
    type: type.value, selectedTicketId: selectedTicketId.value, method: method.value, account: account.value,
    userNote: userNote.value, adminNote: adminNote.value, key,
  }
}

function scrollToPanel() {
  root.value?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

function blocker() {
  const result = validateCommission(state())
  if (result.field) fieldErrors[result.field] = result.message
  if (result.message) scrollToPanel()
  return result.message
}

function params() {
  clearFieldErrors()
  const fingerprint = intentFingerprint(state())
  if (fingerprint !== lastFingerprint) {
    key = uuidv4()
    lastFingerprint = fingerprint
  }
  return buildCommissionPayload(state())
}

function clearConflict() {
  conflict.value = null
  resetFailed.value = false
  key = null
  lastFingerprint = null
}

function adoptLatest() {
  resetting.value = true
  resetFailed.value = false
  emit('reload-context', { resetAmount: true })
}

watch(() => props.ctxState, (status) => {
  if (!resetting.value || status === 'loading') return
  resetting.value = false
  if (status === 'ready') { clearConflict(); ticketTouched = selectedTicketId.value !== null || ticketTouched }
  if (status === 'error') resetFailed.value = true
})

function handleSubmitError(error: unknown) {
  const parsed = parseCommissionConflict(error)
  if (parsed) {
    conflict.value = parsed
    void nextTick(scrollToPanel)
    return
  }
  if (error instanceof ApiError && error.status === 422) {
    const fields: Partial<Record<string, ErrorField>> = {
      commission_withdraw_method: 'method', commission_withdraw_account: 'account',
      commission_user_note: 'userNote', commission_admin_note: 'adminNote',
      commission_ticket_id: 'ticket', commission_change_type: 'type',
      commission_target_balance_cents: 'balance', commission_expected_balance_cents: 'balance',
      commission_balance: 'balance', commission_idempotency_key: 'intent',
    }
    for (const [name, errors] of Object.entries(error.errors ?? {})) {
      const field = fields[name]
      if (field) fieldErrors[field] = String(Array.isArray(errors) ? errors[0] : errors)
    }
    scrollToPanel()
  }
  message.error((error instanceof Error && error.message) || (error instanceof ApiError && error.status === 409 ? '提交冲突，请刷新后重试' : '保存失败，请稍后重试'))
}

function clearFieldErrors() {
  for (const field of Object.keys(fieldErrors) as ErrorField[]) delete fieldErrors[field]
}

function reset() {
  type.value = initialDeductType()
  selectedTicketId.value = null
  method.value = account.value = userNote.value = adminNote.value = ''
  preselect = null
  ticketTouched = typeTouched = false
  lastMethod = lastAccount = ''
  guideDismissed.value = guideExpanded.value = resetting.value = false
  guideMessage.value = clippedAmount.value = null
  focusHeading = false
  announce.value = ''
  clearConflict()
  clearFieldErrors()
}

defineExpose({ blocker, params, handleSubmitError, reset })
</script>

<template>
  <div ref="root" class="commission">
    <span class="sr-only" aria-live="polite">{{ announce }}</span>
    <div v-if="ctxState === 'loading'" class="loading" aria-busy="true"><n-spin :size="14" /> 正在载入佣金余额与提现申请…</div>
    <n-alert v-if="ctxState === 'error'" class="notice" type="warning" title="佣金信息载入失败" :bordered="false">
      {{ ctxError }}。为防止误扣，暂不可修改佣金余额；其他字段仍可正常保存。
      <n-button size="tiny" type="warning" secondary @click="conflict?.kind === 'balance' ? adoptLatest() : $emit('reload-context', { resetAmount: true })">
        <template #icon><n-icon><refresh-outline /></n-icon></template>重试载入
      </n-button>
    </n-alert>

    <n-alert v-if="conflict" class="notice" type="error" :bordered="false" :title="conflict.kind === 'balance' ? '佣金余额已被更新' : '提交标识冲突'">
      <template v-if="conflict.kind === 'balance'">
        <div class="conflict-amounts">
          <div><span>你编辑时的基线</span><del>{{ fmtCents(conflict.expected) }}</del></div>
          <div><span>数据库最新余额</span><strong>{{ fmtCents(conflict.current) }}</strong></div>
        </div>
        <p class="small">可能有返佣入账、用户划转或其他管理员操作。请基于最新余额重新填写。</p>
        <n-button size="small" type="primary" :loading="resetting" @click="adoptLatest">
          <template #icon><n-icon><refresh-outline /></n-icon></template>采用最新余额并重置
        </n-button>
        <span v-if="resetFailed" class="field-error"> 重载失败，请重试</span>
      </template>
      <template v-else>
        <p class="small">该提交标识已被其他操作占用。</p>
        <n-button size="small" type="primary" @click="clearConflict">重新生成并保持填写</n-button>
      </template>
    </n-alert>

    <section v-if="ctxState === 'ready' && mode === 'none' && guideTickets.length && !guideDismissed && !payoutCardAvailable" class="guide">
      <header class="title-row">
        <n-icon size="15" aria-hidden="true"><sparkles-outline /></n-icon>
        <strong>检测到 {{ guideTickets.length }} 笔待处理提现申请</strong>
        <n-button class="dismiss" text size="tiny" aria-label="暂时隐藏" @click="guideDismissed = true"><n-icon><close-outline /></n-icon></n-button>
      </header>
      <div v-for="(ticket, i) in visibleGuide" :key="ticket.ticket_id" :class="['guide-ticket', { featured: i === 0, focused: i === 0 && ticket.ticket_id === focusedId }]">
        <div class="guide-line">
          <n-tag v-if="ticket.ticket_id === focusedId" size="tiny" type="primary">当前工单</n-tag>
          <span class="mono">#{{ ticket.ticket_id }}</span>
          <n-tag size="small" round :bordered="false" :type="candidateLabels[ticket.candidate_state].type">
            <template #icon><n-icon size="13" aria-hidden="true"><component :is="candidateLabels[ticket.candidate_state].icon" /></n-icon></template>
            {{ candidateLabels[ticket.candidate_state].label }}
          </n-tag>
          <span>{{ ticket.withdraw_method ?? '未记录方式' }}<template v-if="ticket.withdraw_account_masked"> · {{ ticket.withdraw_account_masked }}</template></span>
          <span class="guide-amount">{{ ticket.requested_amount === null ? '未记录金额' : '申请 ' + fmtCents(ticket.requested_amount) }}<template v-if="ticket.candidate_state === 'partially_settled'"> · 已打 {{ fmtCents(ticket.settled_payout_amount) }}</template></span>
          <n-tooltip v-if="i > 0 && quickDeductDisabledReason(ticket, baseline)"><template #trigger><span><n-button text size="tiny" disabled>按此扣除</n-button></span></template>{{ quickDeductDisabledReason(ticket, baseline) }}</n-tooltip>
          <n-button v-else-if="i > 0" text type="primary" size="tiny" @click="applyTicketQuickDeduct(ticket, $event)">按此扣除</n-button>
        </div>
        <div v-if="i === 0" class="guide-line guide-action">
          <span class="meta">{{ formatTime(ticket.created_at, false) }}</span>
          <n-tooltip v-if="quickDeductDisabledReason(ticket, baseline)"><template #trigger><span><n-button size="tiny" disabled>按此工单扣除</n-button></span></template>{{ quickDeductDisabledReason(ticket, baseline) }}</n-tooltip>
          <n-button v-else type="primary" secondary size="tiny" icon-placement="right" @click="applyTicketQuickDeduct(ticket, $event)">
            按此工单扣除<template #icon><n-icon><arrow-forward-outline /></n-icon></template>
          </n-button>
        </div>
        <div v-if="guideMessage === ticket.ticket_id" class="small primary">该申请未记录金额，请在上方输入扣后佣金余额，登记信息将自动带出。</div>
      </div>
      <n-button v-if="guideTickets.length > 2" text size="tiny" :aria-expanded="guideExpanded" @click="guideExpanded = !guideExpanded">{{ guideExpanded ? '收起' : '+ 还有 ' + (guideTickets.length - 2) + ' 笔 ▾' }}</n-button>
      <p v-if="ctx?.site_config.withdraw_close" class="meta">站点当前已关闭用户提现，仍可登记线下打款。</p>
    </section>

    <div :class="['cc-collapse', { open: active }]" :inert="!active">
      <div class="clip">
        <transition name="cc-fade" mode="out-in" @after-enter="focusQuickHeading">
          <section v-if="isDeduct || isAdd" :key="mode" :class="['cc-panel', { add: isAdd }]" role="region" :aria-label="isDeduct ? '佣金扣除登记' : '佣金手动增加登记'">
            <header class="title-row panel-head">
              <n-icon size="16" aria-hidden="true"><component :is="isDeduct ? ReceiptOutline : TrendingUpOutline" /></n-icon>
              <h3 ref="heading" tabindex="-1" :class="{ 'pointer-focus': quickHeadingFromPointer }" @blur="quickHeadingFromPointer = false">{{ isDeduct ? '佣金扣除登记' : '佣金手动增加登记' }}</h3>
              <span class="meta">{{ isDeduct ? '保存后同步扣减并记录在案，用户可在前台查询' : '保存后同步增加并记录在案' }}</span>
            </header>
            <p v-if="isDeduct && clippedAmount !== null" class="warning small">申请剩余额 {{ fmtCents(clippedAmount) }} 超过当前佣金余额，已按余额上限填入。</p>
            <p v-if="fieldErrors.balance || fieldErrors.intent" class="field-error" role="alert">{{ fieldErrors.balance ?? fieldErrors.intent }}</p>
            <compare-strip :baseline-cents="baseline" :target-cents="target" :direction="isDeduct ? 'deduct' : 'add'" :show-restore="!isDeduct" @restore="$emit('set-amount', baseline / 100)" />
            <div v-if="isDeduct" class="manual-deduction">
              <label :for="id + '-deduction'" class="meta">按扣除金额填写</label>
              <n-input-number :value="editingDeduction ? deductionInputYuan : deduction / 100" :input-props="{ id: id + '-deduction' }"
                size="small" :precision="2" :min="0" :max="baseline / 100" :show-button="false" @update:value="setDeduction"
                @focus="startDeductionEdit" @input="previewDeduction" @blur="editingDeduction = false">
                <template #prefix>¥</template>
              </n-input-number>
              <n-button text size="tiny" @click="$emit('set-amount', baseline / 100)">恢复原值</n-button>
            </div>

            <div v-if="isDeduct">
              <n-radio-group :value="type" class="type-options" size="small" aria-label="扣除类型" @update:value="changeType">
                <n-radio-button value="withdraw_payout">提现打款扣除</n-radio-button>
                <n-radio-button value="admin_deduct">手动调整扣除</n-radio-button>
              </n-radio-group>
              <p class="meta type-hint">{{ isPayout ? '登记一笔已线下支付给用户的提现款。' : '纠错、违规扣回等非打款原因的扣除，需填写原因。' }}</p>
              <p v-if="fieldErrors.type" class="field-error" role="alert">{{ fieldErrors.type }}</p>
            </div>

            <div v-if="isDeduct" :class="['cc-collapse', { open: isPayout }]" :inert="!isPayout">
              <div class="clip">
                <div class="payout-fields">
                  <div>
                    <p v-if="!selected && guideTickets.length >= 2" class="warning small">有多笔待处理申请，请选择本次打款对应的工单</p>
                    <withdraw-ticket-picker :tickets="candidates" :model-value="selectedTicketId" :focused-id="focusedId" :minimum="ctx?.site_config.withdraw_limit_cents ?? 0" :user-id="userId" @update:model-value="selectTicket($event, true)" />
                    <p v-if="fieldErrors.ticket" class="field-error" role="alert">{{ fieldErrors.ticket }}</p>
                    <p v-if="selected?.source === 'legacy_ticket_heuristic'" class="meta">历史工单未记录方式与账号，请手动填写。</p>
                    <p v-if="selected && ['settled', 'closed_unsettled'].includes(selected.candidate_state)" class="warning small">该工单已关闭，确认仍要关联吗？关联不会重新打开工单。</p>
                    <p v-if="remaining !== null && remaining === deduction" class="success small">与剩余申请额一致 <n-icon><checkmark-outline /></n-icon></p>
                    <p v-else-if="remaining !== null" class="warning small">
                      本次扣除 {{ fmtCents(deduction) }} 与剩余申请额 {{ fmtCents(remaining) }} 不一致（分批打款可忽略）
                      <n-button text size="tiny" type="primary" :disabled="remaining === 0" @click="selected && applyTicketQuickDeduct(selected, $event)">按剩余申请额填入</n-button>
                    </p>
                  </div>
                  <div class="field">
                    <label :id="id + '-method'">提现方式<span class="required">*</span></label>
                    <n-select :value="method || null" :options="methods" size="small" filterable tag clearable :status="fieldErrors.method ? 'error' : undefined" :input-props="{ maxlength: 64, 'aria-labelledby': id + '-method' }" placeholder="选择或输入提现方式" @update:value="method = $event ?? ''" />
                    <span v-if="fieldErrors.method" class="field-error">{{ fieldErrors.method }}</span>
                  </div>
                  <div class="field">
                    <label :for="id + '-account'">收款账号快照 <span class="meta">选填</span></label>
                    <n-input v-model:value="account" size="small" clearable :maxlength="255" :input-props="{ id: id + '-account' }" :status="fieldErrors.account ? 'error' : undefined" placeholder="如 13812345678 或钱包地址">
                      <template #prefix><n-icon size="13" class="meta" aria-hidden="true"><lock-closed-outline /></n-icon></template>
                    </n-input>
                    <span v-if="fieldErrors.account" class="field-error">{{ fieldErrors.account }}</span>
                    <span v-if="maskWithdrawAccount(account)" class="meta">用户前台将显示为 <strong class="mono">{{ maskWithdrawAccount(account) }}</strong>；审计日志不落明文。</span>
                  </div>
                  <div class="meta"><n-icon aria-hidden="true"><information-circle-outline /></n-icon> 保存后同步扣减并记录在案；如需自动回复工单，请使用上方快捷提现打款。</div>
                </div>
              </div>
            </div>

            <div class="notes">
              <p v-if="isDeduct && !isPayout" :class="['small', userNote.trim() || adminNote.trim() ? 'meta' : 'warning']">手动扣除需至少填写一项说明。<template v-if="userNote.trim() || adminNote.trim()"> ✓</template></p>
              <div class="note user-note">
                <label :for="id + '-user-note'" class="title-row"><n-icon size="14" aria-hidden="true"><eye-outline /></n-icon><strong>用户可见说明</strong><n-tag size="tiny" type="info" round>将展示给用户</n-tag></label>
                <div class="phrases"><button v-for="phrase in phrases" :key="phrase" type="button" @click="userNote = appendPhrase(userNote, phrase)">{{ phrase }}</button></div>
                <n-input v-model:value="userNote" type="textarea" size="small" :maxlength="255" show-count :autosize="{ minRows: 2, maxRows: 4 }" :input-props="{ id: id + '-user-note' }" :status="fieldErrors.userNote ? 'error' : undefined" placeholder="例如：支付宝已打款，尾号 8821" />
                <span v-if="fieldErrors.userNote" class="field-error">{{ fieldErrors.userNote }}</span>
              </div>
              <div class="note admin-note">
                <label :for="id + '-admin-note'" class="title-row"><n-icon size="14" aria-hidden="true"><shield-checkmark-outline /></n-icon><strong>管理员内部备注</strong><n-tag size="tiny" round>仅后台可见，绝不展示给用户</n-tag></label>
                <n-input v-model:value="adminNote" type="textarea" size="small" :maxlength="500" show-count :autosize="{ minRows: 2, maxRows: 4 }" :input-props="{ id: id + '-admin-note' }" :status="fieldErrors.adminNote ? 'error' : undefined" placeholder="流水号、核对依据等，仅管理员可见" />
                <span v-if="fieldErrors.adminNote" class="field-error">{{ fieldErrors.adminNote }}</span>
              </div>
            </div>
            <recent-ledger v-if="isDeduct" :rows="ctx?.recent_ledger ?? []" :ticket-id="isPayout ? selectedTicketId : null" :user-id="userId" />
          </section>
          <div v-else-if="invalid" key="invalid" class="invalid">
            <n-icon size="14" aria-hidden="true"><alert-circle-outline /></n-icon><span>{{ invalid }}</span>
            <n-button text size="tiny" @click="$emit('set-amount', baseline / 100)">恢复原值</n-button>
          </div>
        </transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
.commission { min-width: 0; color: var(--text-color); font-size: 13px; line-height: 1.6; }
.manual-deduction { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.manual-deduction :deep(.n-input-number) { width: 140px; }
.manual-deduction :deep(.n-button) { margin-left: auto; }
.cc-panel, .guide, .note, .invalid {
  --tone-bg: color-mix(in srgb, var(--tone) 6%, transparent);
  --tone-bg-2: color-mix(in srgb, var(--tone) 12%, transparent);
  --tone-border: color-mix(in srgb, var(--tone) 40%, var(--border-color));
  --tone-ring: 0 0 0 3px color-mix(in srgb, var(--tone) 16%, transparent);
  border: 1px solid var(--tone-border);
  background: var(--tone-bg);
}
.loading, .notice, .invalid { margin: 0 0 16px; }
.loading { height: 44px; border-radius: 10px; background: var(--hover-color); display: flex; align-items: center; gap: 8px; padding: 0 12px; color: var(--text-muted); font-size: 12px; }
.guide { --tone: var(--primary-color); --tone-border: color-mix(in srgb, var(--tone) 25%, var(--border-color)); padding: 10px 12px; border-radius: 12px; margin: 0 0 16px; animation: guide-enter 180ms cubic-bezier(0.2,0,0,1); }
@keyframes guide-enter { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
.guide-ticket { margin-top: 8px; font-size: 12.5px; }
.guide-ticket.featured { padding: 8px 10px; border-radius: 10px; background: var(--card-color); }
.guide-ticket.focused { box-shadow: var(--tone-ring); }
.guide-line, .title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 6px; }
.guide-action { margin-top: 4px; justify-content: space-between; }
.guide-amount, .dismiss { margin-left: auto; }
.guide-amount { white-space: nowrap; font-variant-numeric: tabular-nums; }
.title-row > .n-icon { color: var(--tone); }
.cc-panel { --tone: var(--warning-color); margin: 0 0 16px; padding: 14px 16px; border-radius: 12px; box-shadow: inset 3px 0 0 var(--tone); display: flex; flex-direction: column; gap: 14px; }
.cc-panel.add { --tone: var(--success-color); }
.panel-head h3 { margin: 0; font-size: 14px; font-weight: 650; color: var(--text-strong); }
.panel-head h3:focus { outline: none; }
.panel-head h3:focus-visible:not(.pointer-focus) { outline: 2px solid color-mix(in srgb, var(--tone) 60%, var(--border-color)); outline-offset: 2px; border-radius: 4px; }
.cc-collapse { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 220ms cubic-bezier(0.2,0,0,1), opacity 180ms ease-out; }
.cc-collapse.open { grid-template-rows: 1fr; opacity: 1; }
.clip { min-width: 0; min-height: 0; overflow: hidden; }
.cc-fade-enter-active { transition: opacity 150ms ease-out, transform 150ms ease-out; }
.cc-fade-leave-active { transition: opacity 100ms ease-in, transform 100ms ease-in; }
.cc-fade-enter-from, .cc-fade-leave-to { opacity: 0; transform: translateY(4px); }
.type-options { display: flex; }
.type-options :deep(.n-radio-button) { flex: 1; text-align: center; }
.type-hint { margin-top: 6px; }
.payout-fields { display: grid; gap: 14px; padding: 3px; }
.field, .note { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.required { margin-left: 2px; color: var(--error-color); }
.field-error { font-size: 12px; color: var(--error-color); }
.notes { display: grid; gap: 10px; }
.note { padding: 10px 12px; border-radius: 10px; }
.user-note { --tone: var(--info-color); }
.admin-note { --tone: var(--text-muted); border-style: dashed; }
.phrases { display: flex; flex-wrap: wrap; gap: 6px; }
.phrases button { background: var(--tone-bg); border: 1px solid var(--tone-border); border-radius: 20px; cursor: pointer; color: var(--text-color); font: inherit; font-size: 12px; padding: 1px 8px; }
.phrases button:hover { background: var(--tone-bg-2); }
.invalid { --tone: var(--error-color); border-radius: 8px; padding: 8px 10px; display: flex; gap: 6px; align-items: center; }
.invalid span { flex: 1; }
.invalid .n-icon { color: var(--tone); }
.meta, .small { font-size: 12px; line-height: 1.5; }
.meta { color: var(--text-muted); }
.warning { color: var(--warning-color); }
.success { color: var(--success-color); }
.primary { color: var(--primary-color); }
.mono { font-family: var(--font-mono); overflow-wrap: anywhere; }
strong.mono { color: var(--text-strong); }
.conflict-amounts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.conflict-amounts span { display: block; font-size: 12px; color: var(--text-muted); }
.conflict-amounts del { color: var(--text-muted); }
.conflict-amounts strong { font-size: 16px; font-weight: 650; color: var(--text-strong); }
.conflict-amounts del, .conflict-amounts strong { font-variant-numeric: tabular-nums; }
p { margin: 0; }
.notice p { margin: 8px 0; }
.sr-only { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; white-space: nowrap; }
@media (max-width: 767px) { .cc-panel { padding: 12px; } }
@media (prefers-reduced-motion: reduce) { .commission * { transition: none !important; animation: none !important; } }
</style>
