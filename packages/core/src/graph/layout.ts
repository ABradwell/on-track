import type { LayoutOptions, LayoutResult, Point, TreeEdge, TreeNode } from './types'

/**
 * Lay out a skill tree.
 *
 * This is a DAG, not a tree: a node can have several prerequisites, which is
 * what lets separate branches converge. Soldering depends on both bench safety
 * and metal types. A naive tree layout cannot express that, so layers are
 * assigned by longest path rather than by walking children.
 */

const DEFAULTS = {
  nodeWidth: 96,
  nodeHeight: 96,
  gapX: 32,
  gapY: 56,
  orientation: 'vertical' as const,
}

interface Adjacency {
  parents: Map<string, string[]>
  children: Map<string, string[]>
}

function buildAdjacency(nodes: TreeNode[], edges: TreeEdge[]): Adjacency {
  const parents = new Map<string, string[]>()
  const children = new Map<string, string[]>()

  for (const node of nodes) {
    parents.set(node.id, [])
    children.set(node.id, [])
  }

  for (const edge of edges) {
    // Ignore edges pointing at nodes that are not in the set rather than
    // throwing: a partially loaded tree should still draw.
    if (!parents.has(edge.to) || !children.has(edge.from)) continue

    parents.get(edge.to)!.push(edge.from)
    children.get(edge.from)!.push(edge.to)
  }

  return { parents, children }
}

/**
 * Find every node involved in a prerequisite cycle.
 *
 * The editor should call this before saving. A cycle is a data bug, not a
 * drawable state, and `layoutDag` refuses to guess at one.
 */
export function findCycles(nodes: TreeNode[], edges: TreeEdge[]): string[] {
  const { children } = buildAdjacency(nodes, edges)

  const WHITE = 0
  const GREY = 1
  const BLACK = 2
  const colour = new Map<string, number>(nodes.map((n) => [n.id, WHITE]))
  const inCycle = new Set<string>()
  const stack: string[] = []

  const visit = (id: string): void => {
    colour.set(id, GREY)
    stack.push(id)

    for (const child of children.get(id) ?? []) {
      const c = colour.get(child)
      if (c === GREY) {
        // Everything from the child's position onward is part of the cycle.
        const from = stack.indexOf(child)
        for (const member of stack.slice(from >= 0 ? from : 0)) inCycle.add(member)
      } else if (c === WHITE) {
        visit(child)
      }
    }

    stack.pop()
    colour.set(id, BLACK)
  }

  for (const node of nodes) {
    if (colour.get(node.id) === WHITE) visit(node.id)
  }

  return [...inCycle]
}

/** Depth by longest path from any root, so converging branches line up. */
function assignLayers(nodes: TreeNode[], adjacency: Adjacency): string[][] {
  const depth = new Map<string, number>()

  const resolve = (id: string, seen: Set<string>): number => {
    const cached = depth.get(id)
    if (cached !== undefined) return cached
    if (seen.has(id)) return 0

    seen.add(id)
    const parents = adjacency.parents.get(id) ?? []
    const value = parents.length === 0 ? 0 : Math.max(...parents.map((p) => resolve(p, seen) + 1))

    seen.delete(id)
    depth.set(id, value)
    return value
  }

  for (const node of nodes) resolve(node.id, new Set())

  const maxDepth = Math.max(0, ...depth.values())
  const layers: string[][] = Array.from({ length: maxDepth + 1 }, () => [])

  // Seed each layer in the caller's node order so the result is stable.
  for (const node of nodes) layers[depth.get(node.id) ?? 0]!.push(node.id)

  return layers
}

/**
 * Order nodes within each layer by the average position of their parents.
 *
 * Two sweeps is enough to remove most crossings on hand-authored trees. Proper
 * crossing minimisation is NP-hard; if trees ever grow large enough to need it,
 * swap this for elkjs rather than iterating here.
 */
