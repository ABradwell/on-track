import type { NodeStatus } from '@on-track/core'
import { PixelButton, PixelPanel, PixelText } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { SkillTreeCanvas } from '@/canvas/SkillTreeCanvas'
import {
  JEWELLERY_EDGES,
  JEWELLERY_NODES,
  JEWELLERY_PROGRESS,
} from '@/features/trees/jewelleryTree'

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
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = useMemo(
    () => JEWELLERY_NODES.find((n) => n.id === selectedId) ?? null,
    [selectedId],
  )

  const prerequisites = useMemo(() => {
    if (!selectedId) return []

    return JEWELLERY_EDGES.filter((e) => e.to === selectedId).map(
      (e) => JEWELLERY_NODES.find((n) => n.id === e.from)?.title ?? e.from,
    )
  }, [selectedId])

  const status: NodeStatus = selectedId ? (JEWELLERY_PROGRESS[selectedId] ?? 'locked') : 'locked'

  return (
    <View className="flex-1 bg-void" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-4 py-3">
        <View>
          <PixelText variant="title">JEWELLERY</PixelText>
          <PixelText variant="label" className="mt-1">
            Tap a node
          </PixelText>
        </View>
        <PixelButton label="PLAN" tone="ghost" onPress={() => router.push('/')} />
      </View>

      <SkillTreeCanvas
        nodes={JEWELLERY_NODES}
        edges={JEWELLERY_EDGES}
        progress={JEWELLERY_PROGRESS}
        onSelectNode={setSelectedId}
      />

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

            <PixelText variant="body" className="mt-2 text-bone">
              {selected.description}
            </PixelText>

            <View className="mt-3 flex-row items-center justify-between">
              <PixelText variant="label">
                {prerequisites.length > 0
                  ? `NEEDS ${prerequisites.join(', ')}`
                  : 'NO PREREQUISITES'}
              </PixelText>
              <PixelText variant="body" className="text-gold">
                {selected.xpValue} XP
              </PixelText>
            </View>
          </PixelPanel>
        ) : (
          <PixelPanel tone="ink" raised={false}>
            <PixelText variant="body">
              Pinch to zoom, drag to pan. Gold connectors show what is already unlocked.
            </PixelText>
          </PixelPanel>
        )}
      </View>
    </View>
  )
}
