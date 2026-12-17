<script setup lang="ts">
// Message bodies and deletion previews are plain text. Preserve line breaks via CSS.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { NButton, NEmpty, NIcon, NInput, NSkeleton, NTooltip } from 'naive-ui'
import { CreateOutline, TrashOutline } from '@vicons/ionicons5'
import { updateTicketMessage, type TicketDetail, type TicketMessage } from '@/api/ticket'
import { appState } from '@/stores/app'
import { message } from '@/utils/discrete'
import { formatDate, formatTime } from '@/utils/format'
import { confirmDeleteMessage, confirmDiscardEdit } from './meta'
import { canSaveEdit, editShortcut, shouldFollowMessages } from './messageState'

const props = defineProps<{
  ticketId: number
  messages: TicketMessage[] | null
  loading: boolean
  busy: boolean
}>()
const emit = defineEmits<{
  updated: [detail: TicketDetail, action: 'edit' | 'delete']
  deleteFailed: []
}>()

const box = ref<HTMLElement | null>(null)
let forceNext = true
let settleTimer: ReturnType<typeof setTimeout> | undefined

const activeMsgId = ref<number | null>(null)
const deletingId = ref<number | null>(null)
const editingId = ref<number | null>(null)
const editText = ref('')
const saving = ref(false)
const editing = computed(() => editingId.value !== null)
const writing = computed(() => saving.value || deletingId.value !== null)
const modifier = /Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'
let originalText = ''

const actions = [
  { name: 'edit', label: '编辑', icon: CreateOutline, run: startEdit },
  { name: 'delete', label: '删除', icon: TrashOutline, run: remove },
] as const

function toggleActions(id: number) {
  if (!appState.isMobile || window.getSelection()?.toString()) return
  activeMsgId.value = activeMsgId.value === id ? null : id
}

function hasDirtyEdit() {
  return editing.value && editText.value.trim() !== originalText.trim()
}

function cancelEdit() {
  editingId.value = null
  originalText = editText.value = ''
}

async function focusEditor() {
  await nextTick()
  const el = box.value?.querySelector<HTMLTextAreaElement>('.edit-card textarea')
  if (!el) return
  el.focus()
  el.setSelectionRange(el.value.length, el.value.length)
}

async function startEdit(m: TicketMessage) {
  if (writing.value || (hasDirtyEdit() && !(await confirmDiscardEdit()))) return
  // A poll may have replaced the target while the discard prompt was open.
  const current = props.messages?.find((item) => item.id === m.id)
  if (!current) return
  clearTimeout(settleTimer)
  activeMsgId.value = null
  editingId.value = current.id
  originalText = editText.value = current.message
  await focusEditor()
}

async function saveEdit(m: TicketMessage) {
  if (props.busy || writing.value || !canSaveEdit(editText.value, m.message)) return
  saving.value = true
  try {
    const updated = await updateTicketMessage(props.ticketId, m.id, editText.value.trim())
    emit('updated', updated, 'edit')
    if (editingId.value === m.id) cancelEdit()
    message.success('消息已更新')
  } catch {
    // The HTTP client already reported the error. Keep the draft for retry.
    if (editingId.value === m.id) void focusEditor()
  } finally {
    saving.value = false
  }
}

function onEditKey(e: KeyboardEvent, m: TicketMessage) {
  if (e.key === 'Escape') e.stopPropagation()
  const action = editShortcut(e)
  if (!action || saving.value) return
  e.preventDefault()
  if (action === 'save') void saveEdit(m)
  else cancelEdit()
}

async function remove(m: TicketMessage) {
  if (props.busy || writing.value) return
  deletingId.value = m.id
  await confirmDeleteMessage(props.ticketId, m, (updated) => emit('updated', updated, 'delete'), () => emit('deleteFailed'))
  deletingId.value = activeMsgId.value = null
}

watch([() => props.ticketId, () => props.messages], ([ticket, list], [previous]) => {
  if (ticket !== previous) {
    forceNext = true
    activeMsgId.value = null
    cancelEdit()
    return
  }
  if (!list) return
  if (editing.value && !list.some((m) => m.id === editingId.value)) {
    cancelEdit()
    message.warning('该消息已被删除，未保存的编辑已取消', { duration: 4000 })
  }
  if (activeMsgId.value !== null && !list.some((m) => m.id === activeMsgId.value)) activeMsgId.value = null
})

const items = computed(() => {
  const list = [...(props.messages ?? [])].sort((a, b) => a.id - b.id)
  let lastDay = ''
  return list.map((m) => {
    const day = formatDate(m.created_at)
    const showDay = day !== lastDay
    lastDay = day
    const isAdmin = m.is_from_admin ?? false
    return { m, isAdmin, day: showDay ? day : '' }
  })
})

function scrollToBottom(smooth = false) {
  const el = box.value
  if (!el) return
  el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}

/** Jump instantly, then settle smoothly once late layout (fonts, wrapping) is done. */
function settleBottom() {
  void nextTick(() => {
    scrollToBottom(false)
    settleTimer = setTimeout(() => scrollToBottom(true), 300)
  })
}
onBeforeUnmount(() => clearTimeout(settleTimer))

