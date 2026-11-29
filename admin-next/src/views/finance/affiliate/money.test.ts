import test from 'node:test'
import assert from 'node:assert/strict'
import { fmtCents, maskEmail, maskWithdrawAccount, signedCents } from './money'

test('formats integer cents, including zero and the Unicode subtraction sign', () => {
  assert.equal(fmtCents(0), '¥0.00')
  assert.equal(fmtCents(123456), '¥1,234.56')
  assert.equal(fmtCents(-20000), '−¥200.00')
  assert.equal(signedCents(990), '+¥9.90')
  assert.equal(signedCents(-990), '−¥9.90')
  assert.equal(fmtCents(100, { sign: 'minus', symbol: '$' }), '−$1.00')
  assert.equal(fmtCents(NaN), '—')
  assert.equal(fmtCents(null), '—')
})

test('masks all six account length and address cases', () => {
  for (const [input, expected] of [
    ['12', '**'], ['1234', '1**4'], ['123456', '12****6'], ['13812345678', '138****5678'],
    ['TQn9Y2kh7395ZqtxfsLPwAgwR1r6KcbLSE', 'TQn9****bLSE'], ['bob@x.com', 'b**@x.com'],
    ['  ', null],
  ] as const) assert.equal(maskWithdrawAccount(input), expected, input)
})

test('uses UTF-8 character counts for the five email local-part masks', () => {
  for (const [input, expected] of [
    ['a@x.com', '*@x.com'], ['ab@x.com', 'a*@x.com'], ['bob@x.com', 'b**@x.com'],
    ['john@x.com', 'j**n@x.com'], ['alice.smith@gmail.com', 'al***h@gmail.com'],
    ['甲🚀乙丁戊@example.com', '甲🚀***戊@example.com'], ['abc', 'a**'], [' ', null],
  ] as const) assert.equal(maskEmail(input), expected, input)
})
