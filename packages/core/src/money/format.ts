import type { Pence } from './types'

/**
 * Render pence as sterling.
 *
 * Defaults to whole pounds because that is how goals and salaries are talked
 * about; pass `showPence` where the exact figure matters, such as a payslip
 * deduction line.
 */
export function formatPence(amount: Pence, options: { showPence?: boolean } = {}): string {
  const showPence = options.showPence ?? false
  const negative = amount < 0
  const value = Math.abs(amount) / 100

  const formatted = value.toLocaleString('en-GB', {
    minimumFractionDigits: showPence ? 2 : 0,
    maximumFractionDigits: showPence ? 2 : 0,
  })

  return `${negative ? '-' : ''}£${formatted}`
}

/** Compact form for tight spaces: £1.2k, £12k, £1.2m. */
export function formatPenceCompact(amount: Pence): string {
  const pounds = Math.abs(amount) / 100
  const sign = amount < 0 ? '-' : ''

  if (pounds >= 1_000_000) return `${sign}£${(pounds / 1_000_000).toFixed(1)}m`
  if (pounds >= 10_000) return `${sign}£${Math.round(pounds / 1_000)}k`
  if (pounds >= 1_000) return `${sign}£${(pounds / 1_000).toFixed(1)}k`

  return `${sign}£${Math.round(pounds)}`
}

/** 'YYYY-MM' as 'Aug 2026'. */
export function formatMonthKey(month: string): string {
  const [year, m] = month.split('-')
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  const index = Number(m) - 1
  return `${names[index] ?? '???'} ${year}`
}

/**
 * Parse a typed pound amount into pence.
 *
 * Returns null for anything that is not a usable positive amount, so a caller
 * can show a field error rather than silently storing a zero. Accepts what
 * people actually type: a currency symbol, thousands separators, and either
 * one or two decimal places.
 */
export function parsePoundsToPence(input: string): Pence | null {
  const cleaned = input.replace(/[£\s,]/g, '')
  if (cleaned === '') return null

  // Reject anything that is not a plain positive decimal. Number() would
  // happily accept '0x10', '1e5' and 'Infinity'.
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null

  const pounds = Number(cleaned)
  if (!Number.isFinite(pounds)) return null

  return Math.round(pounds * 100)
}

/** Pence as a plain editable string, with no symbol or separators. */
export function formatPenceForInput(amount: Pence): string {
  const pounds = amount / 100
  return Number.isInteger(pounds) ? String(pounds) : pounds.toFixed(2)
}
