import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AUDIT_ACTION_OPTIONS, auditActionLabel } from '@/views/config/audit-log/actions'
import { canSaveEdit, editShortcut, shouldFollowMessages } from './messageState'

test('消息编辑拒绝空白与未变化正文，保留内部换行及缩进', () => {
  assert.equal(canSaveEdit(' \n\t　', '旧消息'), false)
  assert.equal(canSaveEdit('正文\n', '  正文'), false)
  assert.equal(canSaveEdit('第一行\n  第二行', '第一行\n第二行'), true)
})

test('编辑时 Enter 换行，Ctrl/Cmd+Enter 保存，Esc 取消', () => {
  const enter = { key: 'Enter', keyCode: 13, isComposing: false, ctrlKey: false, metaKey: false }
  assert.equal(editShortcut(enter), undefined)
  assert.equal(editShortcut({ ...enter, ctrlKey: true }), 'save')
  assert.equal(editShortcut({ ...enter, metaKey: true }), 'save')
  assert.equal(editShortcut({ ...enter, key: 'Escape' }), 'cancel')
})

test('两种输入法信号都阻止快捷键提交或取消', () => {
  for (const key of ['Enter', 'Escape']) {
    const event = { key, keyCode: 13, ctrlKey: true, metaKey: false, isComposing: false }
    assert.equal(editShortcut({ ...event, isComposing: true }), undefined)
    assert.equal(editShortcut({ ...event, keyCode: 229 }), undefined)
  }
})

test('编辑、删中间、删最新及删空均不触发滚动', () => {
  for (const max of [20, 19, 0]) {
    assert.equal(shouldFollowMessages(false, max, 20, false, true), false)
    assert.equal(shouldFollowMessages(false, max, 20, true, true), false)
  }
})

test('切换工单定位到底部，新消息按阅读位置及自己发送状态跟随', () => {
  assert.equal(shouldFollowMessages(true, 8, 20, false, false), true)
  assert.equal(shouldFollowMessages(false, 21, 20, false, true), true)
  assert.equal(shouldFollowMessages(false, 21, 20, false, false), false)
  assert.equal(shouldFollowMessages(false, 21, 20, true, false), true)
})

test('工单审计动作的中文名称和筛选选项与服务端动作一致', () => {
  const options = AUDIT_ACTION_OPTIONS.find((group) => group.key === 'ticket')?.children ?? []
  for (const [action, label] of Object.entries({
    'ticket.reopen': '重新开启工单',
    'ticket.update_message': '编辑工单消息',
    'ticket.delete_message': '删除工单消息',
    'ticket.close': '关闭工单',
  })) {
    assert.equal(auditActionLabel(action), label)
    assert.ok(options.some((item) => item.value === action && item.label === `${label}（${action}）`))
  }
})
