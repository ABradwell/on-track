import { deriveNodeStatuses } from '../graph/progress'
import type { NodeStatus, TreeEdge } from '../graph/types'
import type { Pence } from '../money/types'
import type { BucketBlocker, BucketNode, BucketNodeState, FundingState, NodeFunding } from './types'

/**
 * Work out where every item on a bucket list stands.
 *
 * Nothing here is stored. The prerequisite axis comes from the graph, the money
 * axis comes from the contributions ledger by way of a goal, and both would go
 * stale the moment either changed. The only stored facts are the same three as
 * for a skill tree — started, finished, or no row — plus the ledger.
 */
export function deriveBucketStates(
  nodes: BucketNode[],
  edges: TreeEdge[],
  stored: Record<string, NodeStatus>,
  funding: NodeFunding[],
): Record<string, BucketNodeState> {
  const statuses = deriveNodeStatuses(nodes, edges, stored)
  const fundingByNode = new Map(funding.map((f) => [f.nodeId, f]))

  const result: Record<string, BucketNodeState> = {}

  for (const node of nodes) {
    const status = statuses[node.id] ?? 'locked'
    const committed = fundingByNode.get(node.id)

    // The goal's target wins where there is one. Someone who set aside £5,200
    // for a trip the template estimated at £4,800 is saving for the former.
    const target = committed ? committed.target : (node.costPence ?? 0)
    const saved = committed ? committed.saved : 0
    const remaining = Math.max(0, target - saved)

    const fundingState = fundingStateOf(target, remaining, committed !== undefined)

    // Free and funded both mean the money is not in the way.
    const moneyReady = fundingState === 'free' || fundingState === 'funded'
    const prerequisitesReady = status === 'available' || status === 'in_progress'

    const done = status === 'complete'
    const open = !done && prerequisitesReady && moneyReady

    result[node.id] = {
      status,
      funding: fundingState,
      goalId: committed?.goalId ?? null,
      target,
      saved,
      remaining,
      open,
      blockedBy: done || open ? null : blockerOf(prerequisitesReady, moneyReady),
    }
  }

  return result
}

function fundingStateOf(target: Pence, remaining: Pence, committed: boolean): FundingState {
  if (target === 0) return 'free'
  if (!committed) return 'unfunded'
  return remaining === 0 ? 'funded' : 'saving'
}

function blockerOf(prerequisitesReady: boolean, moneyReady: boolean): BucketBlocker {
  if (!prerequisitesReady && !moneyReady) return 'both'
  return prerequisitesReady ? 'money' : 'prerequisites'
}

export interface BucketCandidate {
  nodeId: string
  state: BucketNodeState
}

/**
 * What you could actually do next, in the order worth reading.
 *
 * Items whose prerequisites are outstanding are left out entirely: there is
 * nothing you can do about them yet, and listing them is the failure mode of
 * every bucket list that is just a list. What is left is what is open now,
 * followed by what is only waiting on money, nearest first — so the top of the
 * list is always either something to go and do or the cheapest thing standing
 * between you and the next one.
 */
export function nextUp(
  nodes: BucketNode[],
  states: Record<string, BucketNodeState>,
  limit?: number,
): BucketCandidate[] {
  const candidates = nodes
    .map((node, index) => ({ nodeId: node.id, state: states[node.id], index }))
    .filter(
      (c): c is { nodeId: string; state: BucketNodeState; index: number } =>
        c.state !== undefined && (c.state.open || c.state.blockedBy === 'money'),
    )
    .sort((a, b) => {
      // Open before waiting-on-money, whatever the amounts involved.
      if (a.state.open !== b.state.open) return a.state.open ? -1 : 1
      // Among the open ones there is no meaningful ordering by money, so keep
      // the order the list was written in rather than inventing one.
      if (a.state.open) return a.index - b.index
      if (a.state.remaining !== b.state.remaining) return a.state.remaining - b.state.remaining
      return a.index - b.index
    })

  const ordered = candidates.map(({ nodeId, state }) => ({ nodeId, state }))
  return limit === undefined ? ordered : ordered.slice(0, Math.max(0, limit))
}

export interface BucketSummary {
  total: number
  done: number
  /** Doable today. */
  open: number
  /** Prerequisites clear, waiting only on money. */
  waitingOnMoney: number
  /** Something has to happen first, money or not. */
  waitingOnPrerequisites: number
  /** What clearing everything outstanding would still cost. */
  remainingCost: Pence
  /** Items done out of the total. Count-based: "eight of fourteen" is the readout. */
  fraction: number
}

/**
 * Counts for a header line.
 *
 * The four buckets partition the list exactly — every item is done, open,
 * waiting on money, or waiting on something before it — so they can be shown
 * side by side without a reader having to wonder what overlaps.
 */
export function bucketSummary(states: Record<string, BucketNodeState>): BucketSummary {
  const all = Object.values(states)

  const done = all.filter((s) => s.status === 'complete').length
  const open = all.filter((s) => s.open).length
  const waitingOnMoney = all.filter((s) => s.blockedBy === 'money').length
  const waitingOnPrerequisites = all.filter(
    (s) => s.blockedBy === 'prerequisites' || s.blockedBy === 'both',
  ).length

  const remainingCost = all
    .filter((s) => s.status !== 'complete')
    .reduce((sum, s) => sum + s.remaining, 0)

  return {
    total: all.length,
    done,
    open,
    waitingOnMoney,
    waitingOnPrerequisites,
    remainingCost,
    fraction: all.length === 0 ? 0 : done / all.length,
  }
}
