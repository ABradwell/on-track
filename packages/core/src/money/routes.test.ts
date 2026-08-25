import { describe, expect, it } from 'vitest'

import type { Goal, SimulateOptions } from './allocator.js'
import { compareRoutes } from './routes.js'

const START: SimulateOptions = { startMonth: '2026-08' }

const goal = (over: Partial<Goal> & Pick<Goal, 'id' | 'targetCost'>): Goal => ({
  name: over.id,
  saved: 0,
  priority: 3,
  ...over,
})

describe('compareRoutes', () => {
  it('offers only the applicable routes when nothing is dated', () => {
    const goals = [goal({ id: 'a', targetCost: 30_000 })]
    const c = compareRoutes(goals, 10_000, START)

    expect(c.routes.map((r) => r.routeId)).toEqual(['snowball', 'balanced'])
  })

  it('offers the deadline route once a goal is dated', () => {
    const goals = [goal({ id: 'a', targetCost: 30_000, targetDate: '2027-01' })]
    const c = compareRoutes(goals, 10_000, START)

    expect(c.routes.map((r) => r.routeId)).toContain('deadline_first')
  })

  it('prefers the route that delivers the first win soonest, all else equal', () => {
    const goals = [
      goal({ id: 'cheap', name: 'Jewellery bench', targetCost: 30_000 }),
      goal({ id: 'dear', name: 'Holiday', targetCost: 100_000 }),
    ]
    const c = compareRoutes(goals, 10_000, START)

    // Both routes clear everything in 13 months, but snowball lands the
    // first goal at month 3 rather than month 6.
    expect(c.recommended).toBe('snowball')
    expect(c.runnerUp).toBe('balanced')
  })

  it('explains the recommendation in terms of the actual goals', () => {
    const goals = [
      goal({ id: 'cheap', name: 'Jewellery bench', targetCost: 30_000 }),
      goal({ id: 'dear', name: 'Holiday', targetCost: 100_000 }),
    ]
    const c = compareRoutes(goals, 10_000, START)

    expect(c.rationale).toContain('Jewellery bench')
    expect(c.rationale).toMatch(/sooner/)
  })

  it('says plainly how far short the surplus is when deadlines cannot be met', () => {
    const goals = [goal({ id: 'urgent', name: 'Kiln', targetCost: 120_000, targetDate: '2026-09' })]
    const c = compareRoutes(goals, 10_000, START)

    expect(c.routes.every((r) => !r.feasible)).toBe(true)
    expect(c.rationale).toContain('£500')
    expect(c.rationale).toMatch(/short/)
  })

  it('reports a single goal without inventing a comparison', () => {
    const goals = [goal({ id: 'solo', name: 'Bench', targetCost: 40_000 })]
    const c = compareRoutes(goals, 10_000, START)

    // Both routes behave identically with one goal in play.
    expect(c.rationale).toMatch(/same dates|clears everything/)
  })

  it('is deterministic', () => {
    const goals = [
      goal({ id: 'a', name: 'A', targetCost: 123_457, priority: 2 }),
      goal({ id: 'b', name: 'B', targetCost: 98_765, priority: 5, targetDate: '2027-06' }),
    ]

    expect(JSON.stringify(compareRoutes(goals, 31_337, START))).toBe(
      JSON.stringify(compareRoutes(goals, 31_337, START)),
    )
  })
})
