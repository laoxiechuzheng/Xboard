<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import { NButton, NIcon, NTag, NTooltip } from 'naive-ui'
import { OpenOutline } from '@vicons/ionicons5'
import type { WithdrawCandidate } from '@/api/affiliate'
import { candidateLabels, legacyHint } from '@/views/finance/affiliate/labels'
import { fmtCents } from '@/views/finance/affiliate/money'
import { formatTime } from '@/utils/format'

const props = withDefaults(defineProps<{
  tickets: WithdrawCandidate[]; modelValue: number | null; focusedId: number | null; minimum: number; userId: number; allowDeselect?: boolean
}>(), { allowDeselect: true })
const emit = defineEmits<{ 'update:modelValue': [number | null] }>()
const open = ref(false)
const group = ref<HTMLElement>()
const titleId = useId()
const visible = computed(() => open.value ? props.tickets : props.tickets.slice(0, 4))
const tabStop = computed(() => visible.value.some((t) => t.ticket_id === props.modelValue) ? props.modelValue : visible.value[0]?.ticket_id)
const select = (id: number) => emit('update:modelValue', id === props.modelValue && props.allowDeselect ? null : id)
function move(e: KeyboardEvent, i: number) {
  if (!['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.key)) return
  e.preventDefault()
  const step = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1
  const index = (i + step + visible.value.length) % visible.value.length
  emit('update:modelValue', visible.value[index].ticket_id)
  void nextTick(() => group.value?.querySelectorAll<HTMLElement>('[role="radio"]')[index]?.focus())
}
</script>

<template>
  <div class="picker">
    <div class="heading"><strong :id="titleId">关联提现工单</strong><span>{{ allowDeselect ? '可选，支持分批打款' : '支持分批打款' }}</span></div>
    <div v-if="tickets.length" ref="group" class="tickets" role="radiogroup" :aria-labelledby="titleId">
      <div
        v-for="(ticket, i) in visible" :key="ticket.ticket_id" role="radio"
        :aria-checked="ticket.ticket_id === modelValue" :tabindex="ticket.ticket_id === tabStop ? 0 : -1"
        :class="['ticket', { selected: ticket.ticket_id === modelValue, inactive: ['settled', 'closed_unsettled'].includes(ticket.candidate_state) }]"
        @click="select(ticket.ticket_id)" @keydown="move($event, i)"
        @keydown.enter.self.prevent="select(ticket.ticket_id)" @keydown.space.self.prevent="select(ticket.ticket_id)"
      >
        <span class="dot" aria-hidden="true"></span>
        <div class="main">
          <div class="flags">
            <strong class="mono">#{{ ticket.ticket_id }}</strong>
            <n-tag size="small" round :bordered="false" :type="candidateLabels[ticket.candidate_state].type">
              <template #icon><n-icon size="13" aria-hidden="true"><component :is="candidateLabels[ticket.candidate_state].icon" /></n-icon></template>
              {{ candidateLabels[ticket.candidate_state].label }}
            </n-tag>
            <n-tooltip v-if="ticket.source === 'legacy_ticket_heuristic'">
              <template #trigger><n-tag size="tiny">历史工单</n-tag></template>{{ legacyHint }}
            </n-tooltip>
            <n-tag v-if="ticket.ticket_id === focusedId" size="tiny" type="primary">当前工单</n-tag>
          </div>
          <div class="meta">{{ ticket.withdraw_method ?? '未记录方式' }} · {{ ticket.withdraw_account_masked ?? '—' }} · {{ formatTime(ticket.created_at, false) }}</div>
        </div>
        <div class="amount">
          <a :href="'#/user/ticket?status=all&user_id=' + userId + '&id=' + ticket.ticket_id" target="_blank" rel="noopener" aria-label="新窗口打开工单" @click.stop @keydown.stop>
            <n-icon size="13"><open-outline /></n-icon>
          </a>
          <span>{{ ticket.requested_amount === null ? '未记录金额' : '申请 ' + fmtCents(ticket.requested_amount) }}</span>
          <div v-if="ticket.settled_payout_count" class="settled">已打 {{ fmtCents(ticket.settled_payout_amount) }}（{{ ticket.settled_payout_count }} 笔）</div>
        </div>
      </div>
    </div>
    <div v-else class="empty">该用户暂无提现申请工单，可直接登记线下打款</div>
    <n-button v-if="tickets.length > 4" text size="tiny" :aria-expanded="open" @click="open = !open">{{ open ? '收起' : '展开全部（' + tickets.length + '）' }}</n-button>
    <div class="meta">站点最低提现额 {{ fmtCents(minimum) }}</div>
  </div>
</template>

<style scoped>
.picker, .tickets { display: grid; gap: 6px; }
.heading { display: flex; justify-content: space-between; gap: 8px; color: var(--text-muted); font-size: 12px; }
.ticket { display: grid; grid-template-columns: 18px minmax(0,1fr) auto; gap: 4px 10px; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--border-color); background: var(--card-color); cursor: pointer; transition: border-color 150ms, box-shadow 150ms; }
.ticket:hover { border-color: var(--tone-border); }
.ticket.selected { border-color: var(--tone); box-shadow: var(--tone-ring); }
.ticket.inactive:not(:hover, .selected) { opacity: .72; }
.dot { width: 14px; height: 14px; border-radius: 50%; border: 1px solid var(--border-color); margin-top: 4px; display: grid; place-items: center; }
.selected .dot { border-color: var(--tone); }
.selected .dot::after { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--tone); }
.flags { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 6px; }
.mono { font-family: var(--font-mono); font-size: 13px; font-weight: 600; }
.meta { font-size: 12px; color: var(--text-muted); overflow-wrap: anywhere; }
.amount { text-align: right; font-variant-numeric: tabular-nums; }
.amount a { display: inline-flex; margin-right: 6px; color: var(--text-muted); vertical-align: middle; }
.settled { font-size: 12px; color: var(--info-color); }
.empty { padding: 8px 10px; border-radius: 8px; background: var(--hover-color); color: var(--text-muted); font-size: 12px; }
@media (max-width: 767px) {
  .ticket { grid-template-columns: 18px minmax(0,1fr); }
  .amount { grid-column: 2; text-align: left; }
}
@media (prefers-reduced-motion: reduce) { .picker * { transition: none !important; animation: none !important; } }
</style>
