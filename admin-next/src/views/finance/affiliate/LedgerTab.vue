<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { NBadge, NButton, NDataTable, NDatePicker, NDrawer, NDrawerContent, NForm, NFormItem, NIcon, NInput, NPagination, NSelect, NSkeleton, NSpin, NTag } from 'naive-ui'
import { CloseOutline, FunnelOutline, GiftOutline, InformationCircleOutline, ListOutline, SwapHorizontalOutline, TrendingDownOutline, WalletOutline } from '@vicons/ionicons5'
import { fetchAffiliateLedger, type LedgerRow, type LedgerSummary } from '@/api/affiliate'
import { usePagedTable } from '@/composables/usePagedTable'
import { appState } from '@/stores/app'
import { formatNumber, formatTime } from '@/utils/format'
import IdentityFilter from './IdentityFilter.vue'
import StatTiles, { type Tile } from './StatTiles.vue'
import StateBlock from './StateBlock.vue'
import { fmtCents } from './money'
import { rangeToSeconds, secondsToRange, serializeTabQuery, toApiParams } from './query'

import { NInputNumber, NRadioButton, NRadioGroup } from 'naive-ui'
import type { LedgerCategory, LedgerFilter as Filter } from './query'
import { ledgerLabels } from './labels'
import { ledgerColumns, type LedgerActions } from './columns'
import LedgerCard from './LedgerCard.vue'


const props = defineProps<{ filter: Filter; labelCache: Map<number, string>; blocked: boolean }>()
const emit = defineEmits<{ 'update:filter': [Filter] }>()
const router = useRouter()
const summary = ref<LedgerSummary | null>(null)
const currency = ref<string>()
const withdrawMethods = ref<string[]>([])
const money = (amount: number) => fmtCents(amount, { symbol: currency.value })
let request: AbortController | undefined

const categories = [
  { label: '全部', value: 'all' }, { label: '提现打款', value: 'withdrawals' }, { label: '全部扣除', value: 'deductions' },
  { label: '管理操作', value: 'admin_ops' }, { label: '返佣入账', value: 'credits' },
] as const
const accounts = [{ label: '全部账户', value: 'all' }, { label: '佣金余额', value: 'commission_balance' }, { label: '直入消费余额', value: 'balance' }]
const typeOptions = Object.entries(ledgerLabels).map(([value, item]) => ({ value, label: item.label }))
const methodOptions = computed(() => [...new Set([...withdrawMethods.value, editFilter.value.withdraw_method].filter((value): value is string => !!value))].map((value) => ({ value, label: value })))
const chipValues = () => [
  { key: 'category', label: '分类', value: props.filter.type ? undefined : categories.find((o) => o.value === props.filter.category)?.label },
  { key: 'type', label: '类型', value: props.filter.type && ledgerLabels[props.filter.type].label },
  { key: 'balance_account', label: '账户', value: accounts.find((o) => o.value === props.filter.balance_account)?.label },
  { key: 'withdraw_method', label: '提现方式', value: props.filter.withdraw_method },
  { key: 'ticket_id', label: '工单', value: props.filter.ticket_id ? '#' + props.filter.ticket_id : undefined },
  { key: 'keyword', label: '关键词', value: props.filter.keyword },
] as const

const tiles = computed<Tile[]>(() => {
  const s = summary.value
  return [
    { key: 'all', label: '总笔数', value: s ? formatNumber(s.total_count) : null, icon: ListOutline, tone: 'primary', clickable: true, active: !props.filter.type && !props.filter.category },
    { key: 'withdraw_payout', label: '提现打款', value: s ? money(s.withdraw_payout_amount) : null, hint: s ? formatNumber(s.withdraw_payout_count) + ' 笔' : undefined, icon: WalletOutline, tone: 'warning', clickable: true, active: props.filter.type === 'withdraw_payout' },
    { key: 'admin_deduct', label: '手动扣除', value: s ? money(s.admin_deduct_amount) : null, hint: s ? formatNumber(s.admin_deduct_count) + ' 笔 · 手动增加 ' + money(s.admin_add_amount) : undefined, icon: TrendingDownOutline, tone: 'warning', clickable: true, active: props.filter.type === 'admin_deduct' },
    { key: 'transfer_to_balance', label: '划转至余额', value: s ? money(s.transfer_out_amount) : null, hint: s ? formatNumber(s.transfer_out_count) + ' 笔' : undefined, icon: SwapHorizontalOutline, tone: 'info', clickable: true, active: props.filter.type === 'transfer_to_balance' },
    { key: 'commission_credit', label: '返佣入账', value: s ? money(s.commission_credit_amount) : null, hint: s ? '入佣金 ' + money(s.commission_credit_to_commission_amount) + ' · 直入消费 ' + money(s.commission_credit_to_balance_amount) : undefined, icon: GiftOutline, tone: 'success', clickable: true, active: props.filter.type === 'commission_credit' },
  ]
})
function selectTile(key: string) {
  if (key === 'all') change({ category: undefined, type: undefined })
  else change({ type: key as Filter['type'] })
}
function setCategory(value: LedgerCategory | 'all') {
  patch({ category: value === 'all' ? undefined : value })
}
function setWithdrawMethod(value: unknown) {
  patch({ withdraw_method: typeof value === 'string' ? value.trim().slice(0, 64) || undefined : undefined })
}
const actions: LedgerActions = {
  user: (id) => change({ user_id: id }),
  ticket: (row) => {
    if (!row.ticket_id) return
    void router.push({ path: '/user/ticket', query: { status: 'all', user_id: String(row.user_id), id: String(row.ticket_id) } })
  },
  order: (trade_no) => void router.push({ path: '/finance/order', query: { trade_no } }),
}
const columns = ledgerColumns(actions)

