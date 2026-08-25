import { describe, expect, it } from 'vitest'

import { formatMonthKey, formatPence, formatPenceCompact } from './format'

describe('formatPence', () => {
  it('renders whole pounds by default', () => {
    expect(formatPence(123_456)).toBe('£1,235')
  })

  it('renders exact pence on request', () => {
    expect(formatPence(123_456, { showPence: true })).toBe('£1,234.56')
  })

  it('keeps the sign outside the symbol', () => {
    expect(formatPence(-50_000)).toBe('-£500')
  })
})

describe('formatPenceCompact', () => {
  it('abbreviates by magnitude', () => {
    expect(formatPenceCompact(50_000)).toBe('£500')
    expect(formatPenceCompact(150_000)).toBe('£1.5k')
    expect(formatPenceCompact(5_200_000)).toBe('£52k')
    expect(formatPenceCompact(250_000_000)).toBe('£2.5m')
  })
})

describe('formatMonthKey', () => {
  it('renders a readable month', () => {
    expect(formatMonthKey('2026-08')).toBe('Aug 2026')
    expect(formatMonthKey('2027-01')).toBe('Jan 2027')
  })
})
