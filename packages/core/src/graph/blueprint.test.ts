import { describe, expect, it } from 'vitest'

import {
  forkTitle,
  treeToBlueprint,
  validateBlueprint,
  type BlueprintNode,
  type TreeBlueprint,
} from './blueprint'

const node = (key: string): BlueprintNode => ({
  key,
  title: key,
  description: null,
  tier: 0,
  xpValue: 10,
})

const blueprint = (over: Partial<TreeBlueprint> = {}): TreeBlueprint => ({
  title: 'Test',
  description: null,
  themeColor: 'sky',
  nodes: [node('a'), node('b')],
  edges: [{ from: 'a', to: 'b' }],
  ...over,
})

const kinds = (bp: TreeBlueprint) => validateBlueprint(bp).map((p) => p.kind)

describe('validateBlueprint', () => {
  it('accepts a sound tree', () => {
    expect(validateBlueprint(blueprint())).toEqual([])
  })

  it('rejects a tree with no skills', () => {
    expect(kinds(blueprint({ nodes: [], edges: [] }))).toEqual(['empty'])
  })

  it('catches duplicate keys', () => {
    const problems = validateBlueprint(blueprint({ nodes: [node('a'), node('a')] }))

    expect(problems[0]?.kind).toBe('duplicate_key')
    expect(problems[0]?.keys).toEqual(['a'])
  })

  it('catches a link to a skill that does not exist', () => {
    const problems = validateBlueprint(blueprint({ edges: [{ from: 'a', to: 'ghost' }] }))

    expect(problems[0]?.kind).toBe('dangling_edge')
    expect(problems[0]?.keys).toEqual(['ghost'])
  })

  it('catches a skill requiring itself', () => {
    expect(kinds(blueprint({ edges: [{ from: 'a', to: 'a' }] }))).toContain('self_loop')
  })

  it('catches a cycle across several skills', () => {
    const problems = validateBlueprint(
      blueprint({
        nodes: [node('a'), node('b'), node('c')],
        edges: [
          { from: 'a', to: 'b' },
          { from: 'b', to: 'c' },
          { from: 'c', to: 'a' },
        ],
      }),
    )

    expect(problems[0]?.kind).toBe('cycle')
    expect(problems[0]?.keys).toEqual(['a', 'b', 'c'])
  })

  it('does not report a cycle when edges are already broken', () => {
    // A dangling reference would make findCycles report confusing keys, so the
    // structural problem is reported on its own and the cycle check waits.
    const problems = kinds(blueprint({ edges: [{ from: 'a', to: 'ghost' }] }))

    expect(problems).toContain('dangling_edge')
    expect(problems).not.toContain('cycle')
  })

  it('accepts a diamond, which is a valid DAG rather than a cycle', () => {
    const problems = validateBlueprint(
      blueprint({
        nodes: [node('a'), node('b'), node('c'), node('d')],
        edges: [
          { from: 'a', to: 'b' },
          { from: 'a', to: 'c' },
          { from: 'b', to: 'd' },
          { from: 'c', to: 'd' },
        ],
      }),
    )

    expect(problems).toEqual([])
  })
})

describe('treeToBlueprint', () => {
  const tree = { title: 'Jewellery', description: 'Bench work', themeColor: 'gold' }

  it('turns stored ids into blueprint keys', () => {
    const bp = treeToBlueprint(
      tree,
      [{ id: 'uuid-1', title: 'Safety', description: null, tier: 0, xpValue: 10 }],
      [],
    )

    expect(bp.nodes[0]?.key).toBe('uuid-1')
    expect(bp.nodes[0]?.title).toBe('Safety')
    expect(bp.title).toBe('Jewellery')
  })

  it('drops an edge whose endpoints are not both present', () => {
    const bp = treeToBlueprint(
      tree,
      [{ id: 'uuid-1', title: 'Safety', description: null, tier: 0, xpValue: 10 }],
      [
        { from: 'uuid-1', to: 'uuid-missing' },
        { from: 'uuid-missing', to: 'uuid-1' },
      ],
    )

    // Carrying a broken reference into the copy would fail the insert later.
    expect(bp.edges).toEqual([])
  })

  it('produces a blueprint that validates', () => {
    const bp = treeToBlueprint(
      tree,
      [
        { id: 'a', title: 'A', description: null, tier: 0, xpValue: 10 },
        { id: 'b', title: 'B', description: null, tier: 1, xpValue: 20 },
      ],
      [{ from: 'a', to: 'b' }],
    )

    expect(validateBlueprint(bp)).toEqual([])
  })

  it('omits a position that was never set', () => {
    const bp = treeToBlueprint(
      tree,
      [{ id: 'a', title: 'A', description: null, tier: 0, xpValue: 10 }],
      [],
    )

    expect('posX' in (bp.nodes[0] ?? {})).toBe(false)
  })
})

describe('forkTitle', () => {
  it('numbers the first fork', () => {
    expect(forkTitle('Jewellery')).toBe('Jewellery (2)')
  })

  it('increments an existing number rather than stacking suffixes', () => {
    expect(forkTitle('Jewellery (2)')).toBe('Jewellery (3)')
    expect(forkTitle('Jewellery (9)')).toBe('Jewellery (10)')
  })

  it('leaves a title that merely contains brackets alone', () => {
    expect(forkTitle('Jewellery (advanced)')).toBe('Jewellery (advanced) (2)')
  })
})
