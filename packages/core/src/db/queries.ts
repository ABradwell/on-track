import type { SupabaseClient } from '@supabase/supabase-js'

import { findCycles } from '../graph/layout'
import { treeToBlueprint, validateBlueprint, type TreeBlueprint } from '../graph/blueprint'
import type { NodeStatus, TreeEdge, TreeNode } from '../graph/types'
import type { Goal } from '../money/allocator'
import type { Expense, ExpenseFrequency } from '../money/surplus'
import type { IncomeInput, MonthKey, Pence, Region } from '../money/types'
import type { Database } from './generated'
import { expenseFromRow, goalFromRow, incomeFromRow, linkGoalPrerequisites } from './mappers'

export type Db = SupabaseClient<Database>

export type TreeVisibility = Database['public']['Enums']['tree_visibility']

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

// ---------------------------------------------------------------------------
// Writes
//
// Every write derives user_id from the caller rather than trusting a client
// value. RLS enforces this too, but a mismatch should fail here with a clear
// message rather than as an opaque policy violation.
// ---------------------------------------------------------------------------

/**
 * Save the user's income, replacing whatever is already active.
 *
 * The schema allows several income sources; the app currently plans against one
 * so this updates the active row in place rather than accumulating history.
 */
export async function saveIncome(db: Db, userId: string, income: IncomeInput): Promise<void> {
  const payload = {
    user_id: userId,
    gross_annual_pence: income.grossAnnual,
    // Stored in basis points to keep floats out of the schema.
    pension_bps: Math.round(income.pensionPct * 10_000),
    pension_scheme: income.pensionScheme,
    student_loan_plan: income.studentLoanPlan,
    has_postgraduate_loan: income.hasPostgraduateLoan,
  }

  const existing = await db
    .from('income_sources')
    .select('id')
    .eq('user_id', userId)
    .eq('is_active', true)
    .limit(1)

  const current = unwrap(existing, 'Failed to check existing income')[0]

  const { error } = current
    ? await db.from('income_sources').update(payload).eq('id', current.id)
    : await db.from('income_sources').insert(payload)

  if (error) throw new Error(`Failed to save income: ${error.message}`)
}

export async function setRegion(db: Db, userId: string, region: Region): Promise<void> {
  const { error } = await db.from('profiles').update({ region }).eq('id', userId)
  if (error) throw new Error(`Failed to save region: ${error.message}`)
}

export interface NewExpense {
  label: string
  amount: Pence
  frequency: ExpenseFrequency
  category?: string
}

export async function createExpense(db: Db, userId: string, expense: NewExpense): Promise<void> {
  const { error } = await db.from('expenses').insert({
    user_id: userId,
    label: expense.label,
    amount_pence: expense.amount,
    frequency: expense.frequency,
    ...(expense.category ? { category: expense.category } : {}),
  })

  if (error) throw new Error(`Failed to add expense: ${error.message}`)
}

/**
 * Deactivate rather than delete.
 *
 * A removed expense should stop affecting the surplus without erasing the
 * record of what was being spent, which past projections were based on.
 */
export async function deactivateExpense(db: Db, expenseId: string): Promise<void> {
  const { error } = await db.from('expenses').update({ is_active: false }).eq('id', expenseId)
  if (error) throw new Error(`Failed to remove expense: ${error.message}`)
}

export interface NewGoal {
  name: string
  targetCost: Pence
  priority: number
  targetMonth?: MonthKey
  kind?: Database['public']['Enums']['goal_kind']
  nodeId?: string
}

export async function createGoal(db: Db, userId: string, goal: NewGoal): Promise<string> {
  const result = await db
    .from('goals')
    .insert({
      user_id: userId,
      name: goal.name,
      target_cost_pence: goal.targetCost,
      priority: goal.priority,
      ...(goal.targetMonth ? { target_month: goal.targetMonth } : {}),
      ...(goal.kind ? { kind: goal.kind } : {}),
      ...(goal.nodeId ? { node_id: goal.nodeId } : {}),
    })
    .select('id')
    .single()

  if (result.error) throw new Error(`Failed to create goal: ${result.error.message}`)
  return result.data.id
}

export async function archiveGoal(db: Db, goalId: string): Promise<void> {
  const { error } = await db.from('goals').update({ status: 'abandoned' }).eq('id', goalId)
  if (error) throw new Error(`Failed to archive goal: ${error.message}`)
}

export async function completeGoal(db: Db, goalId: string): Promise<void> {
  const { error } = await db
    .from('goals')
    .update({ status: 'complete', completed_at: new Date().toISOString() })
    .eq('id', goalId)

  if (error) throw new Error(`Failed to complete goal: ${error.message}`)
}

// ---------------------------------------------------------------------------
// Player state
// ---------------------------------------------------------------------------

export interface PlayerStats {
  earnedXp: number
  nodesCompleted: number
  totalSaved: Pence
  goalsCompleted: number
  goalsCompletedEarly: number
  treesCompleted: number
}

