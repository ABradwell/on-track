import type { NodeStatus, TreeEdge, TreeNode } from './types'

/**
 * Work out what state every node in a tree is in.
 *
 * Only three states are ever stored: a node is recorded as started or finished,
 * or it has no row at all. Whether an unrecorded node is locked or ready to
 * begin is derived, because it depends on the rest of the tree and would go
 * stale the moment a prerequisite was completed.
 *
 * A node is available once every one of its prerequisites is complete. With
 * several prerequisites, all must be done — soldering needs both metal types
 * and sawing, not either.
 */
export function deriveNodeStatuses(
  nodes: TreeNode[],
  edges: TreeEdge[],
  stored: Record<string, NodeStatus>,
): Record<string, NodeStatus> {
  const prerequisites = new Map<string, string[]>(nodes.map((n) => [n.id, []]))

  for (const edge of edges) {
    prerequisites.get(edge.to)?.push(edge.from)
  }

  const complete = new Set(nodes.filter((n) => stored[n.id] === 'complete').map((n) => n.id))

  const result: Record<string, NodeStatus> = {}

  for (const node of nodes) {
    const recorded = stored[node.id]

    // An explicitly recorded state always wins. Someone who has started a node
    // should not see it flip back to locked because a prerequisite was undone.
    if (recorded === 'complete' || recorded === 'in_progress') {
      result[node.id] = recorded
      continue
    }

    const required = prerequisites.get(node.id) ?? []
    result[node.id] = required.every((id) => complete.has(id)) ? 'available' : 'locked'
  }

  return result
}

/** Completed XP out of the total available, for a progress readout. */
export function treeCompletion(
  nodes: (TreeNode & { xpValue: number })[],
  statuses: Record<string, NodeStatus>,
): { earnedXp: number; totalXp: number; completed: number; total: number; fraction: number } {
  const totalXp = nodes.reduce((sum, n) => sum + n.xpValue, 0)
  const done = nodes.filter((n) => statuses[n.id] === 'complete')
  const earnedXp = done.reduce((sum, n) => sum + n.xpValue, 0)

  return {
    earnedXp,
    totalXp,
    completed: done.length,
    total: nodes.length,
    fraction: totalXp === 0 ? 0 : earnedXp / totalXp,
  }
}
