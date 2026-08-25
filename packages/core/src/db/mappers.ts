import type { Goal } from '../money/allocator'
import type { Expense } from '../money/surplus'
import type { IncomeInput } from '../money/types'
import type { TreeEdge } from '../graph/types'
import type { Database } from './generated'

type Tables = Database['public']['Tables']
type IncomeRow = Tables['income_sources']['Row']
type ExpenseRow = Tables['expenses']['Row']
type GoalRow = Tables['goals']['Row']
type BalanceRow = Database['public']['Views']['goal_balances']['Row']

/**
 * Translation between database rows and the domain types the engine works in.
 *
 * Kept as pure functions so the mapping is testable without a database, and so
 * the engine never has to know a row shape.
 */

/**
 * Pension is stored in basis points to avoid a float in the schema; the engine
 * works in fractions. 500 bps is 5%, which is 0.05.
 */
export function incomeFromRow(row: IncomeRow): IncomeInput {
  return {
    grossAnnual: row.gross_annual_pence,
    pensionPct: row.pension_bps / 10_000,
    pensionScheme: row.pension_scheme,
    studentLoanPlan: row.student_loan_plan,
    hasPostgraduateLoan: row.has_postgraduate_loan,
  }
}

export function expenseFromRow(row: ExpenseRow): Expense {
  return {
    id: row.id,
    label: row.label,
    amount: row.amount_pence,
    frequency: row.frequency,
    isActive: row.is_active,
  }
}

/** A goal carries its node link so prerequisites can be resolved afterwards. */
export interface GoalWithNode extends Goal {
  nodeId: string | null
}

export function goalFromRow(row: GoalRow, balance: BalanceRow | undefined): GoalWithNode {
  return {
    id: row.id,
    name: row.name,
    targetCost: row.target_cost_pence,
    // Falls back to zero rather than guessing: a goal with no contributions
    // has no row in the balances view under some join orders.
    saved: balance?.saved_pence ?? 0,
    priority: row.priority,
    nodeId: row.node_id,
    ...(row.target_month ? { targetDate: row.target_month } : {}),
  }
}

/**
 * Give each goal the prerequisites implied by its skill node.
 *
 * A goal attached to "stone setting" cannot sensibly be funded before the goal
 * attached to "soldering" is done, so the allocator should not schedule it.
 * Only prerequisite nodes that themselves have a goal produce a link — an
 * unfunded prerequisite skill is not a spending dependency.
 */
export function linkGoalPrerequisites(goals: GoalWithNode[], edges: TreeEdge[]): Goal[] {
  const goalIdByNode = new Map<string, string>()
  for (const goal of goals) {
    if (goal.nodeId) goalIdByNode.set(goal.nodeId, goal.id)
  }

  return goals.map(({ nodeId, ...goal }) => {
    if (!nodeId) return goal

    const prerequisiteGoalIds = edges
      .filter((edge) => edge.to === nodeId)
      .map((edge) => goalIdByNode.get(edge.from))
      .filter((id): id is string => id !== undefined && id !== goal.id)

    return prerequisiteGoalIds.length > 0 ? { ...goal, prerequisiteGoalIds } : goal
  })
}
