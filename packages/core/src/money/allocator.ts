import { addMonths, compareMonths, monthsBetween } from './month.js'
import type { MonthKey, Pence } from './types.js'

/**
 * Given a monthly surplus and a set of goals, work out which order to fund
 * them in and when each one lands.
 *
 * Three strategies are simulated month by month, then compared. The simulation
 * is deterministic: it takes its start month as an argument and never reads a
 * clock, so the same inputs always produce the same schedule.
 */

export type RouteId = 'snowball' | 'balanced' | 'deadline_first'

export const ROUTE_IDS: readonly RouteId[] = ['snowball', 'balanced', 'deadline_first'] as const

export const ROUTE_LABELS: Record<RouteId, string> = {
  snowball: 'Snowball',
  balanced: 'Balanced',
  deadline_first: 'Deadline first',
}

export interface Goal {
  id: string
  name: string
  targetCost: Pence
  saved: Pence
  /** 1–5, higher is more important. Drives the balanced route's weighting. */
  priority: number
  targetDate?: MonthKey
  /** Goals that must complete before this one can be funded at all. */
  prerequisiteGoalIds?: string[]
}

export interface Allocation {
  goalId: string
  amount: Pence
}

export interface ProjectionMonth {
  month: MonthKey
  allocations: Allocation[]
  balances: Record<string, Pence>
}

export interface GoalCompletion {
  goalId: string
  completesOn: MonthKey
  monthsFromStart: number
}

export interface DeadlineMiss {
  goalId: string
  targetDate: MonthKey
  /** Null when the goal never completes inside the simulated horizon. */
  completesOn: MonthKey | null
  /** Null when the goal never completes inside the simulated horizon. */
  missedByMonths: number | null
}

export interface RouteResult {
  routeId: RouteId
  /** False when dated goals need more per month than the surplus provides. */
  feasible: boolean
  /**
   * Monthly gap between what the dated goals need and the surplus available,
   * measured at the first month the plan breaks.
   */
  shortfallPerMonth: Pence
  firstMonthAllocations: Allocation[]
  projection: ProjectionMonth[]
  completions: GoalCompletion[]
  deadlineMisses: DeadlineMiss[]
  /** Null when the goals do not all clear inside the horizon. */
  monthsToClearAll: number | null
}

export interface SimulateOptions {
  startMonth: MonthKey
  /** Horizon. Stops runaway simulation when a goal is unreachable. */
  maxMonths?: number
  /** Cap on stored projection rows. Simulation continues past this. */
  projectionLimit?: number
}

const DEFAULT_MAX_MONTHS = 600
const DEFAULT_PROJECTION_LIMIT = 120

interface Candidate {
  id: string
  /** Most this goal can still absorb. */
  cap: Pence
  weight: number
}

/**
 * Hand out `budget` across candidates in proportion to weight, never exceeding
 * a candidate's cap, and never losing a penny to rounding. Overflow from a
 * capped candidate is redistributed to the rest in a further pass.
 */
function distribute(budget: Pence, candidates: Candidate[]): Map<string, Pence> {
  const out = new Map<string, Pence>()
  let remaining = budget
  let pool = candidates.filter((c) => c.cap > 0 && c.weight > 0)
  let guard = 0

  while (remaining > 0 && pool.length > 0 && guard++ < 1000) {
    const totalWeight = pool.reduce((sum, c) => sum + c.weight, 0)
    if (totalWeight <= 0) break

    let allocatedThisPass = 0

    for (const candidate of pool) {
      const already = out.get(candidate.id) ?? 0
      const room = candidate.cap - already
      if (room <= 0) continue

      const budgetLeft = remaining - allocatedThisPass
      if (budgetLeft <= 0) break

      // Give at least a penny so tiny remainders still make progress.
      const share = Math.max(1, Math.floor((remaining * candidate.weight) / totalWeight))
      const give = Math.min(share, room, budgetLeft)
      if (give <= 0) continue

      out.set(candidate.id, already + give)
      allocatedThisPass += give
    }

    if (allocatedThisPass === 0) break
    remaining -= allocatedThisPass
    pool = pool.filter((c) => (out.get(c.id) ?? 0) < c.cap)
  }

  return out
}

