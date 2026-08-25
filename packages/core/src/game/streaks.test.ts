import { describe, expect, it } from 'vitest'

import { computeStreaks, monthsFromDates } from './streaks'

const NOW = '2026-08'

describe('computeStreaks', () => {
  it('reports nothing for no contributions', () => {
    expect(computeStreaks([], NOW)).toEqual({ current: 0, longest: 0, atRisk: false })
  })

  it('counts a run ending this month', () => {
    const streak = computeStreaks(['2026-06', '2026-07', '2026-08'], NOW)

    expect(streak.current).toBe(3)
    expect(streak.longest).toBe(3)
    expect(streak.atRisk).toBe(false)
  })

  it('keeps the streak alive during a month with no contribution yet', () => {
    // It is August and nothing has been logged. June and July still count:
    // the month is not over, so the streak is at risk, not broken.
    const streak = computeStreaks(['2026-06', '2026-07'], NOW)

    expect(streak.current).toBe(2)
    expect(streak.atRisk).toBe(true)
  })

  it('breaks a streak once a whole month has been missed', () => {
    // Nothing in July or August. The run genuinely ended.
    const streak = computeStreaks(['2026-05', '2026-06'], NOW)

    expect(streak.current).toBe(0)
    expect(streak.longest).toBe(2)
  })

  it('does not count across a gap', () => {
    const streak = computeStreaks(['2026-04', '2026-06', '2026-07', '2026-08'], NOW)

    expect(streak.current).toBe(3)
  })

  it('remembers the longest run even after it is broken', () => {
    const streak = computeStreaks(
      ['2026-01', '2026-02', '2026-03', '2026-04', '2026-07', '2026-08'],
      NOW,
    )

    expect(streak.current).toBe(2)
    expect(streak.longest).toBe(4)
  })

  it('counts a single contribution this month as a streak of one', () => {
    expect(computeStreaks(['2026-08'], NOW).current).toBe(1)
  })

  it('ignores duplicate months', () => {
    const streak = computeStreaks(['2026-07', '2026-07', '2026-08', '2026-08'], NOW)

    expect(streak.current).toBe(2)
    expect(streak.longest).toBe(2)
  })

  it('handles a run spanning a year boundary', () => {
    const streak = computeStreaks(['2025-11', '2025-12', '2026-01'], '2026-01')

    expect(streak.current).toBe(3)
  })
})

describe('monthsFromDates', () => {
  it('reduces contribution dates to distinct months', () => {
    const months = monthsFromDates(['2026-08-01', '2026-08-25', '2026-07-14'])

    expect(months.sort()).toEqual(['2026-07', '2026-08'])
  })
})
