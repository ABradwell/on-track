import type { Point, TreeEdge, TreeNode } from './types'

/**
 * Decompose a skill DAG into routes, the way a transit map decomposes a rail
 * network into lines.
 *
 * A route is a chain of EDGES, never a chain of nodes, and that distinction is
 * the whole correctness of the thing. Casting leaves Metal Types and the
 * Setting line leaves Soldering; modelling a route as "these nodes belong
 * together" loses where it branched from, and drawing it from the hub would
 * assert a prerequisite that does not exist.
 */

/** Routes never use gold or amber: those two carry state, on every screen. */
export const ROUTE_COLOURS = ['sky', 'moss', 'arcane', 'rose', 'deep', 'jade', 'rust'] as const
export type RouteColour = (typeof ROUTE_COLOURS)[number]

export interface Route {
  id: string
  /** The node this route leaves from. Not one of its own stations. */
  from: string
  /** In order, first station last. */
  edges: TreeEdge[]
  /** Stations, in order. */
  nodeIds: string[]
  colour: RouteColour
}

export interface RouteMap {
  routes: Route[]
  /** Edges belonging to no route: the links that make this a graph, not a forest. */
  connectors: TreeEdge[]
  /** Nodes with more than one prerequisite. Where you change lines. */
  interchanges: string[]
  /** Nodes with no prerequisite at all. Usually one: the hub. */
  roots: string[]
  routeOfNode: Record<string, string>
  /** Longest path from any root. Drives radius, so a node always sits outside its parents. */
  depthOfNode: Record<string, number>
}

function adjacency(nodes: TreeNode[], edges: TreeEdge[]) {
  const parents = new Map<string, string[]>()
  const children = new Map<string, string[]>()
  for (const node of nodes) {
    parents.set(node.id, [])
    children.set(node.id, [])
  }
  for (const edge of edges) {
    if (!parents.has(edge.to) || !children.has(edge.from)) continue
    parents.get(edge.to)!.push(edge.from)
    children.get(edge.from)!.push(edge.to)
  }
  return { parents, children }
}

function longestPathDepth(nodes: TreeNode[], parents: Map<string, string[]>) {
  const depth = new Map<string, number>()
  const resolve = (id: string, seen: Set<string>): number => {
    const cached = depth.get(id)
    if (cached !== undefined) return cached
    // A cycle is a data bug caught by findCycles(); do not hang on one here.
    if (seen.has(id)) return 0

    seen.add(id)
    const ps = parents.get(id) ?? []
    const value = ps.length === 0 ? 0 : Math.max(...ps.map((p) => resolve(p, seen) + 1))
    seen.delete(id)
    depth.set(id, value)
    return value
  }
  for (const node of nodes) resolve(node.id, new Set())
  return depth
}

/**
 * Assign every node to exactly one route.
 *
 * Walking in depth order, a node hands its route on to its first unclaimed
 * child and starts a fresh route from itself for each of the others. A child
 * already claimed by an earlier route yields a connector instead, which is how
 * Soldering ends up fed by both Metals and Cutting.
 *
 * Route order is the walk order, which puts routes that branched from the same
 * place next to each other. The radial layout leans on that: adjacent routes
 * get adjacent angles, so the connector between two of them stays short.
 */
export function deriveRoutes(nodes: TreeNode[], edges: TreeEdge[]): RouteMap {
  const { parents, children } = adjacency(nodes, edges)
  const depth = longestPathDepth(nodes, parents)

  const order = [...nodes].sort((a, b) => {
    const byDepth = (depth.get(a.id) ?? 0) - (depth.get(b.id) ?? 0)
    if (byDepth !== 0) return byDepth
    return nodes.indexOf(a) - nodes.indexOf(b)
  })

  const routes: Route[] = []
  const routeOfNode = new Map<string, string>()
  const claimed = new Set<string>()
  const key = (e: TreeEdge) => `${e.from}>${e.to}`

  for (const node of order) {
    // The route this node is a station on, if any, is available to hand down.
    let carrying = routeOfNode.get(node.id)

    for (const child of children.get(node.id) ?? []) {
      if (routeOfNode.has(child)) continue // claimed already: this edge is a connector

      const edge: TreeEdge = { from: node.id, to: child }
      let target = carrying ? routes.find((r) => r.id === carrying) : undefined

      if (target) {
        target.edges.push(edge)
        target.nodeIds.push(child)
        carrying = undefined // only the first child continues a route
      } else {
        target = {
          id: `route-${routes.length}`,
          from: node.id,
          edges: [edge],
          nodeIds: [child],
          colour: ROUTE_COLOURS[routes.length % ROUTE_COLOURS.length]!,
        }
        routes.push(target)
      }

      routeOfNode.set(child, target.id)
      claimed.add(key(edge))
    }
  }

  return {
    routes,
    connectors: edges.filter((e) => !claimed.has(key(e))),
    interchanges: nodes.filter((n) => (parents.get(n.id) ?? []).length > 1).map((n) => n.id),
    roots: nodes.filter((n) => (parents.get(n.id) ?? []).length === 0).map((n) => n.id),
    routeOfNode: Object.fromEntries(routeOfNode),
    depthOfNode: Object.fromEntries(depth),
  }
}

export interface RadialOptions {
  /** Distance between depth rings. */
  ring?: number
  /** Where route zero points, in degrees clockwise from twelve. */
  startAngle?: number
}

export interface RadialLayout {
  positions: Record<string, Point>
  angleOfRoute: Record<string, number>
  /** Distance from the hub to the outermost station. */
  extent: number
}

/**
 * Place the hub at the origin and fan the routes around it.
 *
 * Radius comes from longest-path depth rather than from position along the
 * route, so a station always sits further out than every one of its
 * prerequisites. Reading outward is therefore always reading forward, which is
 * the one thing a skill map has to get right.
 */
export function layoutRadial(
  nodes: TreeNode[],
  map: RouteMap,
  options: RadialOptions = {},
): RadialLayout {
  const ring = options.ring ?? 108
  const start = options.startAngle ?? 0

  const angleOfRoute: Record<string, number> = {}
  const step = map.routes.length > 0 ? 360 / map.routes.length : 0
  map.routes.forEach((route, i) => {
    angleOfRoute[route.id] = start + i * step
  })

  const positions: Record<string, Point> = {}
  let extent = 0

  for (const node of nodes) {
    if (node.posX !== undefined && node.posY !== undefined) {
      positions[node.id] = { x: node.posX, y: node.posY }
      continue
    }

    const depth = map.depthOfNode[node.id] ?? 0
    if (depth === 0) {
      positions[node.id] = { x: 0, y: 0 }
      continue
    }

    const routeId = map.routeOfNode[node.id]
    const angle = routeId !== undefined ? (angleOfRoute[routeId] ?? 0) : 0
    const radians = (angle * Math.PI) / 180
    const radius = depth * ring

    positions[node.id] = { x: Math.sin(radians) * radius, y: -Math.cos(radians) * radius }
    extent = Math.max(extent, radius)
  }

  return { positions, angleOfRoute, extent }
}
