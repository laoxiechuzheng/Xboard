<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { NBadge, NButton, NDataTable, NDatePicker, NDrawer, NDrawerContent, NForm, NFormItem, NIcon, NInput, NPagination, NSelect, NSkeleton, NSpin, NTag } from 'naive-ui'
import { CloseOutline, FunnelOutline, CashOutline, CheckmarkCircleOutline, ReceiptOutline, TimeOutline } from '@vicons/ionicons5'
import { fetchAffiliateOrders, type AffiliateOrderRow, type OrderSummary } from '@/api/affiliate'
import { usePagedTable } from '@/composables/usePagedTable'
import { appState } from '@/stores/app'
import { formatNumber, formatTime } from '@/utils/format'
import IdentityFilter from './IdentityFilter.vue'
import StatTiles, { type Tile } from './StatTiles.vue'
import StateBlock from './StateBlock.vue'
import { fmtCents } from './money'
import { rangeToSeconds, secondsToRange, serializeTabQuery, toApiParams } from './query'

import { h } from 'vue'
import { NSwitch, NTooltip, type SelectOption } from 'naive-ui'
import { findEnum, ORDER_STATUS } from '@/api/order'
import type { OrdersFilter as Filter } from './query'
import { commissionLabels } from './labels'
import { orderColumns, type OrderActions } from './columns'
import OrderCard from './OrderCard.vue'


const props = defineProps<{ filter: Filter; labelCache: Map<number, string>; blocked: boolean }>()
const emit = defineEmits<{ 'update:filter': [Filter] }>()
const router = useRouter()
const summary = ref<OrderSummary | null>(null)
const currency = ref<string>()

const money = (amount: number) => fmtCents(amount, { symbol: currency.value })
let request: AbortController | undefined

const orderStates = [{ label: '全部订单状态', value: 'all' }, ...ORDER_STATUS.map(({ label, value }) => ({ label, value }))]
const commissionStates = [{ label: '全部佣金状态', value: 'all' }, ...Object.entries(commissionLabels).map(([value, item]) => ({ value, label: item.label, type: item.type }))]
function commissionOption(option: SelectOption) {
  if (option.value === 'all') return option.label as string
  const tone = option.type === 'default' ? 'text-muted' : option.type + '-color'
  return h('span', { class: 'af-inline' }, [
    h('span', { style: { width: '8px', height: '8px', borderRadius: '50%', background: 'var(--' + tone + ')' }, 'aria-hidden': true }),
    option.label as string,
  ])
}
const chipValues = () => [
  { key: 'trade_no', label: '订单号', value: props.filter.trade_no },
  { key: 'order_status', label: '订单状态', value: findEnum(ORDER_STATUS, props.filter.order_status)?.label },
  { key: 'commission_state', label: '佣金状态', value: props.filter.commission_state && commissionLabels[props.filter.commission_state].label },
  { key: 'only_invited', label: '仅邀请订单', value: props.filter.only_invited === false ? '关' : undefined },
] as const

const tiles = computed<Tile[]>(() => {
  const s = summary.value
  return [
    { key: 'orders', label: '订单数', value: s ? formatNumber(s.order_count) : null, hint: s ? '已付 ' + formatNumber(s.paid_order_count) : undefined, icon: ReceiptOutline, tone: 'primary', clickable: true, active: !props.filter.commission_state },
    { key: 'paid', label: '消费总额', value: s ? money(s.total_paid_amount) : null, hint: '含余额抵扣', icon: CashOutline, tone: 'info' },
    { key: 'pending', label: '待确认 + 发放中', value: s ? money(s.pending_commission_total + s.paying_commission_total) : null, hint: s ? '待确认 ' + money(s.pending_commission_total) + ' · 发放中 ' + money(s.paying_commission_total) : undefined, icon: TimeOutline, tone: 'warning', clickable: true, active: props.filter.commission_state === 'pending_confirm' },
    { key: 'confirmed', label: '已确认佣金', value: s ? money(s.confirmed_commission_total) : null, icon: CheckmarkCircleOutline, tone: 'success', clickable: true, active: props.filter.commission_state === 'confirmed' },
  ]
})
function selectTile(key: string) {
  change({ commission_state: key === 'pending' ? 'pending_confirm' : key === 'confirmed' ? 'confirmed' : undefined })
}
const actions: OrderActions = {
  user: (id) => change({ user_id: id }),
  inviter: (id) => change({ invite_user_id: id }),
  order: (trade_no) => void router.push({ path: '/finance/order', query: { trade_no } }),
}
const columns = orderColumns(actions)

function rememberRows(rows: AffiliateOrderRow[]) {
  for (const row of rows) {
    remember(row.user_id, row.user_email)
    remember(row.invite_user_id, row.invite_user_email)
    remember(row.buyer_current_invite_user_id, row.buyer_current_invite_user_email)
    for (const log of row.commission_logs) remember(log.invite_user_id, log.invite_user_email)
  }
}

