import { describe, expect, it } from 'vitest'

import { addMonths, compareMonths, isMonthKey, monthKeyFromDate, monthsBetween } from './month.js'

describe('month arithmetic', () => {
  it('rolls over the year when adding', () => {
    expect(addMonths('2026-11', 3)).toBe('2027-02')
    expect(addMonths('2026-01', 24)).toBe('2028-01')
  })

  it('rolls back over the year when subtracting', () => {
    expect(addMonths('2026-02', -3)).toBe('2025-11')
  })

  it('measures distance in both directions', () => {
    expect(monthsBetween('2026-08', '2026-11')).toBe(3)
    expect(monthsBetween('2026-11', '2026-08')).toBe(-3)
    expect(monthsBetween('2026-08', '2026-08')).toBe(0)
  })

  it('orders months', () => {
    expect(compareMonths('2026-01', '2026-02')).toBeLessThan(0)
    expect(compareMonths('2027-01', '2026-12')).toBeGreaterThan(0)
  })

  it('validates the key format', () => {
    expect(isMonthKey('2026-08')).toBe(true)
    expect(isMonthKey('2026-13')).toBe(false)
    expect(isMonthKey('2026-00')).toBe(false)
    expect(isMonthKey('26-08')).toBe(false)
  })

  it('rejects a malformed key rather than guessing', () => {
    expect(() => addMonths('nonsense', 1)).toThrow(/Invalid month key/)
  })

  it('converts a date to a month key', () => {
    expect(monthKeyFromDate(new Date(Date.UTC(2026, 7, 25)))).toBe('2026-08')
  })
})
