import {
  ROUTE_IDS,
  ROUTE_LABELS,
  type Goal,
  type RouteId,
  type RouteResult,
  type SimulateOptions,
  simulateRoute,
} from './allocator.js'
import type { Pence } from './types.js'

export interface RouteComparison {
  routes: RouteResult[]
  recommended: RouteId
  /** The route the rationale compares against. Null when only one route exists. */
  runnerUp: RouteId | null
  /** One or two sentences explaining the recommendation in plain English. */
  rationale: string
}

const HORIZON = Number.MAX_SAFE_INTEGER

function firstCompletionMonth(result: RouteResult): number {
  const months = result.completions
    .filter((c) => c.monthsFromStart > 0)
    .map((c) => c.monthsFromStart)

  return months.length > 0 ? Math.min(...months) : HORIZON
}

/**
 * Rank routes. Meeting commitments comes first, then finishing sooner, and
 * an early first win breaks ties because that is what keeps someone going.
 */
function rank(a: RouteResult, b: RouteResult): number {
  if (a.feasible !== b.feasible) return a.feasible ? -1 : 1
  if (a.deadlineMisses.length !== b.deadlineMisses.length) {
    return a.deadlineMisses.length - b.deadlineMisses.length
  }
  if (a.shortfallPerMonth !== b.shortfallPerMonth) {
    return a.shortfallPerMonth - b.shortfallPerMonth
  }

  const aClear = a.monthsToClearAll ?? HORIZON
  const bClear = b.monthsToClearAll ?? HORIZON
  if (aClear !== bClear) return aClear - bClear

  const aFirst = firstCompletionMonth(a)
  const bFirst = firstCompletionMonth(b)
  if (aFirst !== bFirst) return aFirst - bFirst

  // Stable, and in a sensible order: when two routes are genuinely equivalent
  // the earlier-listed one wins rather than whichever sorts first by name.
  return ROUTE_IDS.indexOf(a.routeId) - ROUTE_IDS.indexOf(b.routeId)
}

function months(count: number): string {
  return count === 1 ? '1 month' : `${count} months`
}

function pounds(pence: Pence): string {
  return `£${(pence / 100).toLocaleString('en-GB', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

interface Delta {
  name: string
  months: number
}

function buildRationale(goals: Goal[], best: RouteResult, runnerUp: RouteResult | null): string {
  const nameOf = (goalId: string) => goals.find((g) => g.id === goalId)?.name ?? goalId

  if (!best.feasible) {
    const never = best.deadlineMisses.filter((m) => m.completesOn === null)
    const late = best.deadlineMisses.filter((m) => m.missedByMonths !== null)

    if (best.shortfallPerMonth > 0) {
      return `No route meets every deadline. You are ${pounds(best.shortfallPerMonth)} a month short of what the dated goals need.`
    }
    if (never.length > 0) {
      return `${nameOf(never[0]!.goalId)} cannot be reached with the current surplus. Raise the surplus, cut the target, or drop the deadline.`
    }
    if (late.length > 0) {
      const worst = late.reduce((w, m) =>
        (m.missedByMonths ?? 0) > (w.missedByMonths ?? 0) ? m : w,
      )
      return `${ROUTE_LABELS[best.routeId]} is the closest fit, but ${nameOf(worst.goalId)} still lands ${months(worst.missedByMonths ?? 0)} late.`
    }
    return `No route meets every deadline.`
  }

  if (!runnerUp) {
    return `${ROUTE_LABELS[best.routeId]} clears everything in ${months(best.monthsToClearAll ?? 0)}.`
  }

  const sooner: Delta[] = []
  const later: Delta[] = []

  for (const completion of best.completions) {
    if (completion.monthsFromStart === 0) continue

    const other = runnerUp.completions.find((c) => c.goalId === completion.goalId)
    if (!other) continue

    const diff = other.monthsFromStart - completion.monthsFromStart
    if (diff > 0) sooner.push({ name: nameOf(completion.goalId), months: diff })
    if (diff < 0) later.push({ name: nameOf(completion.goalId), months: -diff })
  }

  sooner.sort((a, b) => b.months - a.months)
  later.sort((a, b) => b.months - a.months)

  const label = ROUTE_LABELS[best.routeId]
  const against = ROUTE_LABELS[runnerUp.routeId].toLowerCase()

  if (sooner.length === 0 && later.length === 0) {
    return `${label} and ${against} land everything on the same dates, so either works.`
  }

  if (sooner.length > 0 && later.length > 0) {
    return `${label} finishes ${sooner[0]!.name} ${months(sooner[0]!.months)} sooner than ${against}, but pushes ${later[0]!.name} back by ${months(later[0]!.months)}.`
  }

  if (sooner.length > 0) {
    return `${label} finishes ${sooner[0]!.name} ${months(sooner[0]!.months)} sooner than ${against}, with nothing else delayed.`
  }

  return `${label} keeps every deadline, though ${later[0]!.name} lands ${months(later[0]!.months)} later than under ${against}.`
}

/**
 * Simulate every route and recommend one.
 *
 * The rationale is the part that actually gets read, so it is generated from
 * the real differences between the top two routes rather than from a template.
 */
export function compareRoutes(
  goals: Goal[],
  monthlySurplus: Pence,
  options: SimulateOptions,
): RouteComparison {
  // "Deadline first" is meaningless with nothing dated, and behaves identically
  // to snowball in that case. Leave it out rather than offering a route whose
  // name describes something the user has not set.
  const hasDeadlines = goals.some((g) => g.targetDate !== undefined)
  const applicable = hasDeadlines ? ROUTE_IDS : ROUTE_IDS.filter((r) => r !== 'deadline_first')

  const routes = applicable.map((routeId) => simulateRoute(goals, monthlySurplus, routeId, options))

  const ordered = [...routes].sort(rank)
  const best = ordered[0]!
  const runnerUp = ordered[1] ?? null

  return {
    routes,
    recommended: best.routeId,
    runnerUp: runnerUp?.routeId ?? null,
    rationale: buildRationale(goals, best, runnerUp),
  }
}
