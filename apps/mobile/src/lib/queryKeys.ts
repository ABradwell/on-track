/**
 * Query keys in one place.
 *
 * Invalidation is only correct if the key used to write matches the key used to
 * read, exactly. Spelling them out at each call site is how that quietly stops
 * being true.
 */
export const queryKeys = {
  planInputs: (userId: string | null) => ['plan-inputs', userId] as const,
  treeContents: (treeId: string | null) => ['tree-contents', treeId] as const,
  treeProgress: (treeId: string | null, userId: string | null) =>
    ['tree-progress', treeId, userId] as const,
  trees: () => ['trees'] as const,
  treeBlueprint: (treeId: string) => ['tree-blueprint', treeId] as const,
  player: (userId: string | null) => ['player', userId] as const,
  social: (userId: string | null) => ['social', userId] as const,
  activity: (userId: string | null) => ['activity', userId] as const,
}
