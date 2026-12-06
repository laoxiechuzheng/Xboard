<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { NButton, NIcon, NTag } from 'naive-ui'
import { ArrowForwardOutline, ChevronDownOutline, EyeOutline, ShieldCheckmarkOutline, TimeOutline, WarningOutline } from '@vicons/ionicons5'
import type { LedgerLite } from '@/api/affiliate'
import { ledgerLabels } from '@/views/finance/affiliate/labels'
import { fmtCents, signedCents } from '@/views/finance/affiliate/money'
import { formatTime } from '@/utils/format'
import { duplicateWarning } from './commissionForm'

const props = defineProps<{ rows: LedgerLite[]; ticketId: number | null; userId: number; compact?: boolean }>()
const open = ref(false)
const contentId = useId()
const warning = computed(() => duplicateWarning(props.rows, props.ticketId, Math.floor(Date.now() / 1000)))
const latest = computed(() => props.rows[0])
function openLedger() {
  window.open('#/finance/affiliate?tab=ledger&user_id=' + props.userId, '_blank', 'noopener')
}
</script>

<template>
  <div :class="['recent', { compact }]">
    <button type="button" class="recent-toggle" :disabled="!latest" :aria-expanded="open" :aria-controls="contentId" @click="open = !open">
      <n-icon size="14" aria-hidden="true"><time-outline /></n-icon>
      <template v-if="latest">
        <strong>最近扣佣参考</strong>
        <span class="summary">{{ formatTime(latest.created_at, false) }} {{ ledgerLabels[latest.type]?.label ?? latest.type }} {{ signedCents(latest.amount) }}{{ latest.ticket_id ? ' · #' + latest.ticket_id : '' }}</span>
        <n-icon :class="['chevron', { rotated: open }]" size="14" aria-hidden="true"><chevron-down-outline /></n-icon>
      </template>
      <template v-else>账本启用以来暂无佣金变动记录</template>
    </button>
    <div v-if="warning && !compact" class="warning"><n-icon aria-hidden="true"><warning-outline /></n-icon> {{ warning }}</div>
    <div :id="contentId" :class="['collapse', { open }]" :inert="!open">
      <div class="clip">
        <div v-for="row in rows.slice(0, 5)" :key="row.id" class="entry">
          <div>
            <n-tag v-if="ledgerLabels[row.type]" size="small" round :bordered="false" :type="ledgerLabels[row.type].type">
              <template #icon><n-icon size="13" aria-hidden="true"><component :is="ledgerLabels[row.type].icon" /></n-icon></template>
              {{ ledgerLabels[row.type].label }}
            </n-tag>
            <span class="meta"> {{ formatTime(row.created_at, false) }}</span>
            <div class="meta">{{ [fmtCents(row.before_balance) + ' → ' + fmtCents(row.after_balance), row.ticket_id && '#' + row.ticket_id, [row.withdraw_method, row.withdraw_account_masked].filter(Boolean).join(' '), row.admin_email].filter(Boolean).join(' · ') }}</div>
            <div v-if="row.user_note" class="note"><n-icon size="11" aria-hidden="true"><eye-outline /></n-icon> {{ row.user_note }}</div>
            <div v-if="row.admin_note" class="meta"><n-icon size="11" aria-hidden="true"><shield-checkmark-outline /></n-icon> {{ row.admin_note }}</div>
          </div>
          <strong :class="['amount', row.amount > 0 ? 'credit' : row.type === 'withdraw_payout' ? 'warning' : 'debit']">{{ signedCents(row.amount) }}</strong>
        </div>
        <n-button text size="tiny" type="primary" icon-placement="right" @click="openLedger">
          查看全部流水<template #icon><n-icon><arrow-forward-outline /></n-icon></template>
        </n-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.recent-toggle { width: 100%; padding: 8px 10px; border-radius: 10px; background: var(--card-color); border: 1px solid var(--border-color); display: flex; align-items: center; gap: 8px; font: inherit; font-size: 12.5px; text-align: left; color: var(--text-color); cursor: pointer; }
.recent-toggle:disabled { cursor: default; color: var(--text-muted); }
.summary, .meta { color: var(--text-muted); overflow-wrap: anywhere; }
.recent-toggle strong, .chevron { flex: none; }
.chevron { margin-left: auto; transition: transform 200ms ease; }
.rotated { transform: rotate(180deg); }
.warning { color: var(--warning-color); }
.recent > .warning { font-size: 12px; margin-top: 6px; }
.entry { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 2px 8px; padding: 8px 0; border-top: 1px dashed var(--divider-color); }
.meta, .note { font-size: 12px; }
.note { overflow-wrap: anywhere; }
.amount { font-size: 14px; font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap; }
.credit { color: var(--success-color); }
.debit { color: var(--error-color); }
.collapse { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 220ms cubic-bezier(0.2,0,0,1), opacity 180ms ease-out; }
.collapse.open { grid-template-rows: 1fr; opacity: 1; }
.clip { min-height: 0; overflow: hidden; }
.recent.compact { display: contents; }
.compact > .collapse { grid-column: 1 / -1; margin-bottom: -8px; }
.compact > .collapse.open { margin-bottom: 0; }
.compact .recent-toggle { min-width: 0; border-style: dashed; }
.compact .recent-toggle:hover:not(:disabled) { border-color: var(--tone-border); }
.compact .summary { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.compact .chevron { transition: transform 150ms ease-out; }
@media (prefers-reduced-motion: reduce) { .recent * { transition: none !important; animation: none !important; } }
</style>
