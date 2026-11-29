<script setup lang="ts">
import { computed, markRaw, nextTick, onBeforeUnmount, reactive, ref, useId, watch } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'
import { NButton, NIcon, NTabPane, NTabs } from 'naive-ui'
import { RefreshOutline } from '@vicons/ionicons5'
import PageContainer from '@/components/PageContainer.vue'
import { findUserByEmail } from '@/api/user'
import { appState } from '@/stores/app'
import InvitesTab from './affiliate/InvitesTab.vue'
import OrdersTab from './affiliate/OrdersTab.vue'
import LedgerTab from './affiliate/LedgerTab.vue'
import StateBlock from './affiliate/StateBlock.vue'
import { parseTabQuery, serializeTabQuery, tabs, type AffiliateTab, type TabFilters } from './affiliate/query'

const route = useRoute()
const router = useRouter()
const activeTab = ref<AffiliateTab>(parseTabQuery(route.query).tab)
const tabsId = useId()
const filters = reactive<TabFilters>({ invites: {}, orders: {}, ledger: {} })
const labels = reactive(new Map<number, string>())
const resolving = ref(false)
type QueryIssue = { kind: 'unmatched' | 'error'; message: string }
const issue = ref<QueryIssue | null>(null)
const ready = ref(false)
const components = { invites: markRaw(InvitesTab), orders: markRaw(OrdersTab), ledger: markRaw(LedgerTab) }
const titles = computed(() => ({
  invites: '受邀关系',
  orders: appState.isMobile ? '受邀订单' : '受邀订单与佣金',
  ledger: appState.isMobile ? '扣佣流水' : '扣除与提现流水',
}))
type TabHandle = { reload: () => void; loading: boolean }
const handles = reactive<Partial<Record<AffiliateTab, TabHandle>>>({})
const loading = computed(() => resolving.value || !!handles[activeTab.value]?.loading)
let revision = 0
let lastWrittenQuery: { key: string } | null = null

const queryKey = (query: LocationQuery) => JSON.stringify(Object.entries(query).sort(([a], [b]) => a.localeCompare(b)))

function replaceQuery() {
  const tab = activeTab.value
  const query = serializeTabQuery(tab, filters[tab])
  const key = queryKey(query)
  if (key === queryKey(route.query)) return
  const write = { key }
  lastWrittenQuery = write
  const clearFailedWrite = () => {
    if (lastWrittenQuery === write) lastWrittenQuery = null
  }
  void router.replace({ query }).then((failure) => {
    if (failure) clearFailedWrite()
  }, clearFailedWrite)
}

async function applyQuery(query: LocationQuery) {
  const request = ++revision
  const parsed = parseTabQuery(query)
  const tab = parsed.tab
  const emails = Object.entries(parsed.pendingEmails) as [keyof typeof parsed.pendingEmails, string][]
  resolving.value = emails.length > 0
  issue.value = null
  activeTab.value = tab
  ready.value = true
  const filter = parsed[tab]
  let problem: QueryIssue | null = null
  const lookup = new Map<string, ReturnType<typeof findUserByEmail>>()
  for (const [field, email] of emails) {
    try {
      const normalized = email.toLowerCase()
      let pending = lookup.get(normalized)
      if (!pending) {
        pending = findUserByEmail(email, { silent: true })
        lookup.set(normalized, pending)
      }
      const user = await pending
      if (request !== revision) return
      if (!user) {
        problem = { kind: 'unmatched', message: email }
        break
      }
      Object.assign(filter, { [field]: user.id })
      labels.set(user.id, user.email)
    } catch {
      if (request !== revision) return
      problem = { kind: 'error', message: '邮箱解析失败，请重试' }
      break
    }
  }
  filters[tab] = filter
  issue.value = problem
  resolving.value = false
  if (emails.length && !problem) replaceQuery()
}

watch(() => route.query, (query) => {
  if (route.name !== 'FinanceAffiliate') return
  if (lastWrittenQuery?.key === queryKey(query)) {
    lastWrittenQuery = null
    return
  }
  void applyQuery(query)
}, { immediate: true })
onBeforeUnmount(() => { revision++ })

