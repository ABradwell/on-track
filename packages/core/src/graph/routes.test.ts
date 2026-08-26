import { describe, expect, it } from 'vitest'

import { JEWELLERY_TEMPLATE } from './templates'
import { deriveRoutes, layoutRadial, ROUTE_COLOURS } from './routes'
import type { TreeEdge, TreeNode } from './types'

const nodes = (...ids: string[]): TreeNode[] => ids.map((id) => ({ id, title: id }))

const jewellery = {
  nodes: JEWELLERY_TEMPLATE.nodes.map((n) => ({ id: n.key, title: n.title })),
  edges: JEWELLERY_TEMPLATE.edges.map((e) => ({ from: e.from, to: e.to })),
}
const edges = (...pairs: [string, string][]): TreeEdge[] =>
  pairs.map(([from, to]) => ({ from, to }))

describe('deriveRoutes', () => {
  it('gives a straight chain a single route', () => {
    const map = deriveRoutes(nodes('a', 'b', 'c'), edges(['a', 'b'], ['b', 'c']))

    expect(map.routes).toHaveLength(1)
    expect(map.routes[0]!.from).toBe('a')
    expect(map.routes[0]!.nodeIds).toEqual(['b', 'c'])
    expect(map.connectors).toEqual([])
  })

  it('starts a new route at each extra child, leaving it from the branch point', () => {
    const map = deriveRoutes(nodes('a', 'b', 'c'), edges(['a', 'b'], ['a', 'c']))

    expect(map.routes).toHaveLength(2)
    // Both leave `a`. Drawing either from anywhere else would invent a
    // prerequisite, which is the bug this whole model exists to prevent.
    expect(map.routes.map((r) => r.from)).toEqual(['a', 'a'])
    expect(map.routes.map((r) => r.nodeIds)).toEqual([['b'], ['c']])
  })

  it('leaves a spur from the node it actually branches off, not the root', () => {
    // a -> b -> c, and b -> d. The spur to d must record `b`, not `a`.
    const map = deriveRoutes(nodes('a', 'b', 'c', 'd'), edges(['a', 'b'], ['b', 'c'], ['b', 'd']))

    const spur = map.routes.find((r) => r.nodeIds.includes('d'))!
    expect(spur.from).toBe('b')
    expect(spur.edges).toEqual([{ from: 'b', to: 'd' }])
  })

  it('turns a second prerequisite into a connector, not a duplicate station', () => {
    const map = deriveRoutes(
      nodes('a', 'b', 'c', 'd'),
      edges(['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd']),
    )

    // `d` belongs to exactly one route; the other edge into it is a connector.
    const holding = map.routes.filter((r) => r.nodeIds.includes('d'))
    expect(holding).toHaveLength(1)
    expect(map.connectors).toHaveLength(1)
    expect(map.connectors[0]!.to).toBe('d')
    expect(map.interchanges).toContain('d')
  })

  it('accounts for every edge exactly once, across routes and connectors', () => {
    const map = deriveRoutes(jewellery.nodes, jewellery.edges)

    const onRoutes = map.routes.flatMap((r) => r.edges)
    expect(onRoutes.length + map.connectors.length).toBe(jewellery.edges.length)

    const seen = new Set([...onRoutes, ...map.connectors].map((e) => `${e.from}>${e.to}`))
    expect(seen.size).toBe(jewellery.edges.length)
  })

  it('assigns every non-root node to exactly one route', () => {
    const map = deriveRoutes(jewellery.nodes, jewellery.edges)

    const stations = map.routes.flatMap((r) => r.nodeIds)
    expect(new Set(stations).size).toBe(stations.length)
    expect(stations.length + map.roots.length).toBe(jewellery.nodes.length)
  })

  it('never colours a route gold or amber, which mean state everywhere else', () => {
    const map = deriveRoutes(jewellery.nodes, jewellery.edges)

    for (const route of map.routes) expect(ROUTE_COLOURS).toContain(route.colour)
    expect(ROUTE_COLOURS).not.toContain('gold')
    expect(ROUTE_COLOURS).not.toContain('amber')
  })

  it('handles an empty tree', () => {
    const map = deriveRoutes([], [])
    expect(map.routes).toEqual([])
    expect(map.roots).toEqual([])
  })
})

describe('layoutRadial', () => {
  const tree = nodes('a', 'b', 'c', 'd')
  const link = edges(['a', 'b'], ['a', 'c'], ['b', 'd'])

  it('puts the root at the origin', () => {
    const map = deriveRoutes(tree, link)
    const { positions } = layoutRadial(tree, map)
    expect(positions['a']).toEqual({ x: 0, y: 0 })
  })

  it('places every node further from the hub than its prerequisites', () => {
    const map = deriveRoutes(tree, link)
    const { positions } = layoutRadial(tree, map)
    const radius = (id: string) => Math.hypot(positions[id]!.x, positions[id]!.y)

    // Reading outward has to mean reading forward, or the map misleads.
    for (const edge of link) expect(radius(edge.to)).toBeGreaterThan(radius(edge.from))
  })

  it('gives each route its own angle', () => {
    const map = deriveRoutes(tree, link)
    const { angleOfRoute } = layoutRadial(tree, map)
    const angles = Object.values(angleOfRoute)
    expect(new Set(angles).size).toBe(angles.length)
  })

  it('honours a hand-placed position over the computed one', () => {
    const placed: TreeNode[] = [
      { id: 'a', title: 'a' },
      { id: 'b', title: 'b', posX: 40, posY: -12 },
    ]
    const map = deriveRoutes(placed, edges(['a', 'b']))
    const { positions } = layoutRadial(placed, map)
    expect(positions['b']).toEqual({ x: 40, y: -12 })
  })
})
