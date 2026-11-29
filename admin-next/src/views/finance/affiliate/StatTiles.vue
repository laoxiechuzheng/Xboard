<script lang="ts">
import type { Component } from 'vue'

export interface Tile {
  key: string
  label: string
  value: string | null
  hint?: string
  icon: Component
  tone: 'primary' | 'info' | 'success' | 'warning' | 'neutral'
  clickable?: boolean
  active?: boolean
}
</script>

<script setup lang="ts">
import { NIcon } from 'naive-ui'
defineProps<{ tiles: Tile[]; loading: boolean; variant: 4 | 5 }>()
const emit = defineEmits<{ select: [string] }>()
</script>

<template>
  <div :class="['stats', 'stats-' + variant]">
    <component
      :is="tile.clickable ? 'button' : 'div'" v-for="tile in tiles" :key="tile.key"
      :type="tile.clickable ? 'button' : undefined" :aria-pressed="tile.clickable ? !!tile.active : undefined"
      :class="['stat', 'tone-' + tile.tone, { active: tile.active, clickable: tile.clickable }]"
      @click="tile.clickable && emit('select', tile.key)"
    >
      <span class="stat-icon"><n-icon size="16" aria-hidden="true"><component :is="tile.icon" /></n-icon></span>
      <span class="stat-body">
        <span class="stat-label">{{ tile.label }}</span>
        <span :class="['stat-value', { dash: loading || tile.value === null, loading }]">{{ loading ? '—' : (tile.value ?? '—') }}</span>
        <span v-if="tile.hint && !loading" :title="tile.hint" class="stat-hint">{{ tile.hint }}</span>
      </span>
    </component>
  </div>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 12px; }
.stats-5 { grid-template-columns: repeat(5, minmax(0,1fr)); }
.stat { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 10px 14px; border: 1px solid transparent; border-radius: 12px; background: var(--card-color); color: inherit; font: inherit; text-align: left; transition: border-color 200ms, box-shadow 200ms; }
.clickable { cursor: pointer; }
.clickable:hover { border-color: color-mix(in srgb, var(--tone) 35%, var(--border-color)); }
.clickable:focus-visible { outline: 2px solid color-mix(in srgb, var(--tone) 60%, var(--border-color)); outline-offset: 2px; }
.active { border-color: color-mix(in srgb, var(--tone) 60%, var(--border-color)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 14%, transparent); }
.tone-primary { --tone: var(--primary-color); }
.tone-info { --tone: var(--info-color); }
.tone-success { --tone: var(--success-color); }
.tone-warning { --tone: var(--warning-color); }
.tone-neutral { --tone: var(--text-muted); }
.stat-icon { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 9px; color: var(--tone); background: color-mix(in srgb, var(--tone) 12%, transparent); }
.stat-body { display: grid; grid-template-columns: auto minmax(0,1fr); grid-template-areas: 'label label' 'value hint'; align-items: baseline; column-gap: 8px; min-width: 0; }
.stat-label { grid-area: label; font-size: 12px; color: var(--text-muted); }
.stat-value { grid-area: value; font-size: 19px; font-weight: 650; line-height: 1.25; color: var(--text-strong); font-variant-numeric: tabular-nums; }
.stat-hint { grid-area: hint; min-width: 0; color: var(--text-muted); font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dash { color: var(--text-muted); }
.loading { animation: stat-blink 1.2s ease-in-out infinite; }
@keyframes stat-blink { 50% { opacity: .4; } }
@media (max-width: 1199px) {
  .stats-4 { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .stats-5 { grid-template-columns: repeat(3, minmax(0,1fr)); }
}
@media (max-width: 767px) {
  .stats { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 8px; }
  .stats-5 > :last-child { grid-column: 1 / -1; }
  .stat { padding: 8px 10px; }
  .stat-icon { width: 28px; height: 28px; border-radius: 8px; }
  .stat-icon :deep(.n-icon) { font-size: 14px !important; }
  .stat-body { grid-template-columns: minmax(0,1fr); grid-template-areas: 'label' 'value' 'hint'; }
  .stat-value { font-size: 16px; }
  .stat-hint { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
}
@media (prefers-reduced-motion: reduce) { .stats * { transition: none !important; animation: none !important; } }
</style>