/** Which goals the leftover budget goes to, and in what proportion. */
function leftoverCandidates(routeId: RouteId, open: Goal[], remainingNeed: Map<string, Pence>) {
  const withNeed = open.filter((g) => (remainingNeed.get(g.id) ?? 0) > 0)
  if (withNeed.length === 0) return []

  const toCandidate = (g: Goal): Candidate => ({
    id: g.id,
    cap: remainingNeed.get(g.id) ?? 0,
    weight: 1,
  })

  switch (routeId) {
    case 'balanced':
      // Everything creeps forward together, in proportion to priority.
      return withNeed.map((g) => ({
        id: g.id,
        cap: remainingNeed.get(g.id) ?? 0,
        weight: Math.max(1, g.priority),
      }))

    case 'deadline_first': {
      // Nearest deadline takes everything. With no dated goals left, this
      // degrades to snowball rather than stalling.
      const dated = withNeed.filter((g) => g.targetDate !== undefined)
      if (dated.length > 0) {
        const nearest = dated.reduce((best, g) =>
          compareMonths(g.targetDate as MonthKey, best.targetDate as MonthKey) < 0 ? g : best,
        )
        return [toCandidate(nearest)]
      }
      return [toCandidate(cheapestFirst(withNeed, remainingNeed))]
    }

    case 'snowball':
      // Everything into the cheapest remaining goal, then roll over.
      return [toCandidate(cheapestFirst(withNeed, remainingNeed))]
  }
}

function cheapestFirst(goals: Goal[], remainingNeed: Map<string, Pence>): Goal {
  return goals.reduce((best, g) => {
    const a = remainingNeed.get(g.id) ?? 0
    const b = remainingNeed.get(best.id) ?? 0
    if (a !== b) return a < b ? g : best
    if (g.priority !== best.priority) return g.priority > best.priority ? g : best
    return g.id < best.id ? g : best
  })
}

