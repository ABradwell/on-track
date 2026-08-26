export type NodeStatus = 'locked' | 'available' | 'in_progress' | 'complete'

/**
 * What the nodes of a tree mean.
 *
 * A skill tree holds things to learn; a bucket list holds things to do, and its
 * nodes carry a cost. The graph machinery is identical for both — the same
 * prerequisites, the same derived statuses, the same layout — which is why this
 * is one field on a tree rather than a second set of tables.
 */
export type TreeKind = 'skill' | 'bucket'

export interface TreeNode {
  id: string
  title: string
  /** Hand-placed position from the editor. Overrides the computed layout. */
  posX?: number
  posY?: number
}

export interface TreeEdge {
  /** Prerequisite. */
  from: string
  /** Node unlocked by it. */
  to: string
}

export interface Point {
  x: number
  y: number
}

export interface LayoutOptions {
  nodeWidth?: number
  nodeHeight?: number
  gapX?: number
  gapY?: number
  /** Vertical stacks layers top to bottom, which suits a portrait phone. */
  orientation?: 'vertical' | 'horizontal'
}

export interface LayoutResult {
  positions: Record<string, Point>
  /** Node ids grouped by depth, in draw order. */
  layers: string[][]
  width: number
  height: number
}