const { data, loading, error, pagination, reload, search } = usePagedTable<AffiliateOrderRow>(async (page) => {
  request?.abort()
  const controller = new AbortController()
  request = controller
  const res = await fetchAffiliateOrders(toApiParams('orders', props.filter, page), { silent: true, signal: controller.signal })
  if (!controller.signal.aborted) {
    summary.value = res.summary
    currency.value = res.meta.currency_symbol

    rememberRows(res.items)
  }
  return { data: res.items, total: res.pagination.total }
}, { pageSize: 20, pageSizes: [20, 50, 100], immediate: false })

watch(() => [props.filter, props.blocked] as const, ([, blocked]) => {
  if (blocked) request?.abort()
  else void search()
}, { immediate: true })
const failure = computed(() => error.value instanceof Error ? error.value.message : undefined)

const showFilters = ref(false)
const draft = ref<Filter>({})
const editFilter = computed(() => appState.isMobile ? draft.value : props.filter)
const secondaryIdentity = ref<InstanceType<typeof IdentityFilter> | null>(null)
const fieldShell = computed(() => appState.isMobile ? NFormItem : 'div')
const filtered = computed(() => Object.keys(serializeTabQuery('orders', props.filter)).length > 1)
const chips = computed(() => [
  { key: 'user_id', label: '购买人', value: props.filter.user_id ? (props.labelCache.get(props.filter.user_id) ?? '#' + props.filter.user_id) : undefined },
  ...chipValues(),
  { key: 'date', label: '下单时间', value: props.filter.start_at !== undefined || props.filter.end_at !== undefined ? formatTime(props.filter.start_at, false).slice(0, 10) + ' ~ ' + formatTime(props.filter.end_at, false).slice(0, 10) : undefined },
].filter((chip) => chip.value !== undefined))
const activeCount = computed(() => chips.value.length + Number(!!props.filter.invite_user_id))

function remember(id: number | null, email: string | null) {
  if (id && email) props.labelCache.set(id, email)
}
function normalize(filter: Filter): Filter {
  if (!filter.user_id) delete filter.only_invited
  return filter
}
function change(values: Partial<Filter>) {
  emit('update:filter', normalize({ ...props.filter, ...values }))
}
function patch(values: Partial<Filter>) {
  if (appState.isMobile) draft.value = normalize({ ...draft.value, ...values })
  else change(values)
}
function setDate(value: [number, number] | null) {
  patch(value ? rangeToSeconds(value) : { start_at: undefined, end_at: undefined })
}
function clearChip(key: string) {
  change(key === 'date' ? { start_at: undefined, end_at: undefined } : { [key]: undefined })
}
function openFilters() {
  draft.value = { ...props.filter }
  showFilters.value = true
}
async function applyFilters() {
  await secondaryIdentity.value?.submit()
  if (secondaryIdentity.value?.loading || secondaryIdentity.value?.error) return
  emit('update:filter', normalize({ ...draft.value, trade_no: draft.value.trade_no?.trim() || undefined }))
  showFilters.value = false
}
function resetDraft() {
  draft.value = {}
  drawerRevision.value++
}
const drawerRevision = ref(0)
const rawText = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
watch(() => props.filter.trade_no, (value) => {
  clearTimeout(timer)
  rawText.value = value ?? ''
}, { immediate: true })
function text(key: 'trade_no', value: string, delay: number) {
  if (appState.isMobile) {
    draft.value[key] = value
    return
  }
  rawText.value = value
  clearTimeout(timer)
  if (!value) flushText(key)
  else if (delay) timer = setTimeout(() => flushText(key), delay)
}
function flushText(key: 'trade_no') {
  clearTimeout(timer)
  if (appState.isMobile) return
  const value = rawText.value.trim() || undefined
  if (value !== props.filter[key]) change({ [key]: value })
}
function setPage(page: number) {
  pagination.page = page
  void reload()
}
onBeforeUnmount(() => {
  request?.abort()
  clearTimeout(timer)
})
defineExpose({ reload: () => { if (!props.blocked) void reload() }, loading })
</script>

