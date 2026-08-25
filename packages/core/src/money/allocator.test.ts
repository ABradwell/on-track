import { describe, expect, it } from 'vitest'

import { simulateRoute, type Goal, type RouteId, type SimulateOptions } from './allocator.js'

const START: SimulateOptions = { startMonth: '2026-08' }

const goal = (over: Partial<Goal> & Pick<Goal, 'id' | 'targetCost'>): Goal => ({
  name: over.id,
  saved: 0,
  priority: 3,
  ...over,
})

const completionMonth = (result: ReturnType<typeof simulateRoute>, id: string) =>
  result.completions.find((c) => c.goalId === id)?.monthsFromStart

describe('simulateRoute — basics', () => {
  it('funds a single goal to completion', () => {
    const goals = [goal({ id: 'bench', targetCost: 100_000 })]
    const r = simulateRoute(goals, 25_000, 'snowball', START)

    expect(completionMonth(r, 'bench')).toBe(4)
    expect(r.monthsToClearAll).toBe(4)
    expect(r.feasible).toBe(true)
  })

  it('counts an already-funded goal as complete at month zero', () => {
    const goals = [goal({ id: 'done', targetCost: 100_000, saved: 100_000 })]
    const r = simulateRoute(goals, 25_000, 'snowball', START)

    expect(completionMonth(r, 'done')).toBe(0)
    expect(r.monthsToClearAll).toBe(0)
    expect(r.projection).toHaveLength(0)
  })

  it('makes no progress on a zero surplus', () => {
    const goals = [goal({ id: 'bench', targetCost: 100_000 })]
    const r = simulateRoute(goals, 0, 'snowball', START)

    expect(r.monthsToClearAll).toBeNull()
    expect(completionMonth(r, 'bench')).toBeUndefined()
  })

  it('never allocates more than the surplus in a month', () => {
    const goals = [goal({ id: 'a', targetCost: 500_000 }), goal({ id: 'b', targetCost: 500_000 })]

    for (const route of ['snowball', 'balanced', 'deadline_first'] as RouteId[]) {
      const r = simulateRoute(goals, 10_000, route, START)
      for (const month of r.projection) {
        const spent = month.allocations.reduce((s, a) => s + a.amount, 0)
        expect(spent, `${route} overspent in ${month.month}`).toBeLessThanOrEqual(10_000)
      }
    }
  })
})

describe('simulateRoute — snowball', () => {
  it('clears the cheapest goal first, then rolls the whole surplus over', () => {
    const goals = [
      goal({ id: 'cheap', targetCost: 30_000 }),
      goal({ id: 'dear', targetCost: 100_000 }),
    ]
    const r = simulateRoute(goals, 10_000, 'snowball', START)

    expect(completionMonth(r, 'cheap')).toBe(3)
    expect(completionMonth(r, 'dear')).toBe(13)

    // Month one goes entirely to the cheaper goal.
    expect(r.firstMonthAllocations).toEqual([{ goalId: 'cheap', amount: 10_000 }])
  })
})

describe('simulateRoute — balanced', () => {
  it('splits the surplus in proportion to priority', () => {
    const goals = [
      goal({ id: 'low', targetCost: 500_000, priority: 1 }),
      goal({ id: 'high', targetCost: 500_000, priority: 3 }),
    ]
    const r = simulateRoute(goals, 40_000, 'balanced', START)

    const first = Object.fromEntries(r.firstMonthAllocations.map((a) => [a.goalId, a.amount]))
    expect(first.low).toBe(10_000)
    expect(first.high).toBe(30_000)
  })

  it('conserves every penny when the split does not divide evenly', () => {
    const goals = [
      goal({ id: 'a', targetCost: 500_000, priority: 1 }),
      goal({ id: 'b', targetCost: 500_000, priority: 2 }),
      goal({ id: 'c', targetCost: 500_000, priority: 3 }),
    ]
    const r = simulateRoute(goals, 10_001, 'balanced', START)

    const spent = r.firstMonthAllocations.reduce((s, a) => s + a.amount, 0)
    expect(spent).toBe(10_001)
  })
})

