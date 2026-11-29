<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { NBadge, NButton, NDataTable, NDatePicker, NDrawer, NDrawerContent, NForm, NFormItem, NIcon, NInput, NPagination, NSelect, NSkeleton, NSpin, NTag } from 'naive-ui'
import { CloseOutline, FunnelOutline, CashOutline, PeopleOutline, PersonAddOutline, WalletOutline } from '@vicons/ionicons5'
import { fetchAffiliateInvites, type InviteRow, type InviteSummary } from '@/api/affiliate'
import { usePagedTable } from '@/composables/usePagedTable'
import { appState } from '@/stores/app'
import { formatNumber, formatTime } from '@/utils/format'
import IdentityFilter from './IdentityFilter.vue'
import StatTiles, { type Tile } from './StatTiles.vue'
import StateBlock from './StateBlock.vue'
import { fmtCents } from './money'
import { rangeToSeconds, secondsToRange, serializeTabQuery, toApiParams, type TabFilters } from './query'

import type { InvitesFilter as Filter } from './query'
import { attributionLabels } from './labels'
import { inviteColumns, type InviteActions } from './columns'
import InviteCard from './InviteCard.vue'


const props = defineProps<{ filter: Filter; labelCache: Map<number, string>; blocked: boolean }>()
const emit = defineEmits<{ 'update:filter': [Filter]; drill: ['orders', TabFilters['orders']] | ['ledger', TabFilters['ledger']] }>()
const router = useRouter()
const summary = ref<InviteSummary | null>(null)
const currency = ref<string>()

const money = (amount: number) => fmtCents(amount, { symbol: currency.value })
let request: AbortController | undefined

const attributions = [{ label: '全部归因', value: 'all' }, ...Object.entries(attributionLabels).map(([value, item]) => ({ value, label: item.label }))]
const consumption = [{ label: '全部消费', value: 'all' }, { label: '已消费', value: 'yes' }, { label: '未消费', value: 'no' }]
const chipValues = () => [
  { key: 'invite_code', label: '邀请码', value: props.filter.invite_code },
  { key: 'attribution_source', label: '归因来源', value: props.filter.attribution_source && attributionLabels[props.filter.attribution_source].label },
  { key: 'has_order', label: '是否消费', value: consumption.find((o) => o.value === props.filter.has_order)?.label },
] as const

const tiles = computed<Tile[]>(() => {
  const s = summary.value
  return [
    { key: 'total', label: '受邀总人数', value: s ? formatNumber(s.total_invitees) : null, hint: s ? '未消费 ' + formatNumber(s.unconsumed_invitees) : undefined, icon: PeopleOutline, tone: 'primary', clickable: true, active: !props.filter.has_order },
    { key: 'consumed', label: '已消费人数', value: s ? formatNumber(s.consumed_invitees) : null, hint: s ? formatNumber(s.total_paid_orders) + ' 笔已付订单' : undefined, icon: PersonAddOutline, tone: 'success', clickable: true, active: props.filter.has_order === 'yes' },
    { key: 'amount', label: '累计消费额', value: s ? money(s.total_consumed_amount) : null, hint: '已付订单实付合计', icon: CashOutline, tone: 'info' },
    { key: 'commission', label: '佣金 已确认 / 待确认', value: s ? money(s.total_earned_commission) : null, hint: s ? '待确认 ' + money(s.total_pending_commission) : undefined, icon: WalletOutline, tone: 'warning' },
  ]
})
function selectTile(key: string) {
  change({ has_order: key === 'consumed' && props.filter.has_order !== 'yes' ? 'yes' : undefined })
}
const actions: InviteActions = {
  user: (id) => change({ user_id: id }),
  inviter: (id) => change({ invite_user_id: id }),
  orders: (row) => emit('drill', 'orders', row.invite_user_id === null ? { user_id: row.user_id, only_invited: false } : { user_id: row.user_id, invite_user_id: row.invite_user_id }),
  invited: (row) => emit('update:filter', { invite_user_id: row.user_id }),
  ledger: (row) => emit('drill', 'ledger', { user_id: row.user_id }),
  manage: (row) => void router.push({ path: '/user/manage', query: { id: String(row.user_id) } }),
}
const columns = inviteColumns(actions)

function rememberRows(rows: InviteRow[]) {
  for (const row of rows) {
    remember(row.user_id, row.email)
    remember(row.invite_user_id, row.invite_user_email)
    remember(row.register_invite_user_id, row.register_invite_user_email)
  }
}

