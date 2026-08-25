import { describe, expect, it } from 'vitest'

import type { Goal } from './allocator'
import { buildPlan, whatIf, type PlanInput } from './plan'
import type { Expense } from './surplus'
import { restOfUk } from './tax/2026-27'
import type { IncomeInput } from './types'

const income: IncomeInput = {
  grossAnnual: 5_200_000,
  pensionPct: 0.05,
  pensionScheme: 'salary_sacrifice',
  studentLoanPlan: 'none',
  hasPostgraduateLoan: false,
}

const expenses: Expense[] = [
  { id: 'rent', label: 'Rent', amount: 95_000, frequency: 'monthly' },
  { id: 'food', label: 'Food', amount: 6_000, frequency: 'weekly' },
]

const goals: Goal[] = [
  { id: 'bench', name: 'Bench', targetCost: 120_000, saved: 20_000, priority: 4 },
  { id: 'holiday', name: 'Holiday', targetCost: 240_000, saved: 0, priority: 3 },
]

const base: PlanInput = { income, expenses, goals, config: restOfUk, startMonth: '2026-08' }

describe('buildPlan', () => {
  it('chains gross pay through to a recommended route', () => {
    const plan = buildPlan(base)

    expect(plan.netPay.grossAnnual).toBe(5_200_000)
    expect(plan.monthlySurplus).toBe(plan.netPay.netMonthly - plan.monthlyOutgoings)
    expect(plan.comparison.routes.length).toBeGreaterThan(0)
    expect(plan.recommended?.routeId).toBe(plan.comparison.recommended)
  })

  it('normalises weekly outgoings into the surplus', () => {
    const withoutFood = buildPlan({ ...base, expenses: [expenses[0]!] })
    const plan = buildPlan(base)

    // £60/week is £260/month, not £240.
    expect(withoutFood.monthlySurplus - plan.monthlySurplus).toBe(26_000)
  })

  it('is deterministic for the same inputs', () => {
    expect(JSON.stringify(buildPlan(base))).toBe(JSON.stringify(buildPlan(base)))
  })
})

describe('whatIf', () => {
  it('reports what a raise actually changes', () => {
    const { diffs } = whatIf(base, {
      income: { ...income, grossAnnual: 5_600_000 },
    })

    const takeHome = diffs.find((d) => d.label === 'Take-home')
    const tax = diffs.find((d) => d.label === 'Income tax')

    expect(takeHome?.change).toBeGreaterThan(0)
    // A raise increases tax too, which is the point of showing the breakdown.
    expect(tax?.change).toBeGreaterThan(0)
  })

  it('shows a pension increase costing take-home but saving tax and NI', () => {
    const { diffs } = whatIf(base, {
      income: { ...income, pensionPct: 0.08 },
    })

    expect(diffs.find((d) => d.label === 'Take-home')?.change).toBeLessThan(0)
    expect(diffs.find((d) => d.label === 'Income tax')?.change).toBeLessThan(0)
    // Salary sacrifice reduces NI as well, which net pay arrangements do not.
    expect(diffs.find((d) => d.label === 'National Insurance')?.change).toBeLessThan(0)
    expect(diffs.find((d) => d.label === 'Pension')?.change).toBeGreaterThan(0)
  })

  it('shows cutting an expense flowing straight to surplus', () => {
    const { diffs } = whatIf(base, { expenses: [expenses[0]!] })

    expect(diffs.find((d) => d.label === 'Monthly surplus')?.change).toBe(26_000)
    // Cutting spending does not change the payslip.
    expect(diffs.find((d) => d.label === 'Take-home')).toBeUndefined()
  })

  it('reports nothing changed when nothing changed', () => {
    expect(whatIf(base, {}).diffs).toEqual([])
  })
})
