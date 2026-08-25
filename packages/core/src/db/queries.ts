import type { SupabaseClient } from '@supabase/supabase-js'

import type { NodeStatus, TreeEdge, TreeNode } from '../graph/types'
import type { Goal } from '../money/allocator'
import type { Expense } from '../money/surplus'
import type { IncomeInput, Region } from '../money/types'
import type { Database } from './generated'
import { expenseFromRow, goalFromRow, incomeFromRow, linkGoalPrerequisites } from './mappers'

export type Db = SupabaseClient<Database>

/**
 * Every query here takes the client as an argument rather than importing a
 * singleton, so this module stays platform-free and testable, and so a future
 * web client can reuse it unchanged.
 *
 * Errors are thrown rather than returned. Row Level Security means an
 * unauthorised read comes back as an empty result, not an error, so a thrown
 * error genuinely indicates something broken.
 */

function unwrap<T>(
  result: { data: T | null; error: { message: string } | null },
  context: string,
): T {
  if (result.error) throw new Error(`${context}: ${result.error.message}`)
  if (result.data === null) throw new Error(`${context}: no data returned`)
  return result.data
}

export async function fetchActiveIncome(db: Db, userId: string): Promise<IncomeInput | null> {
  const result = await db
    .from('income_sources')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1)

  const rows = unwrap(result, 'Failed to load income')
  return rows[0] ? incomeFromRow(rows[0]) : null
}

export async function fetchExpenses(db: Db, userId: string): Promise<Expense[]> {
  const result = await db
    .from('expenses')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('amount_pence', { ascending: false })

  return unwrap(result, 'Failed to load expenses').map(expenseFromRow)
}

/**
 * Goals with their saved balances and any prerequisites implied by skill nodes.
 *
 * Balances come from the goal_balances view, which sums the contributions
 * ledger, so the figure can never disagree with the transactions behind it.
 */
export async function fetchGoals(db: Db, userId: string): Promise<Goal[]> {
  const [goalsResult, balancesResult] = await Promise.all([
    db.from('goals').select('*').eq('user_id', userId).eq('status', 'active'),
    db.from('goal_balances').select('*').eq('user_id', userId),
  ])

  const goalRows = unwrap(goalsResult, 'Failed to load goals')
  const balanceRows = unwrap(balancesResult, 'Failed to load goal balances')

  const balanceByGoal = new Map(balanceRows.map((b) => [b.goal_id, b]))
  const withNodes = goalRows.map((row) => goalFromRow(row, balanceByGoal.get(row.id ?? '')))

  // Prerequisite edges only matter for goals actually attached to a node.
  const nodeIds = withNodes.map((g) => g.nodeId).filter((id): id is string => id !== null)
  if (nodeIds.length === 0) return linkGoalPrerequisites(withNodes, [])

  const edgesResult = await db
    .from('node_edges')
    .select('from_node, to_node')
    .in('to_node', nodeIds)

  const edges: TreeEdge[] = unwrap(edgesResult, 'Failed to load node edges').map((row) => ({
    from: row.from_node,
    to: row.to_node,
  }))

  return linkGoalPrerequisites(withNodes, edges)
}

export interface Profile {
  id: string
  displayName: string
  avatarSprite: string
  region: Region
}

export async function fetchProfile(db: Db, userId: string): Promise<Profile | null> {
  const result = await db.from('profiles').select('*').eq('id', userId).maybeSingle()

  if (result.error) throw new Error(`Failed to load profile: ${result.error.message}`)
  if (!result.data) return null

  return {
    id: result.data.id,
    displayName: result.data.display_name,
    avatarSprite: result.data.avatar_sprite,
    region: result.data.region,
  }
}

export interface PlanInputs {
  income: IncomeInput | null
  expenses: Expense[]
  goals: Goal[]
  /** Decides which income tax bands apply. Scotland's differ from the rest. */
  region: Region
}

/** Everything the planning screen needs, in one round trip's worth of latency. */
export async function fetchPlanInputs(db: Db, userId: string): Promise<PlanInputs> {
  const [income, expenses, goals, profile] = await Promise.all([
    fetchActiveIncome(db, userId),
    fetchExpenses(db, userId),
    fetchGoals(db, userId),
    fetchProfile(db, userId),
  ])

  return { income, expenses, goals, region: profile?.region ?? 'rest_of_uk' }
}

export interface TreeSummary {
  id: string
  title: string
  description: string | null
  themeColor: string
}

export async function fetchTrees(db: Db): Promise<TreeSummary[]> {
  // No user filter: RLS already limits this to trees the caller may read,
  // which will include friends' trees once the social layer lands.
  const result = await db.from('trees').select('*').order('created_at', { ascending: true })

  return unwrap(result, 'Failed to load trees').map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    themeColor: row.theme_color,
  }))
}

export interface TreeContents {
  nodes: (TreeNode & { description: string | null; xpValue: number })[]
  edges: TreeEdge[]
}

export async function fetchTreeContents(db: Db, treeId: string): Promise<TreeContents> {
  const [nodesResult, edgesResult] = await Promise.all([
    db.from('nodes').select('*').eq('tree_id', treeId).order('tier', { ascending: true }),
    db.from('node_edges').select('from_node, to_node').eq('tree_id', treeId),
  ])

  const nodes = unwrap(nodesResult, 'Failed to load nodes').map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    xpValue: row.xp_value,
    // Null in the database means "use the computed layout", which the layout
    // expresses as the property being absent.
    ...(row.pos_x !== null ? { posX: row.pos_x } : {}),
    ...(row.pos_y !== null ? { posY: row.pos_y } : {}),
  }))

  const edges = unwrap(edgesResult, 'Failed to load node edges').map((row) => ({
    from: row.from_node,
    to: row.to_node,
  }))

  return { nodes, edges }
}

/**
 * One person's progress through a tree.
 *
 * Nodes with no progress row are absent rather than defaulted here; the caller
 * decides what an untouched node looks like, because that depends on whether
 * its prerequisites are met.
 */
export async function fetchTreeProgress(
  db: Db,
  userId: string,
  nodeIds: string[],
): Promise<Record<string, NodeStatus>> {
  if (nodeIds.length === 0) return {}

  const result = await db
    .from('node_progress')
    .select('node_id, status')
    .eq('user_id', userId)
    .in('node_id', nodeIds)

  const rows = unwrap(result, 'Failed to load tree progress')
  return Object.fromEntries(rows.map((row) => [row.node_id, row.status]))
}

export async function setNodeStatus(
  db: Db,
  userId: string,
  nodeId: string,
  status: NodeStatus,
): Promise<void> {
  const now = new Date().toISOString()

  const { error } = await db.from('node_progress').upsert(
    {
      user_id: userId,
      node_id: nodeId,
      status,
      ...(status === 'in_progress' ? { started_at: now } : {}),
      ...(status === 'complete' ? { completed_at: now } : {}),
    },
    { onConflict: 'user_id,node_id' },
  )

  if (error) throw new Error(`Failed to update node progress: ${error.message}`)
}

export async function addContribution(
  db: Db,
  userId: string,
  goalId: string,
  amountPence: number,
  note?: string,
): Promise<void> {
  const { error } = await db.from('contributions').insert({
    user_id: userId,
    goal_id: goalId,
    amount_pence: amountPence,
    ...(note ? { note } : {}),
  })

  if (error) throw new Error(`Failed to record contribution: ${error.message}`)
}