function orderLayers(layers: string[][], adjacency: Adjacency): void {
  const indexIn = (layer: string[]) => new Map(layer.map((id, i) => [id, i]))

  for (let sweep = 0; sweep < 2; sweep++) {
    // Downward: order by parents in the layer above.
    for (let i = 1; i < layers.length; i++) {
      const above = indexIn(layers[i - 1]!)
      const current = layers[i]!
      const original = indexIn(current)

      current.sort((a, b) => {
        const bary = (id: string) => {
          const positions = (adjacency.parents.get(id) ?? [])
            .map((p) => above.get(p))
            .filter((v): v is number => v !== undefined)

          // No parent in the layer above: hold position.
          return positions.length === 0
            ? (original.get(id) ?? 0)
            : positions.reduce((s, v) => s + v, 0) / positions.length
        }

        const diff = bary(a) - bary(b)
        return diff !== 0 ? diff : (original.get(a) ?? 0) - (original.get(b) ?? 0)
      })
    }

    // Upward: order by children in the layer below.
    for (let i = layers.length - 2; i >= 0; i--) {
      const below = indexIn(layers[i + 1]!)
      const current = layers[i]!
      const original = indexIn(current)

      current.sort((a, b) => {
        const bary = (id: string) => {
          const positions = (adjacency.children.get(id) ?? [])
            .map((c) => below.get(c))
            .filter((v): v is number => v !== undefined)

          return positions.length === 0
            ? (original.get(id) ?? 0)
            : positions.reduce((s, v) => s + v, 0) / positions.length
        }

        const diff = bary(a) - bary(b)
        return diff !== 0 ? diff : (original.get(a) ?? 0) - (original.get(b) ?? 0)
      })
    }
  }
}

export function layoutDag(
  nodes: TreeNode[],
  edges: TreeEdge[],
  options: LayoutOptions = {},
): LayoutResult {
  const opts = { ...DEFAULTS, ...options }

  if (nodes.length === 0) {
    return { positions: {}, layers: [], width: 0, height: 0 }
  }

  const cycles = findCycles(nodes, edges)
  if (cycles.length > 0) {
    throw new Error(
      `Skill tree contains a prerequisite cycle involving: ${cycles.sort().join(', ')}. ` +
        'Call findCycles() before saving to catch this in the editor.',
    )
  }

  const adjacency = buildAdjacency(nodes, edges)
  const layers = assignLayers(nodes, adjacency)
  orderLayers(layers, adjacency)

  const vertical = opts.orientation === 'vertical'
  const stepAcross =
    (vertical ? opts.nodeWidth : opts.nodeHeight) + (vertical ? opts.gapX : opts.gapY)
  const stepDown =
    (vertical ? opts.nodeHeight : opts.nodeWidth) + (vertical ? opts.gapY : opts.gapX)

  // Widest layer sets the canvas, and every other layer centres against it.
  const widest = Math.max(...layers.map((l) => l.length))
  const spread = widest * stepAcross - (vertical ? opts.gapX : opts.gapY)

  const positions: Record<string, Point> = {}

  layers.forEach((layer, layerIndex) => {
    const layerSpread = layer.length * stepAcross - (vertical ? opts.gapX : opts.gapY)
    const offset = (spread - layerSpread) / 2

    layer.forEach((id, orderIndex) => {
      const across = offset + orderIndex * stepAcross
      const down = layerIndex * stepDown

      // Hand-placed nodes win over the computed position.
      const node = nodes.find((n) => n.id === id)
      const computed: Point = vertical ? { x: across, y: down } : { x: down, y: across }

      positions[id] =
        node?.posX !== undefined && node?.posY !== undefined
          ? { x: node.posX, y: node.posY }
          : computed
    })
  })

  const depthExtent = layers.length * stepDown - (vertical ? opts.gapY : opts.gapX)

  return {
    positions,
    layers,
    width: vertical ? spread : depthExtent,
    height: vertical ? depthExtent : spread,
  }
}
