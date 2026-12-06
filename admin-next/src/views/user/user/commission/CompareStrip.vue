<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { NButton, NIcon } from 'naive-ui'
import { ArrowUndoOutline, ChevronForwardOutline } from '@vicons/ionicons5'
import { fmtCents, signedCents } from '@/views/finance/affiliate/money'
import { usePayoutTick } from './usePayoutTick'

const props = withDefaults(defineProps<{
  baselineCents: number; targetCents: number; direction: 'deduct' | 'add'
  size?: 'md' | 'lg'; showRestore?: boolean; labels?: [string, string, string]; invalid?: boolean; placeholder?: boolean
}>(), { size: 'md', showRestore: true })
defineEmits<{ restore: [] }>()
const deduction = computed(() => props.direction === 'deduct')
const labels = computed(() => props.labels ?? ['当前佣金', deduction.value ? '本次扣除' : '本次增加', deduction.value ? '扣后佣金' : '增后佣金'])
const amounts = computed(() => [props.baselineCents, props.targetCents - props.baselineCents, props.targetCents])
const formatted = computed(() => [fmtCents(amounts.value[0]), props.placeholder ? '—' : signedCents(amounts.value[1]), props.placeholder ? '—' : fmtCents(amounts.value[2])])
const description = computed(() => labels.value.map((label, i) => label + ' ' + formatted.value[i]).join('，'))
const { key, active } = usePayoutTick(() => props.size === 'lg' ? formatted.value.slice(1).join() : '')
const announce = ref('')
let announceTimer: ReturnType<typeof setTimeout> | undefined
watch(() => props.size === 'lg' && !props.placeholder ? props.targetCents : null, (target) => {
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => { announce.value = target === null ? '' : '扣后余额 ' + (target / 100).toFixed(2) + ' 元' }, 600)
})
onBeforeUnmount(() => clearTimeout(announceTimer))
</script>

<template>
  <div>
    <div :class="['compare', size, { invalid, placeholder }]" role="group" :aria-label="description">
      <template v-for="(label, i) in labels" :key="label">
        <n-icon v-if="i" class="arrow" size="14" aria-hidden="true"><chevron-forward-outline /></n-icon>
        <div :class="['cell', { change: i === 1, result: i === 2 }]">
          <span>{{ label }}</span>
          <strong :key="i && key" :class="{ zero: i === 2 && targetCents === 0, 'payout-tick': i && active }">{{ formatted[i] }}</strong>
        </div>
      </template>
    </div>
    <span v-if="size === 'lg'" class="sr-only" aria-live="polite">{{ announce }}</span>
    <div v-if="showRestore" class="restore">
      <n-button text size="tiny" @click="$emit('restore')">
        <template #icon><n-icon><arrow-undo-outline /></n-icon></template>
        恢复原值
      </n-button>
    </div>
  </div>
</template>

<style scoped>
.compare { display: grid; grid-template-columns: minmax(0,1fr) 16px minmax(0,1fr) 16px minmax(0,1fr); align-items: center; gap: 6px; }
.cell { background: var(--card-color); border-radius: 10px; padding: 10px 12px; min-width: 0; font-size: 12px; color: var(--text-muted); }
.cell strong { display: block; font-size: 18px; font-weight: 650; color: var(--text-strong); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.change strong { color: var(--tone); }
.result { border: 1px solid var(--tone-border); }
.result strong { font-weight: 700; }
.arrow { color: var(--text-muted); }
.restore { display: flex; justify-content: flex-end; margin-top: 6px; }
.compare.lg .cell { padding: 10px 14px; }
.compare.lg .cell span { font-size: 12px; }
.compare.lg .cell strong { font-size: 20px; font-weight: 650; line-height: 1.35; white-space: nowrap; }
.compare.lg .change { background: color-mix(in srgb, var(--tone) 8%, var(--card-color)); }
.compare.lg .result { border: 1.5px solid var(--tone-border); background: var(--card-color); }
.compare.lg .result strong { font-weight: 700; color: var(--text-strong); }
.compare.lg .result strong.zero { color: var(--text-muted); }
.compare.invalid .change strong, .compare.invalid .result strong { color: var(--error-color); }
.compare.invalid .result { border-color: color-mix(in srgb, var(--error-color) 50%, var(--border-color)); }
.compare.placeholder .change strong, .compare.placeholder .result strong { color: var(--text-muted); font-weight: 500; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@media (max-width: 480px) {
  .compare { grid-template-columns: minmax(0,1fr); }
  .cell { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 8px 10px; }
  .arrow { display: none; }
  .compare.lg .cell strong { font-size: 18px; }
}
</style>
