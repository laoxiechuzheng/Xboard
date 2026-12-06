<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { NButton, NCheckbox, NIcon, NTag, NTooltip } from 'naive-ui'
import { AlertCircleOutline, ChevronDownOutline } from '@vicons/ionicons5'
import { canReply, type ReplyPreview, type ReplyTarget } from './commissionForm'

const props = defineProps<{
  target: ReplyTarget; modelValue: boolean; preview: ReplyPreview | null; previewDisabledReason: string; error?: string
}>()
defineEmits<{ 'update:modelValue': [boolean] }>()
const id = useId()
const expanded = ref(false)
const ticket = computed(() => canReply(props.target) ? props.target : null)
const showPreview = computed(() => expanded.value && !!props.preview && props.modelValue && !!ticket.value)
const unavailable = computed(() => {
  if (props.target.kind === 'closed') return '所选工单 #' + props.target.ticket_id + ' 已关闭，不会向其发送回复'
  if (props.target.kind === 'self') return '你正在编辑自己的账号，自动回单已跳过（避免自己回复自己）'
  return '该用户当前无未关闭工单，扣款后将仅记录账本'
})
watch(() => [ticket.value?.ticket_id, props.modelValue], () => { expanded.value = false })
</script>

<template>
  <div :class="['reply', target.kind, { off: ticket && !modelValue, 'has-error': error }]" data-payout-reply>
    <n-checkbox :checked="!!ticket && modelValue" :disabled="!ticket" :aria-disabled="!ticket" :aria-describedby="id + '-hint'" aria-label="扣款后自动回复工单"
      @update:checked="$emit('update:modelValue', $event)">
      <span v-if="ticket" class="reply-title">
        <strong>扣款后自动回复工单</strong><strong class="mono">#{{ ticket.ticket_id }}</strong>
        <span v-if="ticket.subject" class="subject" :title="ticket.subject">{{ ticket.subject }}</span>
        <n-tag v-if="target.kind === 'regular' && !target.shouldDefaultCheck" size="tiny" round type="warning">
          <template #icon><n-icon size="12" aria-hidden="true"><alert-circle-outline /></n-icon></template>非提现工单，请确认
        </n-tag>
        <n-tag v-else size="tiny" round :bordered="false" :type="target.kind === 'withdraw' ? 'success' : 'info'">自动回复</n-tag>
      </span>
      <span v-else :id="id + '-hint'" class="muted">{{ unavailable }}</span>
    </n-checkbox>
    <div v-if="ticket" :id="id + '-hint'" class="reply-line">
      <n-tooltip v-if="modelValue" :disabled="!!preview || !previewDisabledReason">
        <template #trigger>
          <span>
            <n-button text size="tiny" type="primary" :disabled="!preview" :aria-expanded="showPreview" :aria-controls="id + '-preview'" icon-placement="right" @click="expanded = !expanded">
              预览回复内容
              <template #icon><n-icon :class="['payout-chevron', { rotated: showPreview }]"><chevron-down-outline /></n-icon></template>
            </n-button>
          </span>
        </template>
        {{ previewDisabledReason }}
      </n-tooltip>
      <span v-if="target.kind === 'regular' && !target.shouldDefaultCheck" class="caution">该用户无未关闭的提现工单，将回复其最新普通工单；请确认主题与打款相关</span>
      <span v-if="modelValue" class="hint">以你的管理员身份发送，工单保持开启</span>
      <span v-else class="hint">扣款后不会回复工单，可稍后在工单中手动回复</span>
    </div>
    <div v-if="ticket" :id="id + '-preview'" :class="['payout-collapse', 'preview', { open: showPreview }]" :inert="!showPreview">
      <div class="payout-clip">
        <pre v-if="preview" class="reply-preview" tabindex="0" aria-label="自动回复正文预览">{{ preview.beforePlaceholders }}<span class="ph">流水编号：#（扣除后生成）</span>{{ '\n' }}<span class="ph">处理时间：（以扣除时间为准）</span>{{ preview.afterPlaceholders }}</pre>
        <div class="hint">实际发送内容以服务器生成为准，账号始终脱敏，不含内部备注</div>
      </div>
    </div>
    <div v-if="error" class="reply-error" role="alert">{{ error }}</div>
  </div>
</template>

<style scoped>
.reply {
  --tone: var(--success-color);
  display: grid; grid-template-columns: 20px minmax(0,1fr); gap: 2px 8px; min-width: 0;
  padding: 10px 12px; border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--tone) 40%, var(--border-color));
  background: color-mix(in srgb, var(--tone) 6%, transparent);
}
.reply.off, .reply.none, .reply.self, .reply.closed { --tone: var(--text-muted); }
.reply.regular { --tone: var(--warning-color); }
.reply.none, .reply.self, .reply.closed { border-style: dashed; background: transparent; }
.reply.has-error { border-color: var(--error-color); }
.reply :deep(.n-checkbox) { grid-column: 1 / -1; min-width: 0; }
.reply :deep(.n-checkbox__label) { min-width: 0; flex: 1; padding-inline-start: 10px; }
.reply :deep(.n-checkbox:not(.n-checkbox--disabled):hover) { background: color-mix(in srgb, var(--tone) 12%, transparent); }
.reply-title { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; min-width: 0; color: var(--text-strong); }
.subject { flex: 1 1 60px; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; color: var(--text-color); }
.subject, .muted { font-size: 12.5px; }
.mono { font-family: var(--font-mono); font-weight: 600; }
.reply.off .reply-title, .reply.off .subject, .muted, .hint { color: var(--text-muted); }
.reply-line, .preview, .reply-error { grid-column: 2; min-width: 0; }
.reply-line { display: flex; align-items: center; flex-wrap: wrap; gap: 2px 8px; }
.hint, .caution, .reply-error { font-size: 12px; }
.caution { color: var(--warning-color); }
.reply-error { color: var(--error-color); }
.reply-preview {
  margin: 6px 0 0; padding: 10px 12px; max-height: 240px; overflow: auto;
  border-radius: 8px; background: var(--card-color); border: 1px solid var(--border-color);
  font-family: inherit; font-size: 12.5px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere;
  color: var(--text-color); font-variant-numeric: tabular-nums;
}
.reply-preview .ph { color: var(--text-muted); font-style: italic; }
</style>
