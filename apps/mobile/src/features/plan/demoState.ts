import type { Expense, Goal, IncomeInput } from '@on-track/core'

/**
 * Placeholder data for the vertical slice.
 *
 * This stands in for what will come from Supabase once income, expenses and
 * goals are persisted. It exists so the money engine can be seen working on a
 * real device before auth and the database are wired up. Delete this file when
 * the queries land.
 */

export const DEMO_INCOME: IncomeInput = {
  grossAnnual: 5_200_000,
  pensionPct: 0.05,
  pensionScheme: 'salary_sacrifice',
  studentLoanPlan: 'plan_2',
  hasPostgraduateLoan: false,
}

export const DEMO_EXPENSES: Expense[] = [
  { id: 'rent', label: 'Rent', amount: 95_000, frequency: 'monthly' },
  { id: 'bills', label: 'Bills', amount: 18_000, frequency: 'monthly' },
  { id: 'food', label: 'Food', amount: 6_000, frequency: 'weekly' },
  { id: 'subs', label: 'Subscriptions', amount: 4_500, frequency: 'monthly' },
  { id: 'insurance', label: 'Insurance', amount: 24_000, frequency: 'annual' },
]

export const DEMO_GOALS: Goal[] = [
  {
    id: 'soldering-course',
    name: 'Soldering course',
    targetCost: 35_000,
    saved: 12_000,
    priority: 5,
  },
  {
    id: 'jewellery-bench',
    name: 'Jewellery bench',
    targetCost: 120_000,
    saved: 20_000,
    priority: 4,
    prerequisiteGoalIds: ['soldering-course'],
  },
  {
    id: 'holiday',
    name: 'Holiday',
    targetCost: 240_000,
    saved: 45_000,
    priority: 3,
    targetDate: '2027-07',
  },
]
