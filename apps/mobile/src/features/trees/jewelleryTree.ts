import type { NodeStatus, TreeEdge, TreeNode } from '@on-track/core'

/**
 * The seeded jewellery making tree.
 *
 * Deliberately a DAG rather than a tree: soldering needs both metal types and
 * sawing, and filigree needs both soldering and finishing. Those convergences
 * are the point — they are what makes a skill web read as a real craft
 * progression rather than a checklist.
 *
 * This will move into supabase/seed as a template that can be forked. It lives
 * here for now so the canvas has something real to draw.
 */

export interface JewelleryNode extends TreeNode {
  description: string
  xpValue: number
}

export const JEWELLERY_NODES: JewelleryNode[] = [
  {
    id: 'bench-safety',
    title: 'Bench Safety',
    description: 'Ventilation, eye protection, pickle handling, torch discipline.',
    xpValue: 10,
  },
  {
    id: 'metal-types',
    title: 'Metal Types',
    description: 'Sterling, fine silver, brass, copper. Melting points and work hardening.',
    xpValue: 15,
  },
  {
    id: 'sawing',
    title: 'Sawing',
    description: 'Piercing sheet with a jeweller’s saw. Blade grades and cutting angles.',
    xpValue: 20,
  },
  {
    id: 'filing',
    title: 'Filing',
    description: 'Needle files, emery grades, and getting a true edge before polishing.',
    xpValue: 15,
  },
  {
    id: 'soldering',
    title: 'Soldering',
    description: 'Hard, medium and easy solder. Heat control and joint preparation.',
    xpValue: 40,
  },
  {
    id: 'casting',
    title: 'Casting',
    description: 'Lost wax carving, investment, and centrifugal casting.',
    xpValue: 50,
  },
  {
    id: 'ring-sizing',
    title: 'Ring Sizing',
    description: 'Cutting, closing and re-soldering a shank without losing the round.',
    xpValue: 30,
  },
  {
    id: 'stone-setting',
    title: 'Stone Setting',
    description: 'Seat cutting and burnishing. The gateway to every setting style.',
    xpValue: 45,
  },
  {
    id: 'bezel',
    title: 'Bezel Setting',
    description: 'Fitting and closing a bezel around a cabochon.',
    xpValue: 50,
  },
  {
    id: 'filigree',
    title: 'Filigree',
    description: 'Twisted wire scrollwork, soldered without collapsing the pattern.',
    xpValue: 70,
  },
]

export const JEWELLERY_EDGES: TreeEdge[] = [
  { from: 'bench-safety', to: 'metal-types' },
  { from: 'bench-safety', to: 'sawing' },
  { from: 'sawing', to: 'filing' },
  // Soldering converges two branches.
  { from: 'metal-types', to: 'soldering' },
  { from: 'sawing', to: 'soldering' },
  { from: 'metal-types', to: 'casting' },
  { from: 'soldering', to: 'ring-sizing' },
  { from: 'soldering', to: 'stone-setting' },
  { from: 'stone-setting', to: 'bezel' },
  // As does filigree.
  { from: 'soldering', to: 'filigree' },
  { from: 'filing', to: 'filigree' },
]

/**
 * Stand-in progress until node_progress is wired to Supabase.
 *
 * Only records what someone has actually done. Whether the remaining nodes are
 * locked or ready is derived by deriveNodeStatuses from the edges, because that
 * answer changes the moment a prerequisite is completed.
 */
export const JEWELLERY_PROGRESS: Record<string, NodeStatus> = {
  'bench-safety': 'complete',
  'metal-types': 'complete',
  sawing: 'complete',
  filing: 'in_progress',
}
