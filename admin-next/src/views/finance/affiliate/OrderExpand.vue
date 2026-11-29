<script setup lang="ts">
import { computed } from 'vue'
import { NAlert } from 'naive-ui'
import type { AffiliateOrderRow } from '@/api/affiliate'
import { COMMISSION_STATUS, findEnum } from '@/api/order'
import { formatTime } from '@/utils/format'
import { anomalyLabels } from './labels'
import { fmtCents, signedCents } from './money'

const props = defineProps<{ row: AffiliateOrderRow }>()
const anomaly = computed(() => props.row.commission_anomaly ? anomalyLabels[props.row.commission_anomaly] : null)
const breakdown = computed(() => [
  ['外部支付', props.row.total_amount], ['余额抵扣', props.row.balance_amount],
  ['手续费', props.row.handling_amount], ['实付合计', props.row.paid_amount],
  ['订单佣金', props.row.order_commission_balance], ['实际佣金', props.row.actual_commission_balance],
  ['已入账合计', props.row.logged_commission_total],
] as const)
const logs = computed(() => [...props.row.commission_logs].sort((a, b) => a.created_at - b.created_at))
const reassigned = computed(() => props.row.invite_user_id !== props.row.buyer_current_invite_user_id)
const ownership = computed(() => [
  ['下单时邀请人', props.row.invite_user_email ?? (props.row.invite_user_id ? '#' + props.row.invite_user_id : '无上级')],
  ['购买人当前上级', props.row.buyer_current_invite_user_email ?? (props.row.buyer_current_invite_user_id ? '#' + props.row.buyer_current_invite_user_id : '无上级')],
  ['下单时间', formatTime(props.row.created_at, false)],
  ['支付时间', formatTime(props.row.paid_at, false)],
  ['佣金确认时间', formatTime(props.row.commission_confirmed_at, false)],
  ['佣金原始状态', props.row.commission_status === null ? '—' : props.row.commission_status + ' · ' + (findEnum(COMMISSION_STATUS, props.row.commission_status)?.label ?? '—')],
])
</script>

<template>
  <div class="af-expand order-expand">
    <n-alert v-if="anomaly" class="anomaly" type="error" :show-icon="true" :bordered="false" :title="anomaly.title">{{ anomaly.text }}</n-alert>
    <section>
      <h4>金额拆解</h4>
      <dl>
        <div v-for="([label, value], i) in breakdown" :key="label" :class="['af-kv', { sum: i === 3, divide: i === 4 }]">
          <dt>{{ label }}</dt><dd class="af-num">{{ fmtCents(value) }}</dd>
        </div>
      </dl>
    </section>
    <section>
      <h4>返佣发放记录</h4>
      <div v-if="!logs.length" class="af-empty-line">{{ ['pending_confirm', 'paying'].includes(row.commission_state) ? '尚未发放，确认后将按分销比例入账' : '无返佣发放记录' }}</div>
      <div v-for="(log, i) in logs" :key="log.id" class="log">
        <span class="level">L{{ i + 1 }}</span>
        <div class="log-who">
          <div class="af-truncate" :title="log.invite_user_email ?? undefined">{{ log.invite_user_email ?? '—' }} <span class="af-meta af-mono">#{{ log.invite_user_id }}</span></div>
          <div class="af-meta af-num">{{ formatTime(log.created_at, false) }}</div>
        </div>
        <strong class="af-success af-num">{{ signedCents(log.get_amount) }}</strong>
      </div>
    </section>
    <section>
      <h4>归属与时间</h4>
      <dl>
        <div v-for="([label, value], i) in ownership" :key="label" class="af-kv">
          <dt>{{ label }}</dt>
          <dd :class="[{ 'af-warning': i === 1 && reassigned, 'af-meta': i === 5 }, i >= 2 ? 'af-num' : '']">
            {{ value }}
            <div v-if="i === 1 && reassigned" class="af-meta">改绑后本订单佣金仍归下单时邀请人</div>
          </dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.order-expand { grid-template-columns: repeat(3, minmax(0,1fr)); gap: 16px; }
.anomaly { grid-column: 1 / -1; margin-bottom: 12px; }
.sum { border-top: 1px dashed var(--divider-color); padding-top: 4px; margin-top: 4px; font-weight: 600; }
.divide { margin-top: 8px; }
.log { display: grid; grid-template-columns: auto minmax(0,1fr) auto; align-items: start; gap: 8px; padding: 6px 0; }
.level { display: grid; place-items: center; border-radius: 50%; width: 20px; height: 20px; background: color-mix(in srgb, var(--primary-color) 12%, transparent); color: var(--primary-color); font-size: 11px; }
@media (max-width: 1099px) { .order-expand { grid-template-columns: minmax(0,1fr); } }
</style>