export function simulateRoute(
  goals: Goal[],
  monthlySurplus: Pence,
  routeId: RouteId,
  options: SimulateOptions,
): RouteResult {
  const maxMonths = options.maxMonths ?? DEFAULT_MAX_MONTHS
  const projectionLimit = options.projectionLimit ?? DEFAULT_PROJECTION_LIMIT
  const surplus = Math.max(0, Math.round(monthlySurplus))

  const balances = new Map<string, Pence>()
  const completions: GoalCompletion[] = []
  const completed = new Set<string>()
  const projection: ProjectionMonth[] = []

  for (const goal of goals) {
    const saved = Math.min(Math.max(0, goal.saved), goal.targetCost)
    balances.set(goal.id, saved)
    if (saved >= goal.targetCost) {
      completed.add(goal.id)
      completions.push({ goalId: goal.id, completesOn: options.startMonth, monthsFromStart: 0 })
    }
  }

  let feasible = true
  let shortfallPerMonth = 0
  let monthsToClearAll: number | null = completed.size === goals.length ? 0 : null
  let firstMonthAllocations: Allocation[] = []

  for (let m = 0; m < maxMonths && completed.size < goals.length; m++) {
    const month = addMonths(options.startMonth, m)

    // A goal is fundable only once its prerequisites are done.
    const open = goals.filter(
      (g) => !completed.has(g.id) && (g.prerequisiteGoalIds ?? []).every((id) => completed.has(id)),
    )

    // Nothing fundable but goals outstanding: a prerequisite cycle or an
    // unsatisfiable dependency. Stop rather than spin.
    if (open.length === 0) break

    const remainingNeed = new Map<string, Pence>(
      open.map((g) => [g.id, g.targetCost - (balances.get(g.id) ?? 0)]),
    )

    const allocated = new Map<string, Pence>()
    let budget = surplus

    // 1. Reserve what the dated goals need to land on time.
    const reservations: Candidate[] = []
    for (const goal of open) {
      if (goal.targetDate === undefined) continue

      const need = remainingNeed.get(goal.id) ?? 0
      if (need <= 0) continue

      // A deadline in the current month means it must all land now.
      const monthsLeft = monthsBetween(month, goal.targetDate)
      const payments = Math.max(1, monthsLeft + 1)
      // Spread the outstanding need evenly over the months still available.
      reservations.push({
        id: goal.id,
        cap: Math.min(need, Math.ceil(need / payments)),
        weight: 1,
      })
    }

    const totalReserved = reservations.reduce((sum, r) => sum + r.cap, 0)

    if (totalReserved > budget) {
      // The deadlines cannot all be met. Say so, and scale back proportionally
      // rather than silently producing a plan that misses.
      feasible = false
      // Record the gap at the point the plan FIRST breaks. Taking the max
      // across all months instead would report a number that grows as the
      // deadline nears and the goal falls further behind, which is not a
      // figure anyone can act on.
      if (shortfallPerMonth === 0) shortfallPerMonth = totalReserved - budget

      const scaled = distribute(
        budget,
        reservations.map((r) => ({ id: r.id, cap: r.cap, weight: r.cap })),
      )
      for (const [id, amount] of scaled) allocated.set(id, amount)
      budget = 0
    } else {
      for (const reservation of reservations) {
        allocated.set(reservation.id, reservation.cap)
        budget -= reservation.cap
      }
    }

    // 2. Route the leftover according to the strategy.
    if (budget > 0) {
      const stillNeeded = new Map<string, Pence>()
      for (const goal of open) {
        const need = (remainingNeed.get(goal.id) ?? 0) - (allocated.get(goal.id) ?? 0)
        stillNeeded.set(goal.id, Math.max(0, need))
      }

      let guard = 0
      while (budget > 0 && guard++ < 100) {
        const candidates = leftoverCandidates(routeId, open, stillNeeded)
        if (candidates.length === 0) break

        const handed = distribute(budget, candidates)
        if (handed.size === 0) break

        let spent = 0
        for (const [id, amount] of handed) {
          allocated.set(id, (allocated.get(id) ?? 0) + amount)
          stillNeeded.set(id, (stillNeeded.get(id) ?? 0) - amount)
          spent += amount
        }

        if (spent === 0) break
        budget -= spent
      }
    }

    // 3. Apply, and record anything that completed this month.
    const monthAllocations: Allocation[] = []
    for (const [goalId, amount] of allocated) {
      if (amount <= 0) continue

      const goal = goals.find((g) => g.id === goalId)
      if (!goal) continue

      const next = Math.min(goal.targetCost, (balances.get(goalId) ?? 0) + amount)
      balances.set(goalId, next)
      monthAllocations.push({ goalId, amount })

      if (next >= goal.targetCost && !completed.has(goalId)) {
        completed.add(goalId)
        completions.push({ goalId, completesOn: month, monthsFromStart: m + 1 })
      }
    }

    if (m === 0) firstMonthAllocations = monthAllocations

    if (projection.length < projectionLimit) {
      projection.push({
        month,
        allocations: monthAllocations,
        balances: Object.fromEntries(balances),
      })
    }

    if (completed.size === goals.length) monthsToClearAll = m + 1

    // No surplus and no progress possible: further months change nothing.
    if (surplus === 0) break
  }

  const deadlineMisses: DeadlineMiss[] = []
  for (const goal of goals) {
    if (goal.targetDate === undefined) continue

    const completion = completions.find((c) => c.goalId === goal.id)
    if (!completion) {
      deadlineMisses.push({
        goalId: goal.id,
        targetDate: goal.targetDate,
        completesOn: null,
        missedByMonths: null,
      })
      continue
    }

    const missedBy = monthsBetween(goal.targetDate, completion.completesOn)
    if (missedBy > 0) {
      deadlineMisses.push({
        goalId: goal.id,
        targetDate: goal.targetDate,
        completesOn: completion.completesOn,
        missedByMonths: missedBy,
      })
    }
  }

  if (deadlineMisses.length > 0) feasible = false

  return {
    routeId,
    feasible,
    shortfallPerMonth,
    firstMonthAllocations,
    projection,
    completions,
    deadlineMisses,
    monthsToClearAll,
  }
}
