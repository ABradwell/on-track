import type { NodeStatus } from '@on-track/core'
import { PixelButton, PixelPanel, PixelProgressBar, PixelText } from '@on-track/pixel-ui'
import { router, useLocalSearchParams } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { useCallback, useMemo, useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { SkillTreeCanvas } from '@/canvas/SkillTreeCanvas'
import { useTree } from '@/features/trees/useTree'

const STATUS_LABEL: Record<NodeStatus, string> = {
  locked: 'LOCKED',
  available: 'READY',
  in_progress: 'IN PROGRESS',
  complete: 'COMPLETE',
}

const STATUS_TONE: Record<NodeStatus, string> = {
  locked: 'text-steel',
  available: 'text-sky',
  in_progress: 'text-amber',
  complete: 'text-gold',
}

export default function TreeScreen() {
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { nodes, edges, statuses, completion, isDemo, isLoading, error, setStatus, isSaving } =
    useTree(id ?? null)

  const selected = useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId],
  )

  const prerequisites = useMemo(() => {
    if (!selectedId) return []

    return edges
      .filter((e) => e.to === selectedId)
      .map((e) => nodes.find((n) => n.id === e.from)?.title ?? e.from)
  }, [edges, nodes, selectedId])

  const status: NodeStatus = selectedId ? (statuses[selectedId] ?? 'locked') : 'locked'

  const onAdvance = useCallback(
    (next: NodeStatus) => {
      if (!selectedId) return

      // A node unlocking is the moment worth feeling.
      void Haptics.notificationAsync(
        next === 'complete'
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Warning,
      )
      setStatus(selectedId, next)
    },
    [selectedId, setStatus],
  )

  return (
    <View className="flex-1 bg-void" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-4 py-3">
        <View className="flex-1 pr-3">
          <PixelText variant="title">SKILL TREE</PixelText>
          <PixelProgressBar value={completion.fraction} tone="gold" className="mt-2" />
          <PixelText variant="label" className="mt-1">
            {completion.completed}/{completion.total} · {completion.earnedXp} of{' '}
            {completion.totalXp} XP
          </PixelText>
        </View>
        <View className="flex-row gap-2">
          {!isDemo ? (
            <PixelButton
              label="EDIT"
              tone="ghost"
              onPress={() => router.push(`/tree/${id}/edit`)}
            />
          ) : null}
          <PixelButton label="BACK" tone="ghost" onPress={() => router.back()} />
        </View>
      </View>

      {error ? (
        <View className="px-4 pb-2">
          <PixelPanel tone="slate" className="border-ember">
            <PixelText variant="body" className="text-ember">
              {error.message}
            </PixelText>
          </PixelPanel>
        </View>
      ) : null}

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <PixelText variant="title">LOADING…</PixelText>
        </View>
      ) : (
        <SkillTreeCanvas
          nodes={nodes}
          edges={edges}
          progress={statuses}
          onSelectNode={setSelectedId}
        />
      )}

      <View className="px-4" style={{ paddingBottom: insets.bottom + 16 }}>
        {selected ? (
          <PixelPanel tone="slate">
            <View className="flex-row items-start justify-between">
              <PixelText variant="title" className="flex-1 pr-2">
                {selected.title}
              </PixelText>
              <PixelText variant="label" className={STATUS_TONE[status]}>
                {STATUS_LABEL[status]}
              </PixelText>
            </View>

            {selected.description ? (
              <PixelText variant="body" className="mt-2 text-bone">
                {selected.description}
              </PixelText>
            ) : null}

            <View className="mt-3 flex-row items-center justify-between">
              <PixelText variant="label" className="flex-1 pr-2">
                {prerequisites.length > 0
                  ? `NEEDS ${prerequisites.join(', ')}`
                  : 'NO PREREQUISITES'}
              </PixelText>
              <PixelText variant="body" className="text-gold">
                {selected.xpValue} XP
              </PixelText>
            </View>

            {status === 'available' || status === 'in_progress' ? (
              <View className="mt-4 flex-row gap-2">
                {status === 'available' ? (
                  <PixelButton
                    label="START"
                    tone="ghost"
                    className="flex-1"
                    disabled={isSaving}
                    onPress={() => onAdvance('in_progress')}
                  />
                ) : null}
                <PixelButton
                  label={isSaving ? 'SAVING…' : 'COMPLETE'}
                  className="flex-1"
                  disabled={isSaving}
                  onPress={() => onAdvance('complete')}
                />
              </View>
            ) : null}

            {status === 'complete' ? (
              <PixelButton
                label="UNDO"
                tone="ghost"
                className="mt-4"
                disabled={isSaving}
                onPress={() => onAdvance('available')}
              />
            ) : null}
          </PixelPanel>
        ) : (
          <PixelPanel tone="ink" raised={false}>
            <PixelText variant="body">
              {isDemo
                ? 'Placeholder tree. Pinch to zoom, drag to pan, tap a node.'
                : 'Pinch to zoom, drag to pan. Gold connectors show what is unlocked.'}
            </PixelText>
          </PixelPanel>
        )}
      </View>
    </View>
  )
}
