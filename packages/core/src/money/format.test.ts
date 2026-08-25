import { describe, expect, it } from 'vitest'

import {
  formatMonthKey,
  formatPence,
  formatPenceCompact,
  formatPenceForInput,
  parsePoundsToPence,
} from './format'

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

describe('parsePoundsToPence', () => {
  it('parses a plain amount', () => {
    expect(parsePoundsToPence('1200')).toBe(120_000)
  })

  it('parses what people actually type', () => {
    expect(parsePoundsToPence('£1,200')).toBe(120_000)
    expect(parsePoundsToPence(' 1200.50 ')).toBe(120_050)
    expect(parsePoundsToPence('1200.5')).toBe(120_050)
  })

  it('accepts zero', () => {
    expect(parsePoundsToPence('0')).toBe(0)
  })

  it('rejects empty and non-numeric input', () => {
    expect(parsePoundsToPence('')).toBeNull()
    expect(parsePoundsToPence('   ')).toBeNull()
    expect(parsePoundsToPence('abc')).toBeNull()
    expect(parsePoundsToPence('12.34.56')).toBeNull()
  })

  it('rejects the values Number() would silently accept', () => {
    expect(parsePoundsToPence('0x10')).toBeNull()
    expect(parsePoundsToPence('1e5')).toBeNull()
    expect(parsePoundsToPence('Infinity')).toBeNull()
  })

  it('rejects a negative amount rather than storing it', () => {
    expect(parsePoundsToPence('-50')).toBeNull()
  })

  it('rejects more precision than pence', () => {
    expect(parsePoundsToPence('1.234')).toBeNull()
  })
})

describe('formatPenceForInput', () => {
  it('round-trips through parsePoundsToPence', () => {
    for (const pence of [0, 5, 100, 120_050, 5_200_000]) {
      expect(parsePoundsToPence(formatPenceForInput(pence))).toBe(pence)
    }
  })

  it('omits trailing zeroes on a whole amount', () => {
    expect(formatPenceForInput(120_000)).toBe('1200')
    expect(formatPenceForInput(120_050)).toBe('1200.50')
  })
})
