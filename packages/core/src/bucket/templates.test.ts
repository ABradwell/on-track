import { describe, expect, it } from 'vitest'

import { validateBlueprint } from '../graph/blueprint'
import { findCycles } from '../graph/layout'
import { deriveBucketStates, nextUp } from './funding'
import { BUCKET_TEMPLATES } from './templates'
import type { BucketNode } from './types'

const asNodes = (template: (typeof BUCKET_TEMPLATES)[number]): BucketNode[] =>
  template.nodes.map((n) => ({
    id: n.key,
    title: n.title,
    ...(n.costPence !== undefined ? { costPence: n.costPence } : {}),
  }))

describe.each(BUCKET_TEMPLATES.map((t) => [t.title, t] as const))('%s', (_title, template) => {
  it('is a valid blueprint', () => {
    expect(validateBlueprint(template)).toEqual([])
  })

  it('is declared a bucket list', () => {
    expect(template.kind).toBe('bucket')
  })

  it('is acyclic', () => {
    const nodes = template.nodes.map((n) => ({ id: n.key, title: n.title }))
    expect(findCycles(nodes, template.edges)).toEqual([])
  })

  it('costs whole pence, never fractions of a penny', () => {
    for (const node of template.nodes) {
      if (node.costPence === undefined) continue
      expect(Number.isInteger(node.costPence)).toBe(true)
      expect(node.costPence).toBeGreaterThan(0)
    }
  })

  it('includes items that cost nothing, so it is not a shopping list', () => {
    expect(template.nodes.some((n) => n.costPence === undefined)).toBe(true)
  })

  it('converges, which is the whole reason it is a graph', () => {
    const prerequisiteCounts = new Map<string, number>()
    for (const edge of template.edges) {
      prerequisiteCounts.set(edge.to, (prerequisiteCounts.get(edge.to) ?? 0) + 1)
    }

    const converging = [...prerequisiteCounts.values()].filter((count) => count > 1)
    expect(converging.length).toBeGreaterThan(0)
  })

  it('opens something on a fresh list, so it is never a wall of locks', () => {
    const nodes = asNodes(template)
    const states = deriveBucketStates(nodes, template.edges, {}, [])

    expect(nextUp(nodes, states).length).toBeGreaterThan(0)
  })

  it('can be cleared end to end by completing prerequisites in order', () => {
    const nodes = asNodes(template)
    const stored: Record<string, 'complete'> = {}

    // Repeatedly complete whatever the prerequisite graph has opened. If any
    // item were unreachable — orphaned behind an edge that can never be
    // satisfied — this would stall before the list ran out.
    for (let pass = 0; pass < nodes.length; pass += 1) {
      const states = deriveBucketStates(nodes, template.edges, stored, [])
      const ready = nodes.filter(
        (n) => states[n.id]!.status === 'available' && stored[n.id] === undefined,
      )

      if (ready.length === 0) break
      for (const node of ready) stored[node.id] = 'complete'
    }

    expect(Object.keys(stored)).toHaveLength(nodes.length)
  })
})
