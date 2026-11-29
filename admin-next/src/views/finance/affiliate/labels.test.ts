import test from 'node:test'
import assert from 'node:assert/strict'
import { attributionLabels, candidateLabels, commissionLabels, ledgerLabels } from './labels'

test('labels cover the four frozen enumerations and include an icon and text', () => {
  const cases = [
    [commissionLabels, ['confirmed', 'paying', 'pending_confirm', 'order_unpaid', 'order_cancelled', 'order_discounted', 'no_commission', 'invalid', 'settled_zero']],
    [attributionLabels, ['invite_code', 'reassigned', 'legacy_unknown', 'unassigned']],
    [ledgerLabels, ['withdraw_payout', 'admin_deduct', 'admin_add', 'transfer_to_balance', 'commission_credit']],
    [candidateLabels, ['pending', 'partially_settled', 'settled', 'closed_unsettled']],
  ] as const
  for (const [labels, keys] of cases) {
    assert.deepEqual(Object.keys(labels).sort(), [...keys].sort())
    for (const value of Object.values(labels)) assert.ok(value.label && value.icon)
  }
})
