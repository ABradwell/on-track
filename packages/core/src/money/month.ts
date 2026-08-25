import type { MonthKey } from './types.js'

/**
 * Month arithmetic on 'YYYY-MM' keys.
 *
 * Everything here is pure and takes its starting point as an argument. No
 * function in this package reads the clock, which is what makes a projection
 * reproducible: the same inputs always yield the same schedule.
 */

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

/** Absolute month index, so arithmetic never has to think about year rollover. */
function toIndex(key: MonthKey): number {
  const match = MONTH_PATTERN.exec(key)
  if (!match) throw new Error(`Invalid month key: ${key}. Expected 'YYYY-MM'.`)

  const year = Number(match[1])
  const month = Number(match[2])
  return year * 12 + (month - 1)
}

function fromIndex(index: number): MonthKey {
  const year = Math.floor(index / 12)
  const month = (index % 12) + 1
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`
}

export function isMonthKey(value: string): value is MonthKey {
  return MONTH_PATTERN.test(value)
}

export function addMonths(key: MonthKey, count: number): MonthKey {
  return fromIndex(toIndex(key) + count)
}

/** Months from `from` to `to`. Negative when `to` is in the past. */
export function monthsBetween(from: MonthKey, to: MonthKey): number {
  return toIndex(to) - toIndex(from)
}

export function compareMonths(a: MonthKey, b: MonthKey): number {
  return toIndex(a) - toIndex(b)
}

/** Turn a Date into a month key. The only clock-adjacent helper, kept at the edge. */
export function monthKeyFromDate(date: Date): MonthKey {
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}
