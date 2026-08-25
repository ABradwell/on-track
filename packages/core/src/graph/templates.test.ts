import { describe, expect, it } from 'vitest'

import { validateBlueprint } from './blueprint'
import { layoutDag } from './layout'
import { TEMPLATES } from './templates'

describe('the template library', () => {
  it('is not empty', () => {
    expect(TEMPLATES.length).toBeGreaterThan(0)
  })

  it.each(TEMPLATES.map((t) => [t.title, t] as const))(
    '%s is structurally valid',
    (_title, template) => {
      // A template shipping with a cycle or a dangling link would fail on fork,
      // in front of the user, with nothing they could do about it.
      expect(validateBlueprint(template)).toEqual([])
    },
  )

  it.each(TEMPLATES.map((t) => [t.title, t] as const))(
    '%s lays out without throwing',
    (_title, template) => {
      const nodes = template.nodes.map((n) => ({ id: n.key, title: n.title }))
      const edges = template.edges.map((e) => ({ from: e.from, to: e.to }))

      expect(() => layoutDag(nodes, edges)).not.toThrow()
    },
  )

  it.each(TEMPLATES.map((t) => [t.title, t] as const))(
    '%s has a single entry point',
    (_title, template) => {
      // Every skill except the roots should be reachable, or the tree has an
      // island the player can never unlock.
      const nodes = template.nodes.map((n) => ({ id: n.key, title: n.title }))
      const edges = template.edges.map((e) => ({ from: e.from, to: e.to }))
      const { layers } = layoutDag(nodes, edges)

      expect(layers[0]?.length).toBe(1)
    },
  )

  it.each(TEMPLATES.map((t) => [t.title, t] as const))(
    '%s has at least one convergence',
    (_title, template) => {
      // The point of a web rather than a checklist: some skill needs two others.
      const parentCount = new Map<string, number>()
      for (const edge of template.edges) {
        parentCount.set(edge.to, (parentCount.get(edge.to) ?? 0) + 1)
      }

      expect([...parentCount.values()].some((count) => count > 1)).toBe(true)
    },
  )
})