<template>
  <section class="af-tab">
    <div>
      <div v-if="summary" class="af-scope af-meta">{{ summary.scope === 'inviter' ? '口径：仅统计该邀请人一级分成与其本人实得返佣' : '口径：平台全部订单佣金池' }}</div>
      <stat-tiles :tiles="error ? tiles.map(tile => ({ ...tile, value: null, hint: undefined })) : tiles" :loading="loading || blocked" :variant="4" @select="selectTile" />
    </div>


    <div v-if="appState.isMobile">
      <div class="af-filter-row">
        <identity-filter label="邀请人" placeholder="邀请人 ID 或完整邮箱" :model-value="filter.invite_user_id ?? null" :label-cache="labelCache" @update:model-value="id => change({ invite_user_id: id ?? undefined })" />
        <n-badge :value="activeCount" :show="activeCount > 0" :offset="[-1, 1]">
          <n-button size="small" @click="openFilters"><template #icon><n-icon><funnel-outline /></n-icon></template>筛选</n-button>
        </n-badge>
      </div>
      <div v-if="chips.length" class="af-chips">
        <n-tag v-for="chip in chips" :key="chip.key" size="small" closable @close="clearChip(chip.key)">{{ chip.label }}：{{ chip.value }}</n-tag>
      </div>
    </div>
    <component :is="appState.isMobile ? NDrawer : 'div'" v-bind="appState.isMobile ? { show: showFilters, placement: 'bottom', height: 'min(520px, 85vh)' } : {}" @update:show="showFilters = $event">
      <component :is="appState.isMobile ? NDrawerContent : 'div'" v-bind="appState.isMobile ? { title: '筛选', closable: true, nativeScrollbar: true } : {}">
        <component :is="appState.isMobile ? NForm : 'div'" :key="drawerRevision" :class="appState.isMobile ? 'af-form' : 'af-toolbar'" v-bind="appState.isMobile ? { size: 'small', labelPlacement: 'top' } : {}">

          <template v-if="!appState.isMobile"><identity-filter label="邀请人" placeholder="邀请人 ID 或完整邮箱" :model-value="filter.invite_user_id ?? null" :label-cache="labelCache" @update:model-value="id => change({ invite_user_id: id ?? undefined })" /></template>
          <identity-filter ref="secondaryIdentity" label="购买人" placeholder="购买人 ID 或完整邮箱" :model-value="editFilter.user_id ?? null" :label-cache="labelCache" @update:model-value="id => patch({ user_id: id ?? undefined })" />

          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '订单号' : undefined" :show-feedback="false" style="width: 200px">
            <n-input :value="appState.isMobile ? (draft.trade_no ?? '') : rawText" class="af-mono" maxlength="36" clearable size="small" placeholder="订单号" @update:value="value => text('trade_no', value, 350)" @keyup.enter="flushText('trade_no')" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '订单状态' : undefined" :show-feedback="false" style="width: 120px">
            <n-select :value="editFilter.order_status ?? 'all'" :options="orderStates" size="small" aria-label="订单状态" @update:value="value => patch({ order_status: value === 'all' ? undefined : value })" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '佣金状态' : undefined" :show-feedback="false" style="width: 150px">
            <n-select :value="editFilter.commission_state ?? 'all'" :options="commissionStates" :render-label="commissionOption" size="small" aria-label="佣金状态" @update:value="value => patch({ commission_state: value === 'all' ? undefined : value })" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '下单时间' : undefined" :show-feedback="false" style="width: 260px">
            <n-date-picker :value="secondsToRange(editFilter.start_at, editFilter.end_at)" type="daterange" size="small" clearable start-placeholder="下单时间起" end-placeholder="下单时间止" @update:value="setDate" />
          </component>
          <n-tooltip><template #trigger><div class="af-switch"><n-switch size="small" :value="editFilter.only_invited !== false" :disabled="!editFilter.user_id" aria-label="仅邀请订单" @update:value="value => patch({ only_invited: value ? undefined : false })" />仅邀请订单</div></template>指定购买人后可关闭，以查看其全部订单（含非邀请订单）</n-tooltip>
          <n-button v-if="!appState.isMobile && filtered" quaternary size="small" @click="emit('update:filter', {})"><template #icon><n-icon><close-outline /></n-icon></template>重置筛选</n-button>
        </component>
        <template v-if="appState.isMobile" #footer>
          <n-button @click="resetDraft">重置</n-button>
          <n-button style="margin-left: 8px" @click="showFilters = false">取消</n-button>
          <n-button type="primary" :loading="secondaryIdentity?.loading" style="margin-left: 8px" @click="applyFilters">应用</n-button>
        </template>
      </component>
    </component>

    <state-block v-if="error && !loading && !blocked" tab="orders" kind="error" :message="failure" @action="reload" />
    <template v-else-if="appState.isMobile">
      <div v-if="(loading || blocked) && !data.length" class="af-cards" aria-busy="true">
        <div v-for="i in 3" :key="i" class="af-card af-skeleton"><n-skeleton text :repeat="3" /></div>
      </div>
      <state-block v-else-if="!data.length" tab="orders" kind="empty" :filtered="filtered" @action="emit('update:filter', {})" />
      <div v-else>
        <n-spin :show="loading || blocked" :delay="150">
          <div class="af-cards"><order-card v-for="row in data" :key="row.order_id" :row="row" @order="actions.order(row.trade_no)" /></div>
        </n-spin>
        <div class="af-mobile-page">
          <span class="af-meta">共 {{ pagination.itemCount }} 条</span>
          <n-pagination simple size="small" :page="pagination.page" :page-size="pagination.pageSize" :item-count="pagination.itemCount" @update:page="setPage" />
        </div>
      </div>
    </template>
    <n-data-table v-else remote sticky-expanded-rows size="small" :scroll-x="1520" :row-key="row => row.order_id" :bordered="false" :columns="columns" :data="data" :loading="loading || blocked" :pagination="pagination">
      <template #empty><state-block v-if="!loading && !blocked" tab="orders" kind="empty" :filtered="filtered" @action="emit('update:filter', {})" /></template>
    </n-data-table>
  </section>
</template>