const { data, loading, error, pagination, reload, search } = usePagedTable<InviteRow>(async (page) => {
  request?.abort()
  const controller = new AbortController()
  request = controller
  const res = await fetchAffiliateInvites(toApiParams('invites', props.filter, page), { silent: true, signal: controller.signal })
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
const filtered = computed(() => Object.keys(serializeTabQuery('invites', props.filter)).length > 1)
const chips = computed(() => [
  { key: 'user_id', label: '被邀人', value: props.filter.user_id ? (props.labelCache.get(props.filter.user_id) ?? '#' + props.filter.user_id) : undefined },
  ...chipValues(),
  { key: 'date', label: '注册时间', value: props.filter.start_at !== undefined || props.filter.end_at !== undefined ? formatTime(props.filter.start_at, false).slice(0, 10) + ' ~ ' + formatTime(props.filter.end_at, false).slice(0, 10) : undefined },
].filter((chip) => chip.value !== undefined))
const activeCount = computed(() => chips.value.length + Number(!!props.filter.invite_user_id))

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
  emit('update:filter', normalize({ ...draft.value, invite_code: draft.value.invite_code?.trim() || undefined }))
  showFilters.value = false
}
function resetDraft() {
  draft.value = {}
  drawerRevision.value++
}
const drawerRevision = ref(0)
const rawText = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
watch(() => props.filter.invite_code, (value) => {
  clearTimeout(timer)
  rawText.value = value ?? ''
}, { immediate: true })
function text(key: 'invite_code', value: string, delay: number) {
  if (appState.isMobile) {
    draft.value[key] = value
    return
  }
  rawText.value = value
  clearTimeout(timer)
  if (!value) flushText(key)
  else if (delay) timer = setTimeout(() => flushText(key), delay)
}
function flushText(key: 'invite_code') {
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
          <identity-filter ref="secondaryIdentity" label="被邀人" placeholder="被邀人 ID 或完整邮箱" :model-value="editFilter.user_id ?? null" :label-cache="labelCache" @update:model-value="id => patch({ user_id: id ?? undefined })" />

          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '邀请码' : undefined" :show-feedback="false" style="width: 140px">
            <n-input :value="appState.isMobile ? (draft.invite_code ?? '') : rawText" class="af-mono" maxlength="32" clearable size="small" placeholder="邀请码" @update:value="value => text('invite_code', value, 0)" @keyup.enter="flushText('invite_code')" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '归因来源' : undefined" :show-feedback="false" style="width: 150px">
            <n-select :value="editFilter.attribution_source ?? 'all'" :options="attributions" size="small" aria-label="归因来源" @update:value="value => patch({ attribution_source: value === 'all' ? undefined : value })" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '是否消费' : undefined" :show-feedback="false" style="width: 120px">
            <n-select :value="editFilter.has_order ?? 'all'" :options="consumption" size="small" aria-label="是否消费" @update:value="value => patch({ has_order: value === 'all' ? undefined : value })" />
          </component>
          <component :is="fieldShell" class="af-field" :label="appState.isMobile ? '注册时间' : undefined" :show-feedback="false" style="width: 260px">
            <n-date-picker :value="secondsToRange(editFilter.start_at, editFilter.end_at)" type="daterange" size="small" clearable start-placeholder="注册时间起" end-placeholder="注册时间止" @update:value="setDate" />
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

    <state-block v-if="error && !loading && !blocked" tab="invites" kind="error" :message="failure" @action="reload" />
    <template v-else-if="appState.isMobile">
      <div v-if="(loading || blocked) && !data.length" class="af-cards" aria-busy="true">
        <div v-for="i in 3" :key="i" class="af-card af-skeleton"><n-skeleton text :repeat="3" /></div>
      </div>
      <state-block v-else-if="!data.length" tab="invites" kind="empty" :filtered="filtered" @action="emit('update:filter', {})" />
      <div v-else>
        <n-spin :show="loading || blocked" :delay="150">
          <div class="af-cards"><invite-card v-for="row in data" :key="row.user_id" :row="row" @orders="actions.orders(row)" @invited="actions.invited(row)" @ledger="actions.ledger(row)" /></div>
        </n-spin>
        <div class="af-mobile-page">
          <span class="af-meta">共 {{ pagination.itemCount }} 条</span>
          <n-pagination simple size="small" :page="pagination.page" :page-size="pagination.pageSize" :item-count="pagination.itemCount" @update:page="setPage" />
        </div>
      </div>
    </template>
    <n-data-table v-else remote size="small" :scroll-x="1360" :row-key="row => row.user_id" :bordered="false" :columns="columns" :data="data" :loading="loading || blocked" :pagination="pagination">
      <template #empty><state-block v-if="!loading && !blocked" tab="invites" kind="empty" :filtered="filtered" @action="emit('update:filter', {})" /></template>
    </n-data-table>
  </section>
</template>
