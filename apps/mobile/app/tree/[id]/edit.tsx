import { PixelButton, PixelInput, PixelPanel, PixelSelect, PixelText } from '@on-track/pixel-ui'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  useCreateEdge,
  useCreateNode,
  useDeleteEdge,
  useDeleteNode,
  useUpdateNode,
} from '@/features/trees/mutations'
import { useTree, type TreeNodeView } from '@/features/trees/useTree'

function NodeEditor({
  treeId,
  node,
  others,
  prerequisites,
}: {
  treeId: string
  node: TreeNodeView
  others: TreeNodeView[]
  prerequisites: TreeNodeView[]
}) {
  const update = useUpdateNode(treeId)
  const remove = useDeleteNode(treeId)
  const link = useCreateEdge(treeId)
  const unlink = useDeleteEdge(treeId)

  const [title, setTitle] = useState(node.title)
  const [xp, setXp] = useState(String(node.xpValue))
  const [expanded, setExpanded] = useState(false)

  const prerequisiteIds = new Set(prerequisites.map((p) => p.id))
  const candidates = others.filter((other) => !prerequisiteIds.has(other.id))

  const dirty = title !== node.title || xp !== String(node.xpValue)
  const xpValue = Number(xp)
  const xpValid = Number.isInteger(xpValue) && xpValue >= 0

  const error = link.error ?? unlink.error ?? update.error ?? remove.error

  return (
    <PixelPanel>
      <View className="flex-row items-center justify-between">
        <PixelText variant="title" className="flex-1 pr-2">
          {node.title}
        </PixelText>
        <PixelButton
          label={expanded ? 'CLOSE' : 'EDIT'}
          tone="ghost"
          onPress={() => setExpanded((open) => !open)}
        />
      </View>

      <PixelText variant="body" tone="steel" className="mt-1">
        {node.xpValue} XP
        {prerequisites.length > 0
          ? ` · needs ${prerequisites.map((p) => p.title).join(', ')}`
          : ' · no prerequisites'}
      </PixelText>

      {expanded ? (
        <View className="mt-4">
          <PixelInput label="NAME" value={title} onChangeText={setTitle} />
          <PixelInput
            label="XP"
            value={xp}
            onChangeText={setXp}
            keyboardType="number-pad"
            numeric
            className="mt-4"
            {...(xpValid ? {} : { error: 'Whole numbers only' })}
          />

          <PixelButton
            label={update.isPending ? 'SAVING…' : 'SAVE CHANGES'}
            className="mt-4"
            disabled={!dirty || !xpValid || update.isPending}
            onPress={() =>
              update.mutate({ nodeId: node.id, changes: { title: title.trim(), xpValue } })
            }
          />

          {prerequisites.length > 0 ? (
            <View className="mt-5">
              <PixelText variant="label">PREREQUISITES</PixelText>
              {prerequisites.map((prerequisite) => (
                <View key={prerequisite.id} className="mt-2 flex-row items-center justify-between">
                  <PixelText variant="body" tone="bone" className="flex-1 pr-2">
                    {prerequisite.title}
                  </PixelText>
                  <PixelButton
                    label="UNLINK"
                    tone="ghost"
                    disabled={unlink.isPending}
                    onPress={() => unlink.mutate({ from: prerequisite.id, to: node.id })}
                  />
                </View>
              ))}
            </View>
          ) : null}

          {candidates.length > 0 ? (
            <View className="mt-5">
              <PixelSelect
                label="ADD A PREREQUISITE"
                value=""
                options={candidates.map((other) => ({
                  value: other.id,
                  label: other.title.toUpperCase(),
                }))}
                onChange={(fromId) => link.mutate({ from: fromId, to: node.id })}
                scroll
              />
              <PixelText variant="body" tone="steel" className="mt-2">
                A skill can need several. All of them must be complete before it unlocks.
              </PixelText>
            </View>
          ) : null}

          <PixelButton
            label={remove.isPending ? 'DELETING…' : 'DELETE SKILL'}
            tone="danger"
            className="mt-5"
            disabled={remove.isPending}
            onPress={() => remove.mutate(node.id)}
          />

          {error ? (
            <PixelText variant="body" tone="ember" className="mt-3">
              {error.message}
            </PixelText>
          ) : null}
        </View>
      ) : null}
    </PixelPanel>
  )
}

export default function EditTreeScreen() {
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const treeId = id ?? ''

  const { nodes, edges, isLoading, error } = useTree(treeId)
  const create = useCreateNode(treeId)

  const [name, setName] = useState('')
  const [xp, setXp] = useState('20')

  const prerequisitesByNode = useMemo(() => {
    const map = new Map<string, TreeNodeView[]>()

    for (const node of nodes) {
      map.set(
        node.id,
        edges
          .filter((edge) => edge.to === node.id)
          .map((edge) => nodes.find((n) => n.id === edge.from))
          .filter((n): n is TreeNodeView => n !== undefined),
      )
    }

    return map
  }, [nodes, edges])

  const xpValue = Number(xp)
  const canAdd = name.trim() !== '' && Number.isInteger(xpValue) && xpValue >= 0

  return (
    <ScrollView
      className="flex-1 bg-void"
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingTop: insets.top + 48,
        // 96px of empty ground below the last element. The page margin is the
        // cheapest way to stop a screen feeling crowded at the bottom.
        paddingBottom: insets.bottom + 96,
        // 24px binds a group. Section roots add mt-12 on top for the wider
        // break, so there are two intervals rather than one uniform gap — which
        // is what let a border become the only available separator before.
        gap: 24,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-end justify-between">
        <View>
          <PixelText variant="display">EDIT</PixelText>
          <PixelText variant="label" className="mt-1">
            {nodes.length} skills
          </PixelText>
        </View>
        <PixelButton label="DONE" tone="ghost" onPress={() => router.back()} />
      </View>

      {error ? (
        <PixelPanel tone="slate" borderTone="ember">
          <PixelText variant="body" tone="ember">
            {error.message}
          </PixelText>
        </PixelPanel>
      ) : null}

      <PixelPanel>
        <PixelText variant="title">ADD A SKILL</PixelText>

        <PixelInput
          label="NAME"
          value={name}
          onChangeText={setName}
          placeholder="Stone setting"
          className="mt-3"
        />
        <PixelInput
          label="XP"
          value={xp}
          onChangeText={setXp}
          keyboardType="number-pad"
          numeric
          className="mt-4"
        />
        <PixelText variant="body" tone="steel" className="mt-2">
          Weight harder skills higher. Tree progress is measured in XP, not in how many boxes are
          ticked.
        </PixelText>

        <PixelButton
          label={create.isPending ? 'ADDING…' : 'ADD'}
          className="mt-4"
          disabled={!canAdd || create.isPending}
          onPress={() =>
            create.mutate(
              { title: name.trim(), xpValue },
              {
                onSuccess: () => {
                  setName('')
                  setXp('20')
                },
              },
            )
          }
        />

        {create.error ? (
          <PixelText variant="body" tone="ember" className="mt-2">
            {create.error.message}
          </PixelText>
        ) : null}
      </PixelPanel>

      {isLoading ? (
        <PixelPanel tone="ink" raised={false}>
          <PixelText variant="body">Loading…</PixelText>
        </PixelPanel>
      ) : (
        nodes.map((node) => (
          <NodeEditor
            key={node.id}
            treeId={treeId}
            node={node}
            others={nodes.filter((other) => other.id !== node.id)}
            prerequisites={prerequisitesByNode.get(node.id) ?? []}
          />
        ))
      )}
    </ScrollView>
  )
}
