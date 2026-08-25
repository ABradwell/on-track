import { describe, expect, it } from 'vitest'

import { findCycles, layoutDag } from './layout'
import type { TreeEdge, TreeNode } from './types'

const nodes = (...ids: string[]): TreeNode[] => ids.map((id) => ({ id, title: id }))
const edge = (from: string, to: string): TreeEdge => ({ from, to })

const depthOf = (result: ReturnType<typeof layoutDag>, id: string) =>
  result.layers.findIndex((layer) => layer.includes(id))

describe('layoutDag — layering', () => {
  it('stacks a simple chain one layer at a time', () => {
    const r = layoutDag(nodes('a', 'b', 'c'), [edge('a', 'b'), edge('b', 'c')])

    expect(depthOf(r, 'a')).toBe(0)
    expect(depthOf(r, 'b')).toBe(1)
    expect(depthOf(r, 'c')).toBe(2)
  })

  it('places a node below all of its prerequisites, not just the first', () => {
    // 'solder' needs both, and 'metals' is itself one layer down.
    const r = layoutDag(nodes('safety', 'metals', 'solder'), [
      edge('safety', 'metals'),
      edge('safety', 'solder'),
      edge('metals', 'solder'),
    ])

    // Longest path wins: solder sits below metals, not beside it.
    expect(depthOf(r, 'safety')).toBe(0)
    expect(depthOf(r, 'metals')).toBe(1)
    expect(depthOf(r, 'solder')).toBe(2)
  })

  it('supports a node with several prerequisites from different branches', () => {
    const r = layoutDag(nodes('safety', 'metals', 'sawing', 'solder'), [
      edge('safety', 'metals'),
      edge('safety', 'sawing'),
      edge('metals', 'solder'),
      edge('sawing', 'solder'),
    ])

    // Two independent branches converge on one node.
    expect(depthOf(r, 'metals')).toBe(1)
    expect(depthOf(r, 'sawing')).toBe(1)
    expect(depthOf(r, 'solder')).toBe(2)
  })

  it('puts every root on the top layer', () => {
    const r = layoutDag(nodes('a', 'b', 'c'), [edge('a', 'c'), edge('b', 'c')])

    expect(r.layers[0]).toEqual(expect.arrayContaining(['a', 'b']))
    expect(depthOf(r, 'c')).toBe(1)
  })

  it('handles a tree with no edges at all', () => {
    const r = layoutDag(nodes('a', 'b', 'c'), [])

    expect(r.layers).toHaveLength(1)
    expect(r.layers[0]).toHaveLength(3)
  })

  it('returns an empty layout for an empty tree', () => {
    const r = layoutDag([], [])

    expect(r.layers).toEqual([])
    expect(r.width).toBe(0)
    expect(r.height).toBe(0)
  })

  it('ignores edges pointing at nodes outside the set', () => {
    const r = layoutDag(nodes('a', 'b'), [edge('a', 'b'), edge('a', 'ghost')])

    expect(depthOf(r, 'b')).toBe(1)
    expect(r.positions.ghost).toBeUndefined()
  })
})

describe('layoutDag — positioning', () => {
  it('centres narrower layers against the widest one', () => {
    const r = layoutDag(nodes('root', 'a', 'b', 'c'), [
      edge('root', 'a'),
      edge('root', 'b'),
      edge('root', 'c'),
    ])

    const rootX = r.positions.root!.x
    const childXs = ['a', 'b', 'c'].map((id) => r.positions[id]!.x)
    const midpoint = (Math.min(...childXs) + Math.max(...childXs)) / 2

    expect(rootX).toBeCloseTo(midpoint, 5)
  })

  it('stacks layers downward in vertical orientation', () => {
    const r = layoutDag(nodes('a', 'b'), [edge('a', 'b')])

    expect(r.positions.b!.y).toBeGreaterThan(r.positions.a!.y)
    expect(r.positions.a!.y).toBe(0)
  })

  it('stacks layers rightward in horizontal orientation', () => {
    const r = layoutDag(nodes('a', 'b'), [edge('a', 'b')], { orientation: 'horizontal' })

    expect(r.positions.b!.x).toBeGreaterThan(r.positions.a!.x)
  })

  it('lets a hand-placed node override the computed position', () => {
    const custom: TreeNode[] = [
      { id: 'a', title: 'a' },
      { id: 'b', title: 'b', posX: 999, posY: 777 },
    ]
    const r = layoutDag(custom, [edge('a', 'b')])

    expect(r.positions.b).toEqual({ x: 999, y: 777 })
  })

  it('is deterministic', () => {
    const n = nodes('a', 'b', 'c', 'd')
    const e = [edge('a', 'b'), edge('a', 'c'), edge('b', 'd'), edge('c', 'd')]

    expect(JSON.stringify(layoutDag(n, e))).toBe(JSON.stringify(layoutDag(n, e)))
  })
})

describe('findCycles', () => {
  it('finds nothing in a valid tree', () => {
    expect(findCycles(nodes('a', 'b'), [edge('a', 'b')])).toEqual([])
  })

  it('finds nothing in a diamond, which is a valid DAG', () => {
    const e = [edge('a', 'b'), edge('a', 'c'), edge('b', 'd'), edge('c', 'd')]
    expect(findCycles(nodes('a', 'b', 'c', 'd'), e)).toEqual([])
  })

  it('reports the members of a cycle', () => {
    const found = findCycles(nodes('a', 'b', 'c'), [edge('a', 'b'), edge('b', 'c'), edge('c', 'a')])

    expect(found.sort()).toEqual(['a', 'b', 'c'])
  })

  it('catches a node that requires itself', () => {
    expect(findCycles(nodes('a'), [edge('a', 'a')])).toEqual(['a'])
  })
})

describe('layoutDag — cycles', () => {
  it('refuses to lay out a cyclic tree, naming the nodes involved', () => {
    expect(() => layoutDag(nodes('a', 'b'), [edge('a', 'b'), edge('b', 'a')])).toThrow(
      /prerequisite cycle involving: a, b/,
    )
  })
})
