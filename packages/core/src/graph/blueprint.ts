import { findCycles } from './layout'
import type { TreeEdge, TreeKind, TreeNode } from './types'

/**
 * A tree's structure, independent of any database identity.
 *
 * Nodes are addressed by a `key` that is stable only within the blueprint, so
 * the same structure can be instantiated repeatedly — as a template, or as a
 * fork of someone else's tree — without any two copies sharing an id.
 */
export interface BlueprintNode {
  key: string
  title: string
  description: string | null
  tier: number
  xpValue: number
  /**
   * What this costs, in pence. An estimate carried by the template, not a
   * commitment — the commitment is a goal. Absent means it costs nothing.
   */
  costPence?: number
  posX?: number
  posY?: number
}

export interface BlueprintEdge {
  /** Prerequisite, by node key. */
  from: string
  /** Node it unlocks, by node key. */
  to: string
}

export interface TreeBlueprint {
  title: string
  description: string | null
  themeColor: string
  /** Defaults to a skill tree, so every existing template stays valid. */
  kind?: TreeKind
  nodes: BlueprintNode[]
  edges: BlueprintEdge[]
}

export interface BlueprintProblem {
  kind: 'duplicate_key' | 'dangling_edge' | 'self_loop' | 'cycle' | 'empty' | 'invalid_cost'
  message: string
  keys: string[]
}

/**
 * Check a blueprint before it is written.
 *
 * The database enforces some of this — a node cannot require itself, and edges
 * are foreign keys — but a cycle is only detectable across the whole graph, and
 * catching all of it here means one clear message instead of a partial insert
 * followed by a constraint violation.
 */
export function validateBlueprint(blueprint: TreeBlueprint): BlueprintProblem[] {
  const problems: BlueprintProblem[] = []

  if (blueprint.nodes.length === 0) {
    problems.push({ kind: 'empty', message: 'A tree needs at least one skill.', keys: [] })
    return problems
  }

  const seen = new Set<string>()
  const duplicates = new Set<string>()
  for (const node of blueprint.nodes) {
    if (seen.has(node.key)) duplicates.add(node.key)
    seen.add(node.key)
  }

  if (duplicates.size > 0) {
    problems.push({
      kind: 'duplicate_key',
      message: `Two skills share the same key: ${[...duplicates].sort().join(', ')}.`,
      keys: [...duplicates].sort(),
    })
  }

  // Money is pence, and the database will reject anything else. Catching it
  // here keeps the failure a sentence rather than a constraint violation
  // halfway through inserting a thirteen-node list.
  const badCosts = blueprint.nodes
    .filter((n) => n.costPence !== undefined && !isValidCost(n.costPence))
    .map((n) => n.key)

  if (badCosts.length > 0) {
    problems.push({
      kind: 'invalid_cost',
      message: `A cost must be a whole number of pence above zero: ${badCosts.sort().join(', ')}.`,
      keys: badCosts.sort(),
    })
  }

  const dangling = new Set<string>()
  const selfLoops = new Set<string>()
  for (const edge of blueprint.edges) {
    if (!seen.has(edge.from)) dangling.add(edge.from)
    if (!seen.has(edge.to)) dangling.add(edge.to)
    if (edge.from === edge.to) selfLoops.add(edge.from)
  }

  if (dangling.size > 0) {
    problems.push({
      kind: 'dangling_edge',
      message: `A link points at a skill that does not exist: ${[...dangling].sort().join(', ')}.`,
      keys: [...dangling].sort(),
    })
  }

  if (selfLoops.size > 0) {
    problems.push({
      kind: 'self_loop',
      message: `A skill cannot require itself: ${[...selfLoops].sort().join(', ')}.`,
      keys: [...selfLoops].sort(),
    })
  }

  // Only worth checking once the edges are known to be sound; findCycles on a
  // graph with dangling references would report confusing keys.
  if (dangling.size === 0 && selfLoops.size === 0) {
    const nodes: TreeNode[] = blueprint.nodes.map((n) => ({ id: n.key, title: n.title }))
    const edges: TreeEdge[] = blueprint.edges.map((e) => ({ from: e.from, to: e.to }))
    const cycle = findCycles(nodes, edges)

    if (cycle.length > 0) {
      problems.push({
        kind: 'cycle',
        message: `These skills require each other in a loop: ${cycle.sort().join(', ')}.`,
        keys: cycle.sort(),
      })
    }
  }

  return problems
}

function isValidCost(cost: number): boolean {
  return Number.isInteger(cost) && cost > 0
}

export interface StoredNode {
  id: string
  title: string
  description: string | null
  tier: number
  xpValue: number
  costPence?: number
  posX?: number
  posY?: number
}

/**
 * Turn a stored tree back into a blueprint so it can be forked.
 *
 * Database ids become the blueprint keys. They are discarded on instantiation,
 * so the copy shares no identity with the original and editing one cannot
 * affect the other.
 */
export function treeToBlueprint(
  tree: { title: string; description: string | null; themeColor: string; kind?: TreeKind },
  nodes: StoredNode[],
  edges: TreeEdge[],
): TreeBlueprint {
  const ids = new Set(nodes.map((n) => n.id))

  return {
    title: tree.title,
    description: tree.description,
    themeColor: tree.themeColor,
    // Carried so that forking a bucket list produces a bucket list, with the
    // costs intact. A fork that silently became a skill tree would lose them.
    ...(tree.kind !== undefined ? { kind: tree.kind } : {}),
    nodes: nodes.map((node) => ({
      key: node.id,
      title: node.title,
      description: node.description,
      tier: node.tier,
      xpValue: node.xpValue,
      ...(node.costPence !== undefined ? { costPence: node.costPence } : {}),
      ...(node.posX !== undefined ? { posX: node.posX } : {}),
      ...(node.posY !== undefined ? { posY: node.posY } : {}),
    })),
    // Drop any edge whose endpoints are not both present, rather than carrying
    // a broken reference into the copy.
    edges: edges
      .filter((edge) => ids.has(edge.from) && ids.has(edge.to))
      .map((edge) => ({ from: edge.from, to: edge.to })),
  }
}

/** Rename a fork so it is distinguishable from what it was copied from. */
export function forkTitle(original: string): string {
  const match = /^(.*) \((\d+)\)$/.exec(original)

  if (match) {
    return `${match[1]} (${Number(match[2]) + 1})`
  }

  return `${original} (2)`
}