function rememberRows(rows: LedgerRow[]) {
  for (const row of rows) {
    remember(row.user_id, row.user_email)
    remember(row.admin_id, row.admin_email)
    remember(row.related_user_id, row.related_user_email)
  }
}

const { data, loading, error, pagination, reload, search } = usePagedTable<LedgerRow>(async (page) => {
  request?.abort()
  const controller = new AbortController()
  request = controller
  const res = await fetchAffiliateLedger(toApiParams('ledger', props.filter, page), { silent: true, signal: controller.signal })
  if (!controller.signal.aborted) {
    summary.value = res.summary
    currency.value = res.meta.currency_symbol
    withdrawMethods.value = res.meta.withdraw_methods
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
const filtered = computed(() => Object.keys(serializeTabQuery('ledger', props.filter)).length > 1)
const chips = computed(() => [
  { key: 'admin_id', label: '操作管理员', value: props.filter.admin_id ? (props.labelCache.get(props.filter.admin_id) ?? '#' + props.filter.admin_id) : undefined },
  ...chipValues(),
  { key: 'date', label: '发生时间', value: props.filter.start_at !== undefined || props.filter.end_at !== undefined ? formatTime(props.filter.start_at, false).slice(0, 10) + ' ~ ' + formatTime(props.filter.end_at, false).slice(0, 10) : undefined },
].filter((chip) => chip.value !== undefined))
const activeCount = computed(() => chips.value.length + Number(!!props.filter.user_id))

function remember(id: number | null, email: string | null) {
  if (id && email) props.labelCache.set(id, email)
}
function normalize(filter: Filter): Filter {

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
  emit('update:filter', normalize({ ...draft.value, keyword: draft.value.keyword?.trim() || undefined }))
  showFilters.value = false
}
function resetDraft() {
  draft.value = {}
  drawerRevision.value++
}
const drawerRevision = ref(0)
const rawText = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
watch(() => props.filter.keyword, (value) => {
  clearTimeout(timer)
  rawText.value = value ?? ''
}, { immediate: true })
function text(key: 'keyword', value: string, delay: number) {
  if (appState.isMobile) {
    draft.value[key] = value
    return
  }
  rawText.value = value
  clearTimeout(timer)
  if (!value) flushText(key)
  else if (delay) timer = setTimeout(() => flushText(key), delay)
}
function flushText(key: 'keyword') {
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

      <stat-tiles :tiles="error ? tiles.map(tile => ({ ...tile, value: null, hint: undefined })) : tiles" :loading="loading || blocked" :variant="5" @select="selectTile" />
    </div>
    <div class="af-inline af-meta"><n-icon size="13" aria-hidden="true"><information-circle-outline /></n-icon> 流水自佣金账本启用起记录；此前的历史提现与扣佣不回填。</div>

    <div v-if="appState.isMobile">
      <div class="af-filter-row">
        <identity-filter label="目标用户" placeholder="目标用户 ID 或完整邮箱" :model-value="filter.user_id ?? null" :label-cache="labelCache" @update:model-value="id => change({ user_id: id ?? undefined })" />
        <n-badge :value="activeCount" :show="activeCount > 0" :offset="[-1, 1]">
          <n-button size="small" @click="openFilters"><template #icon><n-icon><funnel-outline /></n-icon></template>筛选</n-button>
        </n-badge>
      </div>
      <div v-if="chips.length" class="af-chips">
        <n-tag v-for="chip in chips" :key="chip.key" size="small" closable @close="clearChip(chip.key)">{{ chip.label }}：{{ chip.value }}</n-tag>
      </div>
    </div>
    <component :is="appState.isMobile ? NDrawer : 'div'" v-bind="appState.isMobile ? { show: showFilters, placement: 'bottom', height: 'min(580px, 85vh)' } : {}" @update:show="showFilters = $event">
      <component :is="appState.isMobile ? NDrawerContent : 'div'" v-bind="appState.isMobile ? { title: '筛选', closable: true, nativeScrollbar: true } : {}">
        <component :is="appState.isMobile ? NForm : 'div'" :key="drawerRevision" :class="appState.isMobile ? 'af-form' : 'af-toolbar'" v-bind="appState.isMobile ? { size: 'small', labelPlacement: 'top' } : {}">
          <div :class="appState.isMobile ? 'af-form' : 'af-toolbar-line'">
          <template v-if="!appState.isMobile"><identity-filter label="目标用户" placeholder="目标用户 ID 或完整邮箱" :model-value="filter.user_id ?? null" :label-cache="labelCache" @update:model-value="id => change({ user_id: id ?? undefined })" /></template>
          <identity-filter ref="secondaryIdentity" label="操作管理员" placeholder="管理员 ID 或邮箱" :model-value="editFilter.admin_id ?? null" :label-cache="labelCache" @update:model-value="id => patch({ admin_id: id ?? undefined })" />
          <div class="af-inline af-wrap af-radio">
    <n-radio-group :value="editFilter.category ?? 'all'" :disabled="!!editFilter.type" size="small" aria-label="流水分类" @update:value="setCategory">
      <n-radio-button v-for="category in categories" :key="category.value" :value="category.value">{{ category.label }}</n-radio-button>
    </n-radio-group>
    <span v-if="editFilter.type" class="af-meta">已按精确类型筛选</span>
  </div>
          </div>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '精确类型' : undefined" :show-feedback="false" style="width: 140px">
            <n-select :value="editFilter.type ?? null" :options="typeOptions" clearable size="small" placeholder="精确类型" @update:value="value => patch({ type: value ?? undefined })" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '账户' : undefined" :show-feedback="false" style="width: 140px">
            <n-select :value="editFilter.balance_account ?? 'all'" :options="accounts" size="small" aria-label="账户轨道" @update:value="value => patch({ balance_account: value === 'all' ? undefined : value })" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '提现方式' : undefined" :show-feedback="false" style="width: 140px">
            <n-select :value="editFilter.withdraw_method ?? null" :options="methodOptions" :input-props="{ maxlength: 64 }" filterable tag clearable size="small" placeholder="提现方式" @update:value="setWithdrawMethod" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '工单号' : undefined" :show-feedback="false" style="width: 110px">
            <n-input-number :value="editFilter.ticket_id ?? null" :show-button="false" :min="1" :precision="0" clearable size="small" placeholder="工单 #" @update:value="value => patch({ ticket_id: value && Number.isSafeInteger(value) && value > 0 ? value : undefined })" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '关键词' : undefined" :show-feedback="false" style="width: 180px">
            <n-input :value="appState.isMobile ? (draft.keyword ?? '') : rawText" maxlength="100" clearable size="small" placeholder="说明 / 备注 / 订单号" @update:value="value => text('keyword', value, 350)" @keyup.enter="flushText('keyword')" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '发生时间' : undefined" :show-feedback="false" style="width: 260px">
            <n-date-picker :value="secondsToRange(editFilter.start_at, editFilter.end_at)" type="daterange" size="small" clearable start-placeholder="发生时间起" end-placeholder="发生时间止" @update:value="setDate" />
          </component>

          <n-button v-if="!appState.isMobile && filtered" quaternary size="small" @click="emit('update:filter', {})"><template #icon><n-icon><close-outline /></n-icon></template>重置筛选</n-button>
        </component>
        <template v-if="appState.isMobile" #footer>
          <n-button @click="resetDraft">重置</n-button>
          <n-button style="margin-left: 8px" @click="showFilters = false">取消</n-button>
          <n-button type="primary" :loading="secondaryIdentity?.loading" style="margin-left: 8px" @click="applyFilters">应用</n-button>
        </template>
      </component>
    </component>

    <state-block v-if="error && !loading && !blocked" tab="ledger" kind="error" :message="failure" @action="reload" />
    <template v-else-if="appState.isMobile">
      <div v-if="(loading || blocked) && !data.length" class="af-cards" aria-busy="true">
        <div v-for="i in 3" :key="i" class="af-card af-skeleton"><n-skeleton text :repeat="3" /></div>
      </div>
      <state-block v-else-if="!data.length" tab="ledger" kind="empty" :filtered="filtered" @action="emit('update:filter', {})" />
      <div v-else>
        <n-spin :show="loading || blocked" :delay="150">
          <div class="af-cards"><ledger-card v-for="row in data" :key="row.id" :row="row" @ticket="actions.ticket(row)" /></div>
        </n-spin>
        <div class="af-mobile-page">
          <span class="af-meta">共 {{ pagination.itemCount }} 条</span>
          <n-pagination simple size="small" :page="pagination.page" :page-size="pagination.pageSize" :item-count="pagination.itemCount" @update:page="setPage" />
        </div>
      </div>
    </template>
    <n-data-table v-else remote sticky-expanded-rows size="small" :scroll-x="1640" :row-key="row => row.id" :bordered="false" :columns="columns" :data="data" :loading="loading || blocked" :pagination="pagination">
      <template #empty><state-block v-if="!loading && !blocked" tab="ledger" kind="empty" :filtered="filtered" @action="emit('update:filter', {})" /></template>
    </n-data-table>
  </section>
</template>
