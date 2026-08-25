export type NodeStatus = 'locked' | 'available' | 'in_progress' | 'complete'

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