describe('simulateRoute — deadlines', () => {
  it('reserves exactly what a dated goal needs and routes the rest elsewhere', () => {
    const goals = [
      // £1,200 over the 12 payments from 2026-08 to 2027-07 inclusive.
      goal({ id: 'dated', targetCost: 120_000, targetDate: '2027-07' }),
      // Cheaper than the dated goal's remaining need, so snowball sends the
      // leftover here rather than back into the reserved goal.
      goal({ id: 'open', targetCost: 50_000 }),
    ]
    const r = simulateRoute(goals, 20_000, 'snowball', START)

    const first = Object.fromEntries(r.firstMonthAllocations.map((a) => [a.goalId, a.amount]))
    expect(first.dated).toBe(10_000)
    expect(first.open).toBe(10_000)
    expect(r.feasible).toBe(true)
    expect(r.deadlineMisses).toHaveLength(0)
  })

  it('reports a shortfall rather than quietly missing the date', () => {
    const goals = [goal({ id: 'urgent', targetCost: 120_000, targetDate: '2026-09' })]
    const r = simulateRoute(goals, 10_000, 'snowball', START)

    expect(r.feasible).toBe(false)
    // Two payments available, so £600/month needed against a £100 surplus.
    expect(r.shortfallPerMonth).toBe(50_000)
    expect(r.deadlineMisses[0]?.goalId).toBe('urgent')
  })

  it('marks a goal that never completes within the horizon', () => {
    const goals = [goal({ id: 'huge', targetCost: 100_000_000, targetDate: '2027-01' })]
    const r = simulateRoute(goals, 10_000, 'snowball', { ...START, maxMonths: 24 })

    expect(r.feasible).toBe(false)
    expect(r.deadlineMisses[0]?.completesOn).toBeNull()
    expect(r.deadlineMisses[0]?.missedByMonths).toBeNull()
  })

  it('sends the surplus to the nearest deadline under deadline_first', () => {
    const goals = [
      goal({ id: 'far', targetCost: 200_000, targetDate: '2028-08' }),
      goal({ id: 'near', targetCost: 200_000, targetDate: '2027-08' }),
    ]
    const r = simulateRoute(goals, 50_000, 'deadline_first', START)

    const first = Object.fromEntries(r.firstMonthAllocations.map((a) => [a.goalId, a.amount]))
    // Both reserve their required amount, and the leftover goes to the nearer.
    expect(first.near).toBeGreaterThan(first.far ?? 0)
  })
})

describe('simulateRoute — prerequisites', () => {
  it('funds nothing towards a goal whose prerequisite is incomplete', () => {
    const goals = [
      goal({ id: 'foundation', targetCost: 30_000 }),
      goal({ id: 'advanced', targetCost: 50_000, prerequisiteGoalIds: ['foundation'] }),
    ]
    const r = simulateRoute(goals, 10_000, 'snowball', START)

    expect(r.firstMonthAllocations).toEqual([{ goalId: 'foundation', amount: 10_000 }])
    expect(completionMonth(r, 'foundation')).toBe(3)
    expect(completionMonth(r, 'advanced')).toBe(8)
  })

  it('stops rather than spinning when prerequisites cannot be satisfied', () => {
    const goals = [
      goal({ id: 'a', targetCost: 10_000, prerequisiteGoalIds: ['b'] }),
      goal({ id: 'b', targetCost: 10_000, prerequisiteGoalIds: ['a'] }),
    ]
    const r = simulateRoute(goals, 10_000, 'snowball', START)

    expect(r.monthsToClearAll).toBeNull()
    expect(r.completions).toHaveLength(0)
  })
})

describe('simulateRoute — determinism', () => {
  it('produces an identical projection on repeated runs', () => {
    const goals = [
      goal({ id: 'a', targetCost: 123_457, priority: 2 }),
      goal({ id: 'b', targetCost: 98_765, priority: 5, targetDate: '2027-06' }),
      goal({ id: 'c', targetCost: 250_000, priority: 1 }),
    ]

    const once = simulateRoute(goals, 31_337, 'balanced', START)
    const twice = simulateRoute(goals, 31_337, 'balanced', START)

    expect(JSON.stringify(once)).toBe(JSON.stringify(twice))
  })

  it('keeps every stored figure an integer number of pence', () => {
    const goals = [
      goal({ id: 'a', targetCost: 123_457, priority: 2 }),
      goal({ id: 'b', targetCost: 98_765, priority: 5 }),
    ]
    const r = simulateRoute(goals, 31_337, 'balanced', START)

    for (const month of r.projection) {
      for (const a of month.allocations) expect(Number.isInteger(a.amount)).toBe(true)
      for (const v of Object.values(month.balances)) expect(Number.isInteger(v)).toBe(true)
    }
  })
})
