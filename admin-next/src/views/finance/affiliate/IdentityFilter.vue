<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { NInput, NTag } from 'naive-ui'
import { findUserByEmail } from '@/api/user'
import { parseIdentityInput } from './query'

const props = defineProps<{ label: string; placeholder: string; modelValue: number | null; labelCache: Map<number, string> }>()
const emit = defineEmits<{ 'update:modelValue': [number | null]; resolved: [number, string] }>()
const raw = ref('')
const error = ref('')
const status = ref<'error' | 'warning'>()
const loading = ref(false)
let revision = 0
let lastInput = ''
let pending: Promise<void> | undefined

function edit(value: string) {
  revision++
  loading.value = false
  raw.value = value
  error.value = ''
  status.value = undefined
  lastInput = ''
  pending = undefined
}

watch(() => props.modelValue, () => edit(''), { flush: 'sync' })
onBeforeUnmount(() => { revision++ })

function submit(retry = false) {
  if (loading.value) return pending
  const value = raw.value.trim()
  if (!value || (!retry && value === lastInput)) return
  lastInput = value
  const identity = parseIdentityInput(value)
  if (identity.kind === 'invalid') {
    status.value = 'error'
    error.value = '请输入数字 ID 或完整邮箱'
    return
  }
  if (identity.kind === 'id') {
    emit('update:modelValue', identity.id)
    return
  }
  pending = resolveEmail(identity.email)
  return pending
}

async function resolveEmail(email: string) {
  const request = ++revision
  loading.value = true
  try {
    const user = await findUserByEmail(email, { silent: true })
    if (request !== revision) return
    if (user) {
      props.labelCache.set(user.id, user.email)
      emit('resolved', user.id, user.email)
      emit('update:modelValue', user.id)
    } else {
      status.value = 'warning'
      error.value = '未找到邮箱为 ' + email + ' 的用户'
    }
  } catch {
    if (revision === request) {
      status.value = 'warning'
      error.value = '邮箱解析失败，请重试'
    }
  } finally {
    if (revision === request) {
      loading.value = false
      pending = undefined
    }
  }
}
defineExpose({ submit, loading, error })
</script>

<template>
  <div class="identity" :class="{ chip: modelValue !== null }">
    <n-tag v-if="modelValue !== null" size="medium" round closable :bordered="false" type="primary" :title="labelCache.get(modelValue)" @close="$emit('update:modelValue', null)">
      <span class="identity-name">{{ label }}：{{ labelCache.get(modelValue) ?? '' }}</span><span class="chip-id" :class="{ spaced: labelCache.has(modelValue) }">#{{ modelValue }}</span>
    </n-tag>
    <template v-else>
      <n-input :value="raw" :loading="loading" :status="status" :placeholder="placeholder" :input-props="{ 'aria-label': placeholder }" size="small" clearable @update:value="edit" @keyup.enter="submit(true)" @blur="submit()" />
      <div v-if="error" :class="['feedback', status]" role="status">{{ error }}</div>
    </template>
  </div>
</template>

<style scoped>
.identity { width: 220px; max-width: 100%; min-width: 0; }
.identity.chip { width: fit-content; }
.identity :deep(.n-tag) { max-width: 100%; }
.identity :deep(.n-tag__content) { display: flex; min-width: 0; }
.identity-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; min-width: 0; }
.chip-id { opacity: .7; font-family: var(--font-mono); flex: none; }
.spaced { margin-left: 6px; }
.feedback { margin-top: 4px; font-size: 12px; overflow-wrap: anywhere; }
.error { color: var(--error-color); }
.warning { color: var(--warning-color); }
@media (max-width: 767px) { .identity { width: 100%; } }
</style>
