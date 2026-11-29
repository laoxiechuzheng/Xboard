<script setup lang="ts">
import { computed } from 'vue'
import { NButton, NIcon } from 'naive-ui'
import { CloudOfflineOutline, PeopleOutline, ReceiptOutline, WalletOutline } from '@vicons/ionicons5'
import type { AffiliateTab } from './query'

const props = defineProps<{ tab: AffiliateTab; kind: 'error' | 'empty' | 'unmatched'; filtered?: boolean; message?: string }>()
defineEmits<{ action: [] }>()
const icons = { invites: PeopleOutline, orders: ReceiptOutline, ledger: WalletOutline }
const empty = { invites: '暂无受邀用户', orders: '暂无受邀订单', ledger: '暂无佣金流水记录' }
const title = computed(() => {
  if (props.kind === 'error') return '加载失败'
  if (props.kind === 'unmatched') return '未找到邮箱为 ' + props.message + ' 的用户'
  return props.filtered ? '没有符合筛选条件的记录' : empty[props.tab]
})
</script>

<template>
  <div class="state" role="status">
    <n-icon size="26" aria-hidden="true"><component :is="kind === 'error' ? CloudOfflineOutline : icons[tab]" /></n-icon>
    <strong>{{ title }}</strong>
    <div v-if="kind === 'error'" class="description">{{ message || '网络异常，请稍后重试' }}</div>
    <n-button v-if="kind !== 'empty' || filtered" size="small" @click="$emit('action')">{{ kind === 'error' ? '重试' : kind === 'unmatched' ? '清除' : '清除筛选' }}</n-button>
  </div>
</template>

<style scoped>
.state { padding: 40px 16px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; color: var(--text-muted); overflow-wrap: anywhere; }
.state strong { color: var(--text-strong); font-size: 14px; font-weight: 600; }
.description { max-width: 360px; font-size: 12px; }
</style>
