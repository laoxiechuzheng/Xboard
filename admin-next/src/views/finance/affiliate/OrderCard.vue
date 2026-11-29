<script setup lang="ts">
import { ref, useId } from 'vue'
import { NButton, NIcon } from 'naive-ui'
import { ChevronDownOutline, WarningOutline } from '@vicons/ionicons5'
import type { AffiliateOrderRow } from '@/api/affiliate'
import { formatTime } from '@/utils/format'
import { orderStatusLabel, ReassignedIcon, shortTrade, StatusTag } from './columns'
import { anomalyLabels, commissionLabels } from './labels'
import { fmtCents } from './money'
import OrderExpand from './OrderExpand.vue'

defineProps<{ row: AffiliateOrderRow }>()
defineEmits<{ order: [] }>()
const open = ref(false)
const opened = ref(false)
const id = useId()
function toggle() {
  open.value = !open.value
  if (open.value) opened.value = true
}
</script>

<template>
  <article class="af-card">
    <header class="af-card-head">
      <n-button class="af-order-link" text size="small" type="primary" :title="row.trade_no" @click="$emit('order')">{{ shortTrade(row.trade_no) }}</n-button>
      <status-tag :value="commissionLabels[row.commission_state]" />
    </header>
    <div v-if="row.commission_anomaly && anomalyLabels[row.commission_anomaly]" class="anomaly">
      <n-icon aria-hidden="true"><warning-outline /></n-icon> {{ anomalyLabels[row.commission_anomaly].title }}
    </div>
    <div class="af-truncate" :title="row.user_email ?? undefined">{{ row.user_email ?? '#' + row.user_id }}</div>
    <div class="af-inline af-meta">
      <span class="af-truncate" :title="row.invite_user_email ?? undefined">邀请人 {{ row.invite_user_email ?? (row.invite_user_id ? '#' + row.invite_user_id : '无上级') }}</span>
      <reassigned-icon v-if="row.invite_user_id !== row.buyer_current_invite_user_id" :email="row.buyer_current_invite_user_email ?? undefined" />
    </div>
    <div class="af-metrics">
      <div><span>实付</span><strong class="af-num">{{ fmtCents(row.paid_amount) }}</strong></div>
      <div><span>订单佣金</span><strong class="af-num">{{ fmtCents(row.order_commission_balance) }}</strong></div>
      <div><span>已入账</span><strong class="af-num" :class="{ 'af-success': row.logged_commission_total > 0 }">{{ fmtCents(row.logged_commission_total) }}</strong></div>
    </div>
    <footer class="af-card-foot">
      <span class="af-meta af-num">下单 {{ formatTime(row.created_at, false) }} · {{ orderStatusLabel(row.order_status) }}</span>
      <n-button text size="small" icon-placement="right" :aria-expanded="open" :aria-controls="id" @click="toggle">
        详情<template #icon><n-icon :class="['af-chevron', { rotated: open }]" aria-hidden="true"><chevron-down-outline /></n-icon></template>
      </n-button>
    </footer>
    <div :id="id" :class="['af-collapse', { open }]" :inert="!open">
      <div class="af-clip"><order-expand v-if="opened" :row="row" /></div>
    </div>
  </article>
</template>

<style scoped>
.anomaly { padding: 4px 8px; border-radius: 8px; color: var(--error-color); background: color-mix(in srgb, var(--error-color) 6%, transparent); font-size: 12px; }
</style>
