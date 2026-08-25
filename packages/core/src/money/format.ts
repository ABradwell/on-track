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
