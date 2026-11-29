<script setup lang="ts">
import { NIcon, NTag } from 'naive-ui'
import { EyeOutline, LockClosedOutline, ShieldCheckmarkOutline } from '@vicons/ionicons5'
import type { LedgerRow } from '@/api/affiliate'
import CopyText from '@/components/CopyText.vue'
import { balanceHint, sourceLabels } from './labels'

defineProps<{ row: LedgerRow }>()
</script>

<template>
  <div class="af-expand ledger-expand">
    <section class="note user">
      <header>
        <n-icon size="14" aria-hidden="true"><eye-outline /></n-icon><strong>用户可见说明</strong>
        <n-tag size="tiny" type="info">用户前台可见</n-tag>
      </header>
      <div :class="{ 'af-meta': !row.user_note }">{{ row.user_note || '（未填写）' }}</div>
    </section>
    <section class="note admin">
      <header>
        <n-icon size="14" aria-hidden="true"><shield-checkmark-outline /></n-icon><strong>管理员内部备注</strong>
        <n-tag size="tiny">仅后台可见</n-tag>
      </header>
      <div :class="{ 'af-meta': !row.admin_note }">{{ row.admin_note || '（未填写）' }}</div>
    </section>
    <dl class="ledger-meta">
      <div class="af-kv"><dt>提现方式</dt><dd>{{ row.withdraw_method ?? '—' }}</dd></div>
      <div class="af-kv">
        <dt>收款账号</dt>
        <dd v-if="row.withdraw_account">
          <span class="af-inline"><n-icon size="12" aria-hidden="true"><lock-closed-outline /></n-icon><copy-text :text="row.withdraw_account" mono /></span>
          <div class="af-meta">用户前台仅显示 {{ row.withdraw_account_masked ?? '—' }}</div>
        </dd>
        <dd v-else>—</dd>
      </div>
      <div class="af-kv"><dt>来源</dt><dd :class="{ 'af-mono': !sourceLabels[row.source] }">{{ sourceLabels[row.source] ?? row.source }}</dd></div>
      <div class="af-kv"><dt>记录 ID</dt><dd class="af-mono">#{{ row.id }}</dd></div>
      <div class="af-kv"><dt>幂等键</dt><dd><copy-text v-if="row.idempotency_key" :text="row.idempotency_key" mono class="wrapping" /><template v-else>—</template></dd></div>
      <div class="af-kv"><dt>余额轨道</dt><dd>{{ row.balance_account === 'balance' ? balanceHint : '佣金余额' }}</dd></div>
    </dl>
  </div>
</template>

<style scoped>
.ledger-expand { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 12px; }
.note { border-radius: 10px; padding: 10px 12px; background: color-mix(in srgb, var(--tone) 6%, transparent); border: 1px solid color-mix(in srgb, var(--tone) 40%, var(--border-color)); }
.note.user { --tone: var(--info-color); }
.note.admin { --tone: var(--text-muted); border-style: dashed; }
.note header { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 12px; margin-bottom: 6px; }
.note header strong { font-weight: 600; flex: 1; }
.note header .n-icon { color: var(--tone); }
.note > div { white-space: pre-wrap; overflow-wrap: anywhere; }
.ledger-meta { grid-column: 1 / -1; }
.ledger-meta :deep(.n-ellipsis) { white-space: normal; overflow-wrap: anywhere; }
@media (max-width: 899px) { .ledger-expand { grid-template-columns: minmax(0,1fr); } }
</style>
