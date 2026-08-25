import type { Goal, RouteResult } from './allocator'
import { compareRoutes, type RouteComparison } from './routes'
import { monthlySurplus, type Expense } from './surplus'
import { computeNetPay } from './computeNetPay'
import type { IncomeInput, MonthKey, NetPayBreakdown, Pence, TaxYearConfig } from './types'

export interface PlanInput {
  income: IncomeInput
  expenses: Expense[]
  goals: Goal[]
  config: TaxYearConfig
  /** Passed in rather than read from a clock, so a plan is reproducible. */
  startMonth: MonthKey
}

export interface Plan {
  netPay: NetPayBreakdown
  monthlyOutgoings: Pence
  monthlySurplus: Pence
  comparison: RouteComparison
  /** The full result for the recommended route, for per-goal detail. */
  recommended: RouteResult | undefined
}

/**
 * The whole chain in one call: gross pay to take-home, take-home to surplus,
 * surplus to a recommended route.
 *
 * Composing it here rather than in a screen means the what-if comparison can
 * run the same pipeline against modified inputs and diff the results, and means
 * the composition itself is unit-testable.
 */
export function buildPlan(input: PlanInput): Plan {
  const netPay = computeNetPay(input.income, input.config)
  const surplus = monthlySurplus(netPay.netMonthly, input.expenses)
  const comparison = compareRoutes(input.goals, surplus, { startMonth: input.startMonth })

  return {
    netPay,
    monthlyOutgoings: netPay.netMonthly - surplus,
    monthlySurplus: surplus,
    comparison,
    recommended: comparison.routes.find((route) => route.routeId === comparison.recommended),
  }
}

export interface WhatIfDiff {
  label: string
  before: Pence
  after: Pence
  change: Pence
}

/**
 * Re-run the plan against a changed input and report what moved.
 *
 * This is what pays for modelling tax properly rather than asking for a
 * take-home figure: "what does a £4k raise actually do", "what if I put another
 * 3% into pension", "what if we cut £60 a month of subscriptions".
 */
export function whatIf(
  base: PlanInput,
  changes: Partial<Pick<PlanInput, 'income' | 'expenses' | 'goals'>>,
): { plan: Plan; diffs: WhatIfDiff[] } {
  const before = buildPlan(base)
  const after = buildPlan({ ...base, ...changes })

  const diff = (label: string, a: Pence, b: Pence): WhatIfDiff => ({
    label,
    before: a,
    after: b,
    change: b - a,
  })

  const diffs = [
    diff('Take-home', before.netPay.netMonthly, after.netPay.netMonthly),
    diff('Monthly surplus', before.monthlySurplus, after.monthlySurplus),
    diff('Income tax', before.netPay.incomeTax, after.netPay.incomeTax),
    diff('National Insurance', before.netPay.nationalInsurance, after.netPay.nationalInsurance),
    diff('Pension', before.netPay.pensionContribution, after.netPay.pensionContribution),
  ].filter((d) => d.change !== 0)

  return { plan: after, diffs }
}
