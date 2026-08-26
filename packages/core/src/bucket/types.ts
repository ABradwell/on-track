import type { NodeStatus, TreeNode } from '../graph/types'
import type { Pence } from '../money/types'

/**
 * A bucket list is a tree whose nodes cost money.
 *
 * Everything about the graph is unchanged — the same prerequisites, the same
 * derived statuses, the same layout — so none of it is duplicated here. What is
 * new is a second axis. A skill is gated only by what you have learned; a bucket
 * list item is gated by what you have learned AND by whether the money is
 * there, and those two are independent.
 *
 * Keeping them independent is the whole design. "The money is ready but you are
 * not certified yet" and "you are certified but it is £900 away" are different
 * sentences, and collapsing them into one status would make both unsayable.
 */

/** Where an item stands on the money axis. */
export type FundingState =
  /** Costs nothing, so money is not a gate. Plenty of items are this. */
  | 'free'
  /** Costs money, and nothing has been committed to it yet. */
  | 'unfunded'
  /** A goal exists and is part-way there. */
  | 'saving'
  /** Fully saved for. */
  | 'funded'

/** Why an item cannot be done right now. */
export type BucketBlocker = 'prerequisites' | 'money' | 'both'

/** A node that may carry a cost. */
export interface BucketNode extends TreeNode {
  /**
   * The template's estimate, in pence. Absent means it costs nothing. Once a
   * goal exists, the goal's target supersedes this: the estimate is what the
   * list suggested, the target is what someone actually decided to save.
   */
  costPence?: Pence
}

/** A goal attached to a node, with its balance. This is how money reaches an item. */
export interface NodeFunding {
  nodeId: string
  goalId: string
  target: Pence
  saved: Pence
}

export interface BucketNodeState {
  /** The prerequisite axis, exactly as for a skill tree. */
  status: NodeStatus
  /** The money axis. */
  funding: FundingState
  /** The goal carrying the money, if one has been created. */
  goalId: string | null
  /** What must be saved: the goal's target once committed, the estimate before. */
  target: Pence
  saved: Pence
  remaining: Pence
  /** True when nothing stands between you and doing this today. */
  open: boolean
  /** Why it is not open. Null when it is open, and when it is already done. */
  blockedBy: BucketBlocker | null
}