function switchTab(tab: AffiliateTab) {
  ++revision
  issue.value = null
  resolving.value = false
  ready.value = true
  activeTab.value = tab
  replaceQuery()
}

function tabProps(tab: AffiliateTab) {
  return {
    id: tabsId + '-tab-' + tab,
    role: 'tab',
    tabindex: activeTab.value === tab ? 0 : -1,
    'aria-selected': activeTab.value === tab,
    'aria-controls': tabsId + '-panel-' + tab,
    onKeydown(event: KeyboardEvent) {
      const index = tabs.indexOf(tab)
      const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }
      const offset = offsets[event.key]
      const next = offset ? tabs[(index + offset + tabs.length) % tabs.length]
        : event.key === 'Home' ? tabs[0]
        : event.key === 'End' ? tabs[tabs.length - 1]
        : event.key === 'Enter' || event.key === ' ' ? tab
        : null
      if (!next) return
      event.preventDefault()
      switchTab(next)
      void nextTick(() => document.getElementById(tabsId + '-tab-' + next)?.focus())
    },
  }
}

function setFilter<T extends AffiliateTab>(tab: T, filter: TabFilters[T]) {
  if (tab !== activeTab.value) return
  ++revision
  issue.value = null
  resolving.value = false
  filters[tab] = filter
  replaceQuery()
}

function drill<T extends AffiliateTab>(tab: T, filter: TabFilters[T]) {
  filters[tab] = filter
  switchTab(tab)
}

function refresh() {
  if (issue.value?.kind === 'error') void applyQuery(route.query)
  else if (!issue.value) handles[activeTab.value]?.reload()
}

function bindHandle(tab: AffiliateTab, instance: unknown) {
  handles[tab] = (instance as TabHandle | null) ?? undefined
}
</script>

<template>
  <page-container title="邀请与佣金" description="查看受邀关系与订单佣金确认进度，追溯每一笔佣金扣除、提现打款与返佣入账。金额单位：元。">
    <template #extra>
      <n-button tertiary size="small" aria-label="刷新" :loading="loading" @click="refresh">
        <template #icon><n-icon><refresh-outline /></n-icon></template>
        <template v-if="!appState.isMobile">刷新</template>
      </n-button>
    </template>
    <n-tabs class="af-workbench" type="segment" :size="appState.isMobile ? 'small' : 'medium'" :value="activeTab" @update:value="switchTab">
      <n-tab-pane
        v-for="tab in tabs" :id="tabsId + '-panel-' + tab" :key="tab" :name="tab"
        :tab="titles[tab]" :tab-props="tabProps(tab)" display-directive="show:lazy"
        role="tabpanel" :aria-labelledby="tabsId + '-tab-' + tab"
      >
        <state-block v-if="tab === activeTab && issue" :tab="tab" :kind="issue.kind" :message="issue.message" @action="issue.kind === 'unmatched' ? setFilter(tab, {}) : refresh()" />
        <component
          :is="components[tab]" v-if="ready" v-show="!issue || tab !== activeTab"
          :ref="(instance) => bindHandle(tab, instance)" :filter="filters[tab]" :label-cache="labels"
          :blocked="tab === activeTab && (resolving || !!issue)" @update:filter="setFilter(tab, $event)" @drill="drill"
        />
      </n-tab-pane>
    </n-tabs>
  </page-container>
</template>

