import test from 'node:test'
import assert from 'node:assert/strict'
import { parseIdentityInput, parseTabQuery, rangeToSeconds, secondsToRange, serializeTabQuery, toApiParams } from './query'

test('distinguishes an ID, trimmed email and unsupported identity', () => {
  assert.deepEqual(parseIdentityInput('88'), { kind: 'id', id: 88 })
  assert.deepEqual(parseIdentityInput(' a@b.com '), { kind: 'email', email: 'a@b.com' })
  for (const value of ['0', '-1', 'abc', '12345678901', 'a'.repeat(190) + '@x'])
    assert.deepEqual(parseIdentityInput(value), { kind: 'invalid' })
})

test('accepts only allowlisted filter values and uses ID before deep-link email', () => {
  const parsed = parseTabQuery({
    tab: 'ledger', user_id: '88', user_email: 'ignore@example.com', admin_email: 'admin@example.com', admin_id: '0',
    category: 'typo', type: 'wrong', balance_account: 'wrong', ticket_id: '-1', start_at: '100', end_at: '99',
  })
  assert.equal(parsed.tab, 'ledger')
  assert.equal(parsed.ledger.user_id, 88)
  for (const key of ['admin_id', 'category', 'type', 'balance_account', 'ticket_id', 'end_at'] as const)
    assert.equal(parsed.ledger[key], undefined)
  assert.deepEqual(parsed.pendingEmails, { admin_id: 'admin@example.com' })
  const invalid = parseTabQuery({ tab: 'bogus', order_status: '5', commission_state: 'wrong', attribution_source: 'wrong', invite_user_id: '9007199254740992' })
  assert.equal(invalid.tab, 'invites')
  assert.equal(invalid.invites.invite_user_id, undefined)
  assert.equal(invalid.invites.attribution_source, undefined)
  assert.equal(invalid.orders.order_status, undefined)
  assert.equal(invalid.orders.commission_state, undefined)
})

test('serializes nondefaults using stable IDs and only disables invitation scope for a buyer', () => {
  const filter = { user_id: 88, only_invited: false, order_status: 0, user_email: 'ignored@example.com' } as const
  assert.deepEqual(serializeTabQuery('orders', filter), { tab: 'orders', user_id: '88', only_invited: '0', order_status: '0' })
  assert.deepEqual(serializeTabQuery('orders', { only_invited: false }), { tab: 'orders' })
  assert.deepEqual(serializeTabQuery('invites', { invite_code: undefined }), { tab: 'invites' })
  assert.deepEqual(toApiParams('orders', filter, { current: 2, pageSize: 50 }), { user_id: '88', only_invited: '0', order_status: '0', current: 2, pageSize: 50 })
  assert.equal(parseTabQuery({ tab: 'orders', only_invited: '0', user_id: '88', order_status: '0' }).orders.only_invited, false)
})

test('converts midnight milliseconds to an inclusive second range and back', () => {
  const range: [number, number] = [86400000, 172800000]
  const { start_at, end_at } = rangeToSeconds(range)
  assert.equal(start_at, 86400)
  assert.equal(end_at, 259199)
  assert.deepEqual(secondsToRange(start_at, end_at), range)
  assert.equal(secondsToRange(start_at, undefined), null)
})