function nearBottom() {
  const el = box.value
  return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 120
}

/** Next content change scrolls to the bottom even if the reader scrolled up (after own reply). */
function stickNext() {
  forceNext = true
}

const maxId = computed(() => items.value.at(-1)?.m.id ?? 0)

watch(
  [() => props.ticketId, maxId],
  ([ticket, max], [previousTicket, previousMax]) => {
    clearTimeout(settleTimer)
    if (!props.messages) return
    if (shouldFollowMessages(ticket !== previousTicket, max, previousMax, forceNext, nearBottom())) settleBottom()
    forceNext = false
  },
  { flush: 'pre' },
)

// Mounted with the conversation already loaded (e.g. the error view was retried): the max ID
// watcher does not run for the initial value, so start at the newest message here.
onMounted(() => {
  if (!props.messages?.length) return
  settleBottom()
  forceNext = false
})

defineExpose({ stickNext, scrollToBottom, hasDirtyEdit, editing, writing })
</script>

<template>
  <div ref="box" class="messages" :class="{ dark: appState.isDark }" role="log" aria-live="polite" @click="activeMsgId = null">
    <template v-if="loading && !messages">
      <div class="sk-row left"><n-skeleton height="58px" width="46%" :sharp="false" /></div>
      <div class="sk-row right"><n-skeleton height="44px" width="38%" :sharp="false" /></div>
      <div class="sk-row left"><n-skeleton height="72px" width="52%" :sharp="false" /></div>
    </template>
    <n-empty v-else-if="!items.length" description="暂无消息记录" class="empty" />
    <template v-else>
      <template v-for="it in items" :key="it.m.id">
        <div v-if="it.day" class="day"><span>{{ it.day }}</span></div>
        <div class="msg" :class="[it.isAdmin ? 'sent' : 'received', { 'is-active': deletingId === it.m.id }]">
          <div v-if="editingId === it.m.id" class="edit-card">
            <div class="sender">
              {{ it.isAdmin ? '管理员' : '用户' }}
              <span v-if="it.m.user?.email" class="sender-email">{{ it.m.user.email }}</span>
              <span class="editing-label">· 编辑中</span>
            </div>
            <n-input
              v-model:value="editText"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 10 }"
              :bordered="false"
              :readonly="saving"
              :input-props="{ 'aria-label': '编辑消息' }"
              placeholder="输入消息内容..."
              @keydown="onEditKey($event, it.m)"
            />
            <div class="edit-footer">
              <span v-if="!appState.isMobile">{{ modifier }} + Enter 保存 · Esc 取消</span>
              <n-button size="small" quaternary :disabled="saving" @click="cancelEdit">取消</n-button>
              <n-button
                size="small"
                type="primary"
                :disabled="busy || writing || !canSaveEdit(editText, it.m.message)"
                :loading="saving"
                @click="saveEdit(it.m)"
              >保存</n-button>
            </div>
          </div>
          <template v-else>
            <div
              class="bubble"
              :role="appState.isMobile ? 'button' : undefined"
              :tabindex="appState.isMobile ? 0 : undefined"
              :aria-expanded="appState.isMobile ? activeMsgId === it.m.id : undefined"
              @click.stop="toggleActions(it.m.id)"
              @keydown.enter.prevent="toggleActions(it.m.id)"
              @keydown.space.prevent="toggleActions(it.m.id)"
            >
              <div class="sender">
                {{ it.isAdmin ? '管理员' : '用户' }}
                <span v-if="it.m.user?.email" class="sender-email">{{ it.m.user.email }}</span>
              </div>
              <div class="text">{{ it.m.message }}</div>
              <div class="time">{{ formatTime(it.m.created_at) }}</div>
            </div>
            <transition v-if="appState.isMobile" name="fade-down">
              <div v-if="activeMsgId === it.m.id" class="mobile-actions" @click.stop>
                <n-button
                  v-for="action in actions"
                  :key="action.name"
                  size="small"
                  round secondary
                  :type="action.name === 'delete' ? 'error' : 'default'"
                  :disabled="writing || (busy && action.name === 'delete')"
                  @click="action.run(it.m)"
                >
                  <template #icon><n-icon :component="action.icon" /></template>
                  {{ action.label }}
                </n-button>
              </div>
            </transition>
            <div v-else class="msg-actions">
              <n-tooltip v-for="action in actions" :key="action.name" :delay="300" placement="top">
                <template #trigger>
                  <button
                    type="button"
                    :class="action.name"
                    :aria-label="action.label + '这条' + (it.isAdmin ? '管理员' : '用户') + '消息'"
                    :disabled="writing || (busy && action.name === 'delete')"
                    @click="action.run(it.m)"
                  >
                    <n-icon :component="action.icon" :size="15" />
                  </button>
                </template>
                {{ action.label }}消息
              </n-tooltip>
            </div>
          </template>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.empty {
  margin: auto;
}
.sk-row {
  display: flex;
}
.sk-row.right {
  justify-content: flex-end;
}
.day {
  display: flex;
  justify-content: center;
  margin: 4px 0;
}
.day span {
  font-size: 11px;
  color: var(--text-muted);
  padding: 1px 10px;
  border-radius: 10px;
  background: var(--hover-color);
  font-variant-numeric: tabular-nums;
}
.msg {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  flex: none;
}
.msg.sent {
  flex-direction: row-reverse;
}
.msg-actions {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  margin-bottom: 2px;
  border: 1px solid var(--divider-color);
  border-radius: 999px;
  background: var(--card-color);
  box-shadow: 0 1px 3px rgba(0, 0, 0, .06);
  opacity: 0;
  pointer-events: none;
  transition: opacity .12s ease;
}
.dark .msg-actions {
  box-shadow: 0 1px 3px rgba(0, 0, 0, .45);
}
.msg:hover .msg-actions,
.msg:focus-within .msg-actions,
.msg.is-active .msg-actions {
  opacity: 1;
  pointer-events: auto;
}
@media (hover: none) and (min-width: 768px) {
  .msg-actions {
    opacity: 1;
    pointer-events: auto;
  }
}
.msg-actions button {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: transform 80ms;
}
.msg-actions button:disabled {
  cursor: default;
}
.msg-actions button:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 1px;
}
.msg-actions button:active {
  transform: scale(.94);
}
.edit:is(:hover, :focus-visible) {
  color: var(--primary-color);
  background: var(--hover-color);
}
.delete:is(:hover, :focus-visible) {
  color: var(--error-color);
  background: rgba(208, 48, 80, .10);
}
.dark .delete:is(:hover, :focus-visible) {
  background: rgba(232, 128, 128, .16);
}
.edit-card {
  box-sizing: border-box;
  width: min(72%, 640px);
  padding: 8px 12px;
  background: var(--card-color);
  color: var(--text-strong);
  border: 1px solid var(--primary-color);
  border-radius: 14px;
  box-shadow: 0 0 0 3px rgba(79, 95, 232, .14);
  animation: edit-in .12s;
}
@keyframes edit-in {
  from { opacity: .6; }
  to { opacity: 1; }
}
.dark .edit-card {
  box-shadow: 0 0 0 3px rgba(123, 140, 255, .20);
}
.received .edit-card {
  border-top-left-radius: 4px;
}
.sent .edit-card {
  border-top-right-radius: 4px;
}
.edit-card .sender {
  opacity: 1;
  color: var(--text-muted);
}
.editing-label {
  color: var(--primary-color);
  flex: none;
}
.edit-card :deep(.n-input) {
  background: transparent;
  font-size: 14px;
  --n-padding-left: 0px !important;
  --n-padding-right: 0px !important;
  --n-line-height-textarea: 1.6 !important;
  --n-text-color: var(--text-strong) !important;
}
.edit-card :deep(.n-input__textarea-mirror) {
  /* Match autosize before Naive UI's first ResizeObserver callback writes inline bounds. */
  min-height: calc(3.2em + 2 * var(--n-padding-vertical));
  max-height: calc(16em + 2 * var(--n-padding-vertical));
}
.edit-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  font-size: 11px;
  color: var(--text-muted);
}
.edit-footer span {
  margin-right: auto;
}
.bubble {
  max-width: min(72%, 640px);
  padding: 8px 12px 6px;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 96px;
}
.received .bubble {
  background: var(--hover-color);
  color: var(--text-strong);
  border-top-left-radius: 4px;
}
.sent .bubble {
  background: var(--primary-color);
  color: #fff;
  border-top-right-radius: 4px;
}
/* The dark theme's lighter primary needs dark text for contrast (like Naive's primary buttons). */
.dark .sent .bubble {
  color: #0d1024;
}
.sender {
  font-size: 11px;
  opacity: 0.72;
  display: flex;
  gap: 6px;
  min-width: 0;
}
.sender-email {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.text {
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.time {
  align-self: flex-end;
  font-size: 10px;
  opacity: 0.66;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 767px) {
  .messages {
    padding: 12px;
  }
  .bubble {
    max-width: 86%;
  }
  .msg, .msg.sent {
    flex-direction: column;
    gap: 0;
  }
  .msg.received {
    align-items: flex-start;
  }
  .bubble[aria-expanded="true"] {
    box-shadow: 0 0 0 2px var(--primary-color);
  }
  .sent .bubble[aria-expanded="true"] {
    box-shadow: 0 0 0 2px var(--card-color), 0 0 0 4px var(--primary-color);
  }
  .edit-card {
    width: 100%;
  }
  .edit-card :deep(.n-input) {
    font-size: 16px;
  }
  .mobile-actions {
    display: flex;
    margin-top: 4px;
    gap: 8px;
  }
  .mobile-actions .n-button {
    height: 32px;
    padding: 0 14px;
  }
  .fade-down-enter-active, .fade-down-leave-active {
    transition: opacity .14s, transform .14s;
  }
  .fade-down-enter-from, .fade-down-leave-to {
    opacity: 0;
    transform: translateY(-4px);
  }
}
</style>