const EMPTY_STATS: PlayerStats = {
  earnedXp: 0,
  nodesCompleted: 0,
  totalSaved: 0,
  goalsCompleted: 0,
  goalsCompletedEarly: 0,
  treesCompleted: 0,
}

/** Everything is derived by the player_stats view, so nothing here can drift. */
export async function fetchPlayerStats(db: Db, userId: string): Promise<PlayerStats> {
  const result = await db.from('player_stats').select('*').eq('user_id', userId).maybeSingle()

  if (result.error) throw new Error(`Failed to load player stats: ${result.error.message}`)
  if (!result.data) return EMPTY_STATS

  return {
    earnedXp: result.data.earned_xp ?? 0,
    nodesCompleted: result.data.nodes_completed ?? 0,
    totalSaved: result.data.total_saved_pence ?? 0,
    goalsCompleted: result.data.goals_completed ?? 0,
    goalsCompletedEarly: result.data.goals_completed_early ?? 0,
    treesCompleted: result.data.trees_completed ?? 0,
  }
}

/** Distinct months with at least one contribution, for the streak calculation. */
export async function fetchContributionMonths(db: Db, userId: string): Promise<MonthKey[]> {
  const result = await db
    .from('contributions')
    .select('occurred_on')
    .eq('user_id', userId)
    .order('occurred_on', { ascending: true })

  const rows = unwrap(result, 'Failed to load contribution history')
  return [...new Set(rows.map((row) => row.occurred_on.slice(0, 7)))]
}

export async function fetchUnlockedAchievements(db: Db, userId: string): Promise<string[]> {
  const result = await db.from('user_achievements').select('achievement_key').eq('user_id', userId)

  return unwrap(result, 'Failed to load achievements').map((row) => row.achievement_key)
}

/**
 * Record newly earned achievements.
 *
 * Ignores conflicts so a race between two devices, or a retry, cannot fail or
 * move the original unlock date.
 */
export async function unlockAchievements(db: Db, userId: string, keys: string[]): Promise<void> {
  if (keys.length === 0) return

  const { error } = await db.from('user_achievements').upsert(
    keys.map((achievement_key) => ({ user_id: userId, achievement_key })),
    { onConflict: 'user_id,achievement_key', ignoreDuplicates: true },
  )

  if (error) throw new Error(`Failed to record achievements: ${error.message}`)
}

// ---------------------------------------------------------------------------
// Tree authoring
// ---------------------------------------------------------------------------

/**
 * Create a tree from a blueprint: a template, or a fork of another tree.
 *
 * The blueprint is validated first. A cycle is only detectable across the whole
 * graph, so catching it here gives one clear message rather than a partial
 * insert followed by a foreign key violation halfway through.
 *
 * Node ids are assigned by the database. The returned rows of a multi-row
 * insert come back in insertion order, which is what maps blueprint keys onto
 * the new ids; the count is checked rather than assumed.
 */
export async function createTreeFromBlueprint(
  db: Db,
  userId: string,
  blueprint: TreeBlueprint,
  options: { forkedFrom?: string; title?: string } = {},
): Promise<string> {
  const problems = validateBlueprint(blueprint)
  if (problems.length > 0) {
    throw new Error(problems.map((p) => p.message).join(' '))
  }

  const treeResult = await db
    .from('trees')
    .insert({
      owner_id: userId,
      title: options.title ?? blueprint.title,
      description: blueprint.description,
      theme_color: blueprint.themeColor,
      ...(options.forkedFrom ? { forked_from: options.forkedFrom } : {}),
    })
    .select('id')
    .single()

  if (treeResult.error) throw new Error(`Failed to create tree: ${treeResult.error.message}`)
  const treeId = treeResult.data.id

  const nodeResult = await db
    .from('nodes')
    .insert(
      blueprint.nodes.map((node) => ({
        tree_id: treeId,
        title: node.title,
        description: node.description,
        tier: node.tier,
        xp_value: node.xpValue,
        ...(node.posX !== undefined ? { pos_x: node.posX } : {}),
        ...(node.posY !== undefined ? { pos_y: node.posY } : {}),
      })),
    )
    .select('id')

  const inserted = unwrap(nodeResult, 'Failed to create skills')
  if (inserted.length !== blueprint.nodes.length) {
    throw new Error(
      `Expected ${blueprint.nodes.length} skills to be created but got ${inserted.length}.`,
    )
  }

  const idByKey = new Map<string, string>()
  blueprint.nodes.forEach((node, index) => {
    idByKey.set(node.key, inserted[index]!.id)
  })

  if (blueprint.edges.length > 0) {
    const { error } = await db.from('node_edges').insert(
      blueprint.edges.map((edge) => ({
        tree_id: treeId,
        from_node: idByKey.get(edge.from) as string,
        to_node: idByKey.get(edge.to) as string,
      })),
    )

    if (error) throw new Error(`Failed to link skills: ${error.message}`)
  }

  return treeId
}

