<script setup lang="ts">
import { ref, useId } from 'vue'
import { NButton, NIcon, NTooltip } from 'naive-ui'
import { ChevronDownOutline } from '@vicons/ionicons5'
import type { LedgerRow } from '@/api/affiliate'
import { formatTime } from '@/utils/format'
import { BalanceTag, LedgerAmount, ledgerOperator, StatusTag, TicketStatus } from './columns'
import { balanceHint, ledgerLabels } from './labels'
import { fmtCents } from './money'
import LedgerExpand from './LedgerExpand.vue'

defineProps<{ row: LedgerRow }>()
defineEmits<{ ticket: [] }>()
const open = ref(false)
const opened = ref(false)
const id = useId()
function toggle() {
  open.value = !open.value
  if (open.value) opened.value = true
}
</script>

<template>
  <article class="af-card ledger-card">
    <header class="af-card-head">
      <div class="af-inline af-wrap"><status-tag :value="ledgerLabels[row.type]" /><balance-tag v-if="row.balance_account === 'balance'" /></div>
      <ledger-amount :row="row" />
    </header>
    <div class="af-truncate" :title="row.user_email ?? undefined">{{ row.user_email ?? '—' }} <span class="af-meta af-mono">#{{ row.user_id }}</span></div>
    <n-tooltip v-if="row.balance_account === 'balance'">
      <template #trigger><div class="af-meta af-num">余额 {{ fmtCents(row.before_balance) }} → * {{ fmtCents(row.after_balance) }}</div></template>
      {{ balanceHint }}
    </n-tooltip>
    <div v-else class="af-meta af-num">余额 {{ fmtCents(row.before_balance) }} → {{ fmtCents(row.after_balance) }}</div>
    <div v-if="row.withdraw_method || row.withdraw_account_masked || row.ticket_id" class="af-inline af-wrap af-meta">
      <span v-if="row.withdraw_method || row.withdraw_account_masked">{{ [row.withdraw_method, row.withdraw_account_masked].filter(Boolean).join(' · ') }}</span>
      <n-button v-if="row.ticket_id" text size="tiny" type="primary" @click="$emit('ticket')">工单 #{{ row.ticket_id }}</n-button><ticket-status :status="row.ticket_status ?? undefined" />
    </div>
    <div class="af-meta af-num af-truncate" :title="ledgerOperator(row)">{{ formatTime(row.created_at, false) }} · {{ ledgerOperator(row) }}</div>
    <footer class="af-card-foot end">
      <n-button text size="small" icon-placement="right" :aria-expanded="open" :aria-controls="id" @click="toggle">
        详情<template #icon><n-icon :class="['af-chevron', { rotated: open }]" aria-hidden="true"><chevron-down-outline /></n-icon></template>
      </n-button>
    </footer>
    <div :id="id" :class="['af-collapse', { open }]" :inert="!open">
      <div class="af-clip"><ledger-expand v-if="opened" :row="row" /></div>
    </div>
  </article>
</template>
