<script setup lang="ts">
import { computed } from 'vue'
import { NButton, NIcon } from 'naive-ui'
import { ArrowUndoOutline, ChevronForwardOutline } from '@vicons/ionicons5'
import { fmtCents, signedCents } from '@/views/finance/affiliate/money'

const props = defineProps<{ baselineCents: number; targetCents: number; direction: 'deduct' | 'add' }>()
defineEmits<{ restore: [] }>()
const deduction = computed(() => props.direction === 'deduct')
const labels = computed(() => ['当前佣金', deduction.value ? '本次扣除' : '本次增加', deduction.value ? '扣后佣金' : '增后佣金'])
const amounts = computed(() => [props.baselineCents, props.targetCents - props.baselineCents, props.targetCents])
const description = computed(() => labels.value.map((label, i) => label + ' ' + (Math.abs(amounts.value[i]) / 100).toFixed(2) + ' 元').join('，'))
</script>

<template>
  <div>
    <div class="compare" role="group" :aria-label="description">
      <template v-for="(label, i) in labels" :key="label">
        <n-icon v-if="i" class="arrow" size="14" aria-hidden="true"><chevron-forward-outline /></n-icon>
        <div :class="['cell', { change: i === 1, result: i === 2 }]">
          <span>{{ label }}</span>
          <strong>{{ i === 1 ? signedCents(amounts[i]) : fmtCents(amounts[i]) }}</strong>
        </div>
      </template>
    </div>
    <div class="restore">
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
@media (max-width: 480px) {
  .compare { grid-template-columns: minmax(0,1fr); }
  .cell { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 8px 10px; }
  .arrow { display: none; }
}
</style>