/** Read a stored tree back as a blueprint, so it can be forked. */
export async function fetchTreeBlueprint(db: Db, treeId: string): Promise<TreeBlueprint> {
  const treeResult = await db
    .from('trees')
    .select('title, description, theme_color')
    .eq('id', treeId)
    .single()

  if (treeResult.error) throw new Error(`Failed to load tree: ${treeResult.error.message}`)

  const contents = await fetchTreeContents(db, treeId)

  return treeToBlueprint(
    {
      title: treeResult.data.title,
      description: treeResult.data.description,
      themeColor: treeResult.data.theme_color,
    },
    contents.nodes.map((node) => ({
      id: node.id,
      title: node.title,
      description: node.description,
      tier: 0,
      xpValue: node.xpValue,
      ...(node.posX !== undefined ? { posX: node.posX } : {}),
      ...(node.posY !== undefined ? { posY: node.posY } : {}),
    })),
    contents.edges,
  )
}

export interface NewNode {
  title: string
  description?: string
  xpValue?: number
  posX?: number
  posY?: number
}

export async function createNode(db: Db, treeId: string, node: NewNode): Promise<string> {
  const result = await db
    .from('nodes')
    .insert({
      tree_id: treeId,
      title: node.title,
      ...(node.description ? { description: node.description } : {}),
      ...(node.xpValue !== undefined ? { xp_value: node.xpValue } : {}),
      ...(node.posX !== undefined ? { pos_x: node.posX } : {}),
      ...(node.posY !== undefined ? { pos_y: node.posY } : {}),
    })
    .select('id')
    .single()

  if (result.error) throw new Error(`Failed to add skill: ${result.error.message}`)
  return result.data.id
}

export async function updateNode(db: Db, nodeId: string, changes: Partial<NewNode>): Promise<void> {
  const { error } = await db
    .from('nodes')
    .update({
      ...(changes.title !== undefined ? { title: changes.title } : {}),
      ...(changes.description !== undefined ? { description: changes.description } : {}),
      ...(changes.xpValue !== undefined ? { xp_value: changes.xpValue } : {}),
      ...(changes.posX !== undefined ? { pos_x: changes.posX } : {}),
      ...(changes.posY !== undefined ? { pos_y: changes.posY } : {}),
    })
    .eq('id', nodeId)

  if (error) throw new Error(`Failed to update skill: ${error.message}`)
}

/** Deleting a node cascades to its edges and to anyone's progress on it. */
export async function deleteNode(db: Db, nodeId: string): Promise<void> {
  const { error } = await db.from('nodes').delete().eq('id', nodeId)
  if (error) throw new Error(`Failed to delete skill: ${error.message}`)
}

/**
 * Link one skill to another, refusing anything that would create a loop.
 *
 * The database rejects a node requiring itself, but a longer cycle spans
 * several rows and no constraint can see it, so the whole graph is checked
 * against the proposed edge before writing.
 */
export async function createEdge(
  db: Db,
  treeId: string,
  fromNode: string,
  toNode: string,
): Promise<void> {
  const contents = await fetchTreeContents(db, treeId)
  const proposed = [...contents.edges, { from: fromNode, to: toNode }]
  const cycle = findCycles(contents.nodes, proposed)

  if (cycle.length > 0) {
    const titles = cycle.map((id) => contents.nodes.find((n) => n.id === id)?.title ?? id).sort()
    throw new Error(`That would make these skills require each other: ${titles.join(', ')}.`)
  }

  const { error } = await db
    .from('node_edges')
    .insert({ tree_id: treeId, from_node: fromNode, to_node: toNode })

  if (error) throw new Error(`Failed to link skills: ${error.message}`)
}

export async function deleteEdge(db: Db, fromNode: string, toNode: string): Promise<void> {
  const { error } = await db
    .from('node_edges')
    .delete()
    .eq('from_node', fromNode)
    .eq('to_node', toNode)

  if (error) throw new Error(`Failed to unlink skills: ${error.message}`)
}

export async function updateTree(
  db: Db,
  treeId: string,
  changes: {
    title?: string
    description?: string
    themeColor?: string
    visibility?: TreeVisibility
  },
): Promise<void> {
  const { error } = await db
    .from('trees')
    .update({
      ...(changes.title !== undefined ? { title: changes.title } : {}),
      ...(changes.description !== undefined ? { description: changes.description } : {}),
      ...(changes.themeColor !== undefined ? { theme_color: changes.themeColor } : {}),
      ...(changes.visibility !== undefined ? { visibility: changes.visibility } : {}),
    })
    .eq('id', treeId)

  if (error) throw new Error(`Failed to update tree: ${error.message}`)
}

export async function deleteTree(db: Db, treeId: string): Promise<void> {
  const { error } = await db.from('trees').delete().eq('id', treeId)
  if (error) throw new Error(`Failed to delete tree: ${error.message}`)
}