<style>
.af-workbench, .af-tab { min-width: 0; }
.af-workbench .n-tab-pane { padding-top: 16px; }
.af-tab { display: flex; flex-direction: column; gap: 16px; color: var(--text-color); font-size: 13px; line-height: 1.6; }
.af-inline { display: flex; align-items: center; gap: 6px; min-width: 0; }
.af-wrap { flex-wrap: wrap; }
.af-truncate { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.af-meta { color: var(--text-muted); font-size: 12px; line-height: 1.5; }
.af-num { font-variant-numeric: tabular-nums; }
.af-mono, .af-order-link, .af-code { font-family: var(--font-mono); }
.af-code { padding: 1px 6px; border-radius: 6px; background: var(--code-bg); font-size: 12px; overflow-wrap: anywhere; }
.af-success { color: var(--success-color); }
.af-warning { color: var(--warning-color); }
.af-error { color: var(--error-color); }
.af-balance, .af-order-link { font-size: 12.5px; }
.af-identity-link, .af-order-link { min-width: 0; max-width: 100%; }
.af-identity-link .n-button__content, .af-order-link .n-button__content { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.af-identity-link + .n-icon { flex: none; }
.af-ledger-amount { white-space: nowrap; font-size: 15px; font-weight: 650; }
.af-ticket-status { display: inline-flex; align-items: center; gap: 4px; color: var(--text-muted); font-size: 12px; white-space: nowrap; }
.af-ticket-status::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--text-muted); }
.af-ticket-status.active::before { background: var(--warning-color); }
.af-expand { display: grid; background: var(--body-color); padding: 12px 16px 14px 56px; min-width: 0; }
.af-expand h4 { margin: 0 0 6px; font-size: 12px; font-weight: 600; color: var(--text-muted); }
.af-expand dl, .af-expand dd { margin: 0; }
.af-kv { display: grid; grid-template-columns: 104px minmax(0,1fr); gap: 6px; align-items: start; line-height: 1.6; }
.af-kv dt { color: var(--text-muted); }
.af-kv dd { overflow-wrap: anywhere; }
.af-empty-line { border-radius: 8px; background: var(--hover-color); color: var(--text-muted); font-size: 12px; padding: 8px 10px; }
.af-toolbar, .af-toolbar-line { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-start; min-width: 0; }
.af-toolbar-line { flex-basis: 100%; }
.af-field { max-width: 100%; flex: none; }
.af-field .n-input, .af-field .n-select, .af-field .n-date-picker, .af-field .n-input-number { width: 100%; }
.af-form { display: flex; flex-direction: column; min-width: 0; gap: 12px; }
.af-form .n-form-item { margin: 0; }
.af-form .af-field { width: 100% !important; }
.af-switch { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; }
.af-scope { text-align: right; margin-bottom: 6px; }
.af-radio .n-radio-group { display: inline-flex; flex-wrap: wrap; }
.af-filter-row { display: flex; gap: 8px; align-items: flex-start; min-width: 0; }
.af-filter-row > .identity { flex: 1; }
.af-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.af-chips .n-tag { max-width: 100%; }
.af-chips .n-tag__content { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.af-cards { display: grid; gap: 10px; }
.af-card { display: grid; gap: 4px; min-width: 0; padding: 12px 14px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--card-color); }
.af-card-head, .af-card-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; min-width: 0; }
.af-card-head > .n-tag, .af-card-foot > .n-button { flex: none; }
.af-card-foot.end { justify-content: flex-end; }
.af-card-title { font-size: 14px; font-weight: 600; color: var(--text-strong); }
.af-card .af-ledger-amount { font-size: 17px; }
.af-card .af-expand { padding: 0; background: var(--card-color); }
.af-skeleton { min-height: 112px; }
.af-metrics { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 6px; margin: 4px 0; }
.af-metrics > div { display: flex; flex-direction: column; border-radius: 8px; padding: 6px 8px; background: var(--hover-color); min-width: 0; }
.af-metrics span { font-size: 11.5px; color: var(--text-muted); }
.af-metrics strong { color: var(--text-strong); font-size: 14px; font-weight: 650; white-space: nowrap; }
.af-metrics strong.af-success { color: var(--success-color); }
.af-card-actions { gap: 8px; margin-top: 6px; }
.af-mobile-page { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 12px; }
.af-chevron { transition: transform 200ms ease; }
.af-chevron.rotated { transform: rotate(180deg); }
.af-collapse { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 220ms cubic-bezier(0.2,0,0,1), opacity 180ms ease-out; }
.af-collapse.open { grid-template-rows: 1fr; opacity: 1; }
.af-clip { min-height: 0; min-width: 0; overflow: hidden; }
@media (prefers-reduced-motion: reduce) { .af-workbench * { transition: none !important; animation: none !important; } }
</style>
