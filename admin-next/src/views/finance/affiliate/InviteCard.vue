<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { NButton, NIcon } from 'naive-ui'
import { ChevronDownOutline } from '@vicons/ionicons5'
import type { InviteRow } from '@/api/affiliate'
import { formatTime } from '@/utils/format'
import { StatusTag } from './columns'
import { attributionLabels } from './labels'
import { fmtCents } from './money'

const props = defineProps<{ row: InviteRow }>()
defineEmits<{ orders: []; invited: []; ledger: [] }>()
const open = ref(false)
const id = useId()
const metrics = computed(() => [
  { label: '消费', amount: props.row.consumed_amount, hint: props.row.paid_order_count + '/' + props.row.order_count + ' 单' },
  { label: '待确认', amount: props.row.pending_commission },
  { label: '已确认', amount: props.row.earned_commission, success: props.row.earned_commission > 0 },
])
</script>

<template>
  <article class="af-card">
    <header class="af-card-head">
      <strong class="af-card-title af-truncate" :title="row.email ?? undefined">{{ row.email ?? '—' }}</strong>
      <status-tag :value="attributionLabels[row.attribution_source]" />
    </header>
    <div class="af-meta"><span class="af-mono">#{{ row.user_id }}</span> · 注册 <span class="af-num">{{ formatTime(row.registered_at, false) }}</span></div>
    <div class="af-meta af-truncate" :title="row.invite_user_email ?? undefined">邀请人 {{ row.invite_user_email ?? (row.invite_user_id ? '' : '无上级') }} <span v-if="row.invite_user_id" class="af-mono">#{{ row.invite_user_id }}</span></div>
    <div class="af-metrics">
      <div v-for="metric in metrics" :key="metric.label">
        <span>{{ metric.label }}</span><strong :class="['af-num', { 'af-success': metric.success }]">{{ fmtCents(metric.amount) }}</strong><span v-if="metric.hint">{{ metric.hint }}</span>
      </div>
    </div>
    <footer class="af-card-foot">
      <n-button text size="small" type="primary" @click="$emit('orders')">TA 的订单 →</n-button>
      <n-button text size="small" icon-placement="right" :aria-expanded="open" :aria-controls="id" @click="open = !open">
        详情<template #icon><n-icon :class="['af-chevron', { rotated: open }]" aria-hidden="true"><chevron-down-outline /></n-icon></template>
      </n-button>
    </footer>
    <div :id="id" :class="['af-collapse', { open }]" :inert="!open">
      <div class="af-clip">
        <div v-if="row.register_invite_code" class="af-meta">邀请码 <code class="af-code">{{ row.register_invite_code }}</code></div>
        <div v-if="row.attribution_source === 'reassigned'" class="af-meta">原注册邀请人：{{ row.register_invite_user_email ?? (row.register_invite_user_id ? '#' + row.register_invite_user_id : '—') }}</div>
        <div class="af-meta">最近下单 {{ formatTime(row.last_order_at, false) }} · 最近支付 {{ formatTime(row.last_paid_at, false) }}</div>
        <div class="af-inline af-wrap af-card-actions">
          <n-button size="tiny" secondary @click="$emit('invited')">TA 邀请的用户</n-button>
          <n-button size="tiny" secondary @click="$emit('ledger')">扣除与提现记录</n-button>
        </div>
      </div>
    </div>
  </article>
</template>
