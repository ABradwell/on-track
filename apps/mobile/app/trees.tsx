import { TEMPLATES, type TreeBlueprint } from '@on-track/core'
import { PixelButton, PixelPanel, PixelText } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useCreateFromTemplate, useDeleteTree, useForkTree } from '@/features/trees/mutations'
import { useTrees } from '@/features/trees/useTrees'

function TemplateCard({ template }: { template: TreeBlueprint }) {
  const create = useCreateFromTemplate()
  const { isDemo } = useTrees()

  const convergences = new Map<string, number>()
  for (const edge of template.edges) {
    convergences.set(edge.to, (convergences.get(edge.to) ?? 0) + 1)
  }
  const webbed = [...convergences.values()].filter((count) => count > 1).length

  return (
    <PixelPanel>
      <PixelText variant="title">{template.title}</PixelText>
      {template.description ? (
        <PixelText variant="body" className="mt-2 text-bone">
          {template.description}
        </PixelText>
      ) : null}

      <PixelText variant="label" className="mt-3">
        {template.nodes.length} SKILLS · {webbed} CONVERGE
      </PixelText>

      <PixelButton
        label={create.isPending ? 'ADDING…' : 'USE THIS'}
        className="mt-4"
        disabled={isDemo || create.isPending}
        onPress={() =>
          create.mutate(template, { onSuccess: (treeId) => router.push(`/tree/${treeId}`) })
        }
      />

      {create.error ? (
        <PixelText variant="body" className="mt-2 text-ember">
          {create.error.message}
        </PixelText>
      ) : null}
    </PixelPanel>
  )
}

export default function TreesScreen() {
  const insets = useSafeAreaInsets()
  const { trees, isDemo, isLoading, error } = useTrees()
  const fork = useForkTree()
  const remove = useDeleteTree()

  return (
    <ScrollView
      className="flex-1 bg-void"
      contentContainerStyle={{
        padding: 16,
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 32,
        gap: 16,
      }}
    >
      <View className="flex-row items-end justify-between">
        <PixelText variant="display">TREES</PixelText>
        <PixelButton label="BACK" tone="ghost" onPress={() => router.back()} />
      </View>

      {isDemo ? (
        <PixelPanel tone="slate" className="border-arcane">
          <PixelText variant="body" className="text-arcane">
            Placeholder mode. You can explore the seeded tree, but saving needs Supabase.
          </PixelText>
          <PixelButton
            label="OPEN PLACEHOLDER TREE"
            className="mt-3"
            onPress={() => router.push('/tree/demo')}
          />
        </PixelPanel>
      ) : null}

      {error ? (
        <PixelPanel tone="slate" className="border-ember">
          <PixelText variant="body" className="text-ember">
            {error.message}
          </PixelText>
        </PixelPanel>
      ) : null}

      {!isDemo ? (
        <View className="gap-3">
          <PixelText variant="title">YOURS</PixelText>

          {isLoading ? (
            <PixelPanel tone="ink" raised={false}>
              <PixelText variant="body">Loading…</PixelText>
            </PixelPanel>
          ) : trees.length === 0 ? (
            <PixelPanel tone="ink" raised={false}>
              <PixelText variant="body">
                No trees yet. Start from a template below, or build one from scratch.
              </PixelText>
            </PixelPanel>
          ) : (
            trees.map((tree) => (
              <PixelPanel key={tree.id}>
                <PixelText variant="title">{tree.title}</PixelText>
                {tree.description ? (
                  <PixelText variant="body" className="mt-1 text-bone">
                    {tree.description}
                  </PixelText>
                ) : null}

                <View className="mt-4 flex-row gap-2">
                  <PixelButton
                    label="OPEN"
                    className="flex-1"
                    onPress={() => router.push(`/tree/${tree.id}`)}
                  />
                  <PixelButton
                    label="FORK"
                    tone="ghost"
                    disabled={fork.isPending}
                    onPress={() =>
                      fork.mutate(
                        { treeId: tree.id, title: tree.title },
                        { onSuccess: (id) => router.push(`/tree/${id}/edit`) },
                      )
                    }
                  />
                  <PixelButton
                    label="DELETE"
                    tone="danger"
                    disabled={remove.isPending}
                    onPress={() => remove.mutate(tree.id)}
                  />
                </View>
              </PixelPanel>
            ))
          )}

          {(fork.error ?? remove.error) ? (
            <PixelPanel tone="slate" className="border-ember">
              <PixelText variant="body" className="text-ember">
                {(fork.error ?? remove.error)?.message}
              </PixelText>
            </PixelPanel>
          ) : null}
        </View>
      ) : null}

      <View className="gap-3">
        <PixelText variant="title">TEMPLATES</PixelText>
        <PixelText variant="body" className="text-steel">
          A copy becomes yours to edit. Progress is tracked per person, so you and your partner can
          work the same tree at your own pace.
        </PixelText>

        {TEMPLATES.map((template) => (
          <TemplateCard key={template.title} template={template} />
        ))}
      </View>
    </ScrollView>
  )
}
