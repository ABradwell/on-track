import { describe, expect, it } from 'vitest'

import type { NodeStatus, TreeEdge } from '../graph/types'
import { bucketSummary, deriveBucketStates, nextUp } from './funding'
import type { BucketNode, NodeFunding } from './types'

const nodes: BucketNode[] = [
  { id: 'passports', title: 'Passports', costPence: 17_600 },
  { id: 'fund', title: 'Travel fund', costPence: 200_000 },
  { id: 'course', title: 'Dive course', costPence: 55_000 },
  { id: 'reef', title: 'Dive the reef', costPence: 480_000 },
  { id: 'century', title: 'Ride a century' },
]

const edges: TreeEdge[] = [
  { from: 'course', to: 'reef' },
  { from: 'passports', to: 'reef' },
  { from: 'fund', to: 'reef' },
]

const funded = (nodeId: string, target: number, saved: number): NodeFunding => ({
  nodeId,
  goalId: `goal-${nodeId}`,
  target,
  saved,
})

describe('deriveBucketStates — the money axis', () => {
  it('treats a node with no cost as free rather than unfunded', () => {
    const states = deriveBucketStates(nodes, edges, {}, [])

    expect(states.century!.funding).toBe('free')
    expect(states.century!.target).toBe(0)
    expect(states.century!.open).toBe(true)
  })

  it('reports a costed node with no goal as unfunded, using the estimate', () => {
    const states = deriveBucketStates(nodes, edges, {}, [])

    expect(states.passports!.funding).toBe('unfunded')
    expect(states.passports!.remaining).toBe(17_600)
    expect(states.passports!.goalId).toBeNull()
  })

  it('lets the goal target supersede the template estimate', () => {
    const states = deriveBucketStates(nodes, edges, {}, [funded('reef', 520_000, 0)])

    expect(states.reef!.target).toBe(520_000)
    expect(states.reef!.remaining).toBe(520_000)
  })

  it('moves from saving to funded when the balance reaches the target', () => {
    const saving = deriveBucketStates(nodes, edges, {}, [funded('passports', 17_600, 10_000)])
    expect(saving.passports!.funding).toBe('saving')
    expect(saving.passports!.remaining).toBe(7_600)

    const done = deriveBucketStates(nodes, edges, {}, [funded('passports', 17_600, 17_600)])
    expect(done.passports!.funding).toBe('funded')
    expect(done.passports!.remaining).toBe(0)
  })

  it('never reports a negative remaining when a goal is overfunded', () => {
    const states = deriveBucketStates(nodes, edges, {}, [funded('passports', 17_600, 25_000)])

    expect(states.passports!.remaining).toBe(0)
    expect(states.passports!.funding).toBe('funded')
  })
})

describe('deriveBucketStates — the two axes stay independent', () => {
  it('separates money-blocked from prerequisite-blocked', () => {
    // Prerequisites clear, money missing.
    const states = deriveBucketStates(nodes, edges, {}, [])

    expect(states.course!.status).toBe('available')
    expect(states.course!.blockedBy).toBe('money')
  })

  it('reports a funded item whose prerequisites are outstanding as prerequisite-blocked', () => {
    const states = deriveBucketStates(nodes, edges, {}, [funded('reef', 480_000, 480_000)])

    expect(states.reef!.funding).toBe('funded')
    expect(states.reef!.status).toBe('locked')
    expect(states.reef!.blockedBy).toBe('prerequisites')
    expect(states.reef!.open).toBe(false)
  })

  it('reports both when neither axis is satisfied', () => {
    const states = deriveBucketStates(nodes, edges, {}, [])

    expect(states.reef!.blockedBy).toBe('both')
  })

  it('opens an item only once every prerequisite is complete and the money is there', () => {
    const stored: Record<string, NodeStatus> = {
      passports: 'complete',
      fund: 'complete',
      course: 'complete',
    }

    const short = deriveBucketStates(nodes, edges, stored, [funded('reef', 480_000, 100_000)])
    expect(short.reef!.status).toBe('available')
    expect(short.reef!.blockedBy).toBe('money')

    const ready = deriveBucketStates(nodes, edges, stored, [funded('reef', 480_000, 480_000)])
    expect(ready.reef!.open).toBe(true)
    expect(ready.reef!.blockedBy).toBeNull()
  })

  it('leaves a completed item unblocked and not open', () => {
    const states = deriveBucketStates(nodes, edges, { passports: 'complete' }, [])

    expect(states.passports!.status).toBe('complete')
    expect(states.passports!.open).toBe(false)
    expect(states.passports!.blockedBy).toBeNull()
  })

  it('honours a paid-out-of-pocket completion with no goal at all', () => {
    const states = deriveBucketStates(nodes, edges, { course: 'complete' }, [])

    expect(states.course!.status).toBe('complete')
    expect(states.course!.funding).toBe('unfunded')
    expect(states.course!.blockedBy).toBeNull()
  })
})

describe('nextUp', () => {
  it('leaves out anything waiting on a prerequisite', () => {
    const states = deriveBucketStates(nodes, edges, {}, [])

    expect(nextUp(nodes, states).map((c) => c.nodeId)).not.toContain('reef')
  })

  it('leaves out what is already done', () => {
    const states = deriveBucketStates(nodes, edges, { century: 'complete' }, [])

    expect(nextUp(nodes, states).map((c) => c.nodeId)).not.toContain('century')
  })

  it('puts what is doable today above what is only waiting on money', () => {
    const states = deriveBucketStates(nodes, edges, {}, [funded('passports', 17_600, 17_600)])

    expect(nextUp(nodes, states).map((c) => c.nodeId)).toEqual([
      'passports', // funded, prerequisites clear
      'century', // free
      'course', // £550 away
      'fund', // £2,000 away
    ])
  })

  it('orders the money-blocked ones nearest first', () => {
    const states = deriveBucketStates(nodes, edges, {}, [
      funded('fund', 200_000, 190_000),
      funded('course', 55_000, 0),
    ])

    const waiting = nextUp(nodes, states)
      .filter((c) => !c.state.open)
      .map((c) => c.nodeId)

    expect(waiting).toEqual(['fund', 'passports', 'course'])
  })

  it('honours a limit', () => {
    const states = deriveBucketStates(nodes, edges, {}, [])

    expect(nextUp(nodes, states, 2)).toHaveLength(2)
    expect(nextUp(nodes, states, 0)).toHaveLength(0)
  })
})

describe('bucketSummary', () => {
  it('partitions the list exactly', () => {
    const states = deriveBucketStates(nodes, edges, { passports: 'complete' }, [
      funded('course', 55_000, 20_000),
    ])
    const summary = bucketSummary(states)

    expect(summary.total).toBe(5)
    expect(
      summary.done + summary.open + summary.waitingOnMoney + summary.waitingOnPrerequisites,
    ).toBe(summary.total)
  })

  it('adds up what is still needed, and excludes what is done', () => {
    const states = deriveBucketStates(nodes, edges, { passports: 'complete' }, [
      funded('fund', 200_000, 50_000),
    ])

    // fund 150,000 + course 55,000 + reef 480,000. Passports is done, the
    // century is free.
    expect(bucketSummary(states).remainingCost).toBe(685_000)
  })

  it('reports progress by count, not by money', () => {
    const states = deriveBucketStates(nodes, edges, { passports: 'complete', fund: 'complete' }, [])

    expect(bucketSummary(states).fraction).toBeCloseTo(2 / 5)
  })

  it('handles an empty list without dividing by zero', () => {
    expect(bucketSummary({})).toMatchObject({ total: 0, fraction: 0, remainingCost: 0 })
  })
})
