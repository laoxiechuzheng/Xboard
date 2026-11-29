const money = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function fmtCents(cents: number | null | undefined, opts: { sign?: 'none' | 'auto' | 'minus'; symbol?: string } = {}): string {
  if (typeof cents !== 'number' || !Number.isFinite(cents)) return '—'
  const sign = cents < 0 || opts.sign === 'minus' ? '−' : opts.sign === 'auto' && cents > 0 ? '+' : ''
  return sign + (opts.symbol ?? '¥') + money.format(Math.abs(cents) / 100)
}

export const signedCents = (amount: number) => fmtCents(amount, { sign: 'auto' })

export function maskEmail(email: string | null | undefined): string | null {
  const value = email?.trim()
  if (!value) return null
  const at = value.lastIndexOf('@')
  const chars = [...(at < 0 ? value : value.slice(0, at))]
  const suffix = at < 0 ? '' : value.slice(at)
  const last = chars.at(-1)
  switch (chars.length) {
    case 0:
    case 1: return '*' + suffix
    case 2: return chars[0] + '*' + suffix
    case 3: return chars[0] + '**' + suffix
    case 4: return chars[0] + '**' + last + suffix
    default: return chars.slice(0, 2).join('') + '***' + last + suffix
  }
}

export function maskWithdrawAccount(account: string | null | undefined): string | null {
  const value = account?.trim()
  if (!value) return null
  if (value.includes('@')) return maskEmail(value)
  const chars = [...value]
  const { length } = chars
  if (length <= 2) return '*'.repeat(length)
  if (length <= 4) return chars[0] + '*'.repeat(length - 2) + chars.at(-1)
  if (length <= 6) return chars.slice(0, 2).join('') + '****' + chars.at(-1)
  return chars.slice(0, length <= 11 ? 3 : 4).join('') + '****' + chars.slice(-4).join('')
}
