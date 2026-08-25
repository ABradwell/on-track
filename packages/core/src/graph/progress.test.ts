import { describe, expect, it } from 'vitest'

import { deriveNodeStatuses, treeCompletion } from './progress'
import type { NodeStatus, TreeEdge, TreeNode } from './types'

const nodes = (...ids: string[]): TreeNode[] => ids.map((id) => ({ id, title: id }))
const edge = (from: string, to: string): TreeEdge => ({ from, to })

describe('deriveNodeStatuses', () => {
  it('makes a root available with nothing recorded', () => {
    const status = deriveNodeStatuses(nodes('root'), [], {})

    expect(status.root).toBe('available')
  })

  it('locks a node whose prerequisite is not complete', () => {
    const status = deriveNodeStatuses(nodes('a', 'b'), [edge('a', 'b')], {})

    expect(status.a).toBe('available')
    expect(status.b).toBe('locked')
  })

  it('unlocks a node once its prerequisite is complete', () => {
    const stored: Record<string, NodeStatus> = { a: 'complete' }
    const status = deriveNodeStatuses(nodes('a', 'b'), [edge('a', 'b')], stored)

    expect(status.b).toBe('available')
  })

  it('requires every prerequisite, not just one', () => {
    // Soldering needs both metal types and sawing.
    const tree = nodes('metals', 'sawing', 'solder')
    const edges = [edge('metals', 'solder'), edge('sawing', 'solder')]

    const halfway = deriveNodeStatuses(tree, edges, { metals: 'complete' })
    expect(halfway.solder).toBe('locked')

    const done = deriveNodeStatuses(tree, edges, { metals: 'complete', sawing: 'complete' })
    expect(done.solder).toBe('available')
  })

  it('keeps a recorded in-progress node in progress even if locked by the rules', () => {
    // Someone started this before a prerequisite was un-completed. It should
    // not silently revert and lose their place.
    const status = deriveNodeStatuses(nodes('a', 'b'), [edge('a', 'b')], { b: 'in_progress' })

    expect(status.b).toBe('in_progress')
  })

  it('keeps a completed node complete regardless of prerequisites', () => {
    const status = deriveNodeStatuses(nodes('a', 'b'), [edge('a', 'b')], { b: 'complete' })

    expect(status.b).toBe('complete')
  })

  it('ignores a stored locked value and recomputes it', () => {
    // 'locked' is never authoritative: it is what the rules say, not a fact.
    const status = deriveNodeStatuses(nodes('a'), [], { a: 'locked' })

    expect(status.a).toBe('available')
  })

  it('covers every node in the tree', () => {
    const status = deriveNodeStatuses(nodes('a', 'b', 'c'), [edge('a', 'b')], {})

    expect(Object.keys(status).sort()).toEqual(['a', 'b', 'c'])
  })
})

describe('treeCompletion', () => {
  const tree = [
    { id: 'a', title: 'a', xpValue: 10 },
    { id: 'b', title: 'b', xpValue: 30 },
    { id: 'c', title: 'c', xpValue: 60 },
  ]

  it('measures progress by XP, not node count', () => {
    const result = treeCompletion(tree, { a: 'complete', b: 'complete', c: 'locked' })

    expect(result.completed).toBe(2)
    expect(result.total).toBe(3)
    expect(result.earnedXp).toBe(40)
    expect(result.totalXp).toBe(100)
    // Two of three nodes, but only 40% of the XP: later nodes are worth more.
    expect(result.fraction).toBe(0.4)
  })

  it('reports zero for an untouched tree', () => {
    expect(treeCompletion(tree, {}).fraction).toBe(0)
  })

  it('does not divide by zero on an empty tree', () => {
    expect(treeCompletion([], {}).fraction).toBe(0)
  })
})
