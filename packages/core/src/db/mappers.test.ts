import { describe, expect, it } from 'vitest'

import type { TreeEdge } from '../graph/types'
import type { Database } from './generated'
import {
  expenseFromRow,
  goalFromRow,
  incomeFromRow,
  linkGoalPrerequisites,
  type GoalWithNode,
} from './mappers'

type Tables = Database['public']['Tables']

const incomeRow = (over: Partial<Tables['income_sources']['Row']> = {}) => ({
  id: 'income-1',
  user_id: 'user-1',
  label: 'Salary',
  gross_annual_pence: 5_200_000,
  pension_bps: 500,
  pension_scheme: 'salary_sacrifice' as const,
  student_loan_plan: 'plan_2' as const,
  has_postgraduate_loan: false,
  tax_year: '2026-27',
  is_active: true,
  created_at: '2026-08-01T00:00:00Z',
  updated_at: '2026-08-01T00:00:00Z',
  ...over,
})

const goalRow = (over: Partial<Tables['goals']['Row']> = {}) => ({
  id: 'goal-1',
  user_id: 'user-1',
  name: 'Jewellery bench',
  description: null,
  target_cost_pence: 120_000,
  priority: 4,
  target_month: null,
  kind: 'purchase' as const,
  node_id: null,
  status: 'active' as const,
  completed_at: null,
  created_at: '2026-08-01T00:00:00Z',
  updated_at: '2026-08-01T00:00:00Z',
  ...over,
})

const goal = (over: Partial<GoalWithNode> & Pick<GoalWithNode, 'id'>): GoalWithNode => ({
  name: over.id,
  targetCost: 100_000,
  saved: 0,
  priority: 3,
  nodeId: null,
  ...over,
})

describe('incomeFromRow', () => {
  it('converts pension basis points to a fraction', () => {
    // 500 bps is 5%, which the engine wants as 0.05.
    expect(incomeFromRow(incomeRow({ pension_bps: 500 })).pensionPct).toBe(0.05)
    expect(incomeFromRow(incomeRow({ pension_bps: 0 })).pensionPct).toBe(0)
    expect(incomeFromRow(incomeRow({ pension_bps: 10_000 })).pensionPct).toBe(1)
  })

  it('carries the scheme and loan plan through unchanged', () => {
    const income = incomeFromRow(incomeRow({ pension_scheme: 'relief_at_source' }))

    expect(income.pensionScheme).toBe('relief_at_source')
    expect(income.studentLoanPlan).toBe('plan_2')
    expect(income.grossAnnual).toBe(5_200_000)
  })
})

describe('expenseFromRow', () => {
  it('maps the row onto the engine shape', () => {
    const expense = expenseFromRow({
      id: 'exp-1',
      user_id: 'user-1',
      label: 'Rent',
      amount_pence: 95_000,
      frequency: 'monthly',
      category: null,
      is_active: true,
      created_at: '2026-08-01T00:00:00Z',
      updated_at: '2026-08-01T00:00:00Z',
    })

    expect(expense).toEqual({
      id: 'exp-1',
      label: 'Rent',
      amount: 95_000,
      frequency: 'monthly',
      isActive: true,
    })
  })
})

describe('goalFromRow', () => {
  it('takes the saved amount from the balances view', () => {
    const mapped = goalFromRow(goalRow(), {
      goal_id: 'goal-1',
      user_id: 'user-1',
      target_cost_pence: 120_000,
      saved_pence: 35_000,
      remaining_pence: 85_000,
    })

    expect(mapped.saved).toBe(35_000)
  })

  it('treats a goal with no balance row as nothing saved', () => {
    expect(goalFromRow(goalRow(), undefined).saved).toBe(0)
  })

  it('omits targetDate entirely when the goal has no deadline', () => {
    const mapped = goalFromRow(goalRow({ target_month: null }), undefined)

    expect('targetDate' in mapped).toBe(false)
  })

  it('carries a deadline through when there is one', () => {
    const mapped = goalFromRow(goalRow({ target_month: '2027-07' }), undefined)

    expect(mapped.targetDate).toBe('2027-07')
  })
})

describe('linkGoalPrerequisites', () => {
  const edges: TreeEdge[] = [
    { from: 'node-solder', to: 'node-setting' },
    { from: 'node-safety', to: 'node-solder' },
  ]

  it('leaves a goal with no skill node untouched', () => {
    const [result] = linkGoalPrerequisites([goal({ id: 'holiday' })], edges)

    expect(result).not.toHaveProperty('prerequisiteGoalIds')
    expect(result).not.toHaveProperty('nodeId')
  })

  it('links a goal to the goal on its prerequisite node', () => {
    const goals = [
      goal({ id: 'solder-course', nodeId: 'node-solder' }),
      goal({ id: 'setting-kit', nodeId: 'node-setting' }),
    ]

    const linked = linkGoalPrerequisites(goals, edges)
    const settingKit = linked.find((g) => g.id === 'setting-kit')

    expect(settingKit?.prerequisiteGoalIds).toEqual(['solder-course'])
  })

  it('ignores a prerequisite node that has no goal of its own', () => {
    // node-safety is a prerequisite of node-solder, but nobody is saving for
    // it, so it is not a spending dependency.
    const goals = [goal({ id: 'solder-course', nodeId: 'node-solder' })]

    const [linked] = linkGoalPrerequisites(goals, edges)
    expect(linked).not.toHaveProperty('prerequisiteGoalIds')
  })

  it('never makes a goal its own prerequisite', () => {
    const goals = [goal({ id: 'loop', nodeId: 'node-a' })]
    const selfEdge: TreeEdge[] = [{ from: 'node-a', to: 'node-a' }]

    const [linked] = linkGoalPrerequisites(goals, selfEdge)
    expect(linked).not.toHaveProperty('prerequisiteGoalIds')
  })

  it('strips the node link from the returned goals', () => {
    const linked = linkGoalPrerequisites([goal({ id: 'a', nodeId: 'node-a' })], [])

    expect(linked[0]).not.toHaveProperty('nodeId')
  })
})
