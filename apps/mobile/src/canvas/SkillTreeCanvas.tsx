import {
  Canvas,
  Group,
  Path,
  Rect,
  Skia,
  Text as SkiaText,
  useFont,
} from '@shopify/react-native-skia'
import { layoutDag, type NodeStatus, type TreeEdge, type TreeNode } from '@on-track/core'
import { COLORS, NODE_STATE_COLORS } from '@on-track/pixel-ui'
import { useCallback, useMemo, useState } from 'react'
import { View, type LayoutChangeEvent } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { runOnJS, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated'

import FONT from '@expo-google-fonts/press-start-2p/400Regular/PressStart2P_400Regular.ttf'

const NODE_WIDTH = 104
const NODE_HEIGHT = 68
const GAP_X = 28
const GAP_Y = 56
const BORDER = 4
const FONT_SIZE = 8

const MIN_SCALE = 0.5
const MAX_SCALE = 3
/**
 * Zoom snaps to half steps. Pixel art drawn at 1.37x lands sprite edges on
 * fractional device pixels and turns to mush; half steps keep it crisp.
 */
const SCALE_STEP = 0.5

/**
 * Press Start 2P is monospaced with an advance width equal to the em size, so
 * character width is exactly the font size. That makes wrapping a division
 * rather than a text measurement, and it is exact rather than approximate.
 */
const charsPerLine = Math.floor((NODE_WIDTH - BORDER * 4) / FONT_SIZE)

function wrapLabel(label: string, maxLines = 2): string[] {
  const words = label.toUpperCase().split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= charsPerLine) {
      current = candidate
      continue
    }
    if (current) lines.push(current)
    current = word
  }
  if (current) lines.push(current)

  if (lines.length <= maxLines) return lines

  // Too long to fit: keep what fits and mark the truncation.
  const kept = lines.slice(0, maxLines)
  const last = kept[maxLines - 1]!
  kept[maxLines - 1] = `${last.slice(0, Math.max(0, charsPerLine - 1))}…`
  return kept
}

export interface SkillTreeCanvasProps {
  nodes: TreeNode[]
  edges: TreeEdge[]
  progress: Record<string, NodeStatus>
  onSelectNode?: (nodeId: string) => void
}

export function SkillTreeCanvas({ nodes, edges, progress, onSelectNode }: SkillTreeCanvasProps) {
  const font = useFont(FONT, FONT_SIZE)

  const translateX = useSharedValue(0)
  const translateY = useSharedValue(0)
  const scale = useSharedValue(1)
  const [centred, setCentred] = useState(false)

  const layout = useMemo(
    () =>
      layoutDag(nodes, edges, {
        nodeWidth: NODE_WIDTH,
        nodeHeight: NODE_HEIGHT,
        gapX: GAP_X,
        gapY: GAP_Y,
        orientation: 'vertical',
      }),
    [nodes, edges],
  )

  const labels = useMemo(
    () => Object.fromEntries(nodes.map((n) => [n.id, wrapLabel(n.title)])),
    [nodes],
  )

  const onCanvasLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width } = event.nativeEvent.layout

      // Centre the tree horizontally the first time we know how big we are.
      if (centred || width <= 0) return

      translateX.value = (width - layout.width) / 2
      translateY.value = GAP_Y
      setCentred(true)
    },
    // Shared values are stable refs for the life of the component. Listing
    // them as dependencies makes the compiler treat writing to them as
    // mutating a hook argument, which is exactly what they are designed for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [centred, layout.width],
  )

  /** Screen point to world point, then a rect test against the layout. */
  const selectAt = useCallback(
    (worldX: number, worldY: number) => {
      const hit = nodes.find((node) => {
        const pos = layout.positions[node.id]
        if (!pos) return false

        return (
          worldX >= pos.x &&
          worldX <= pos.x + NODE_WIDTH &&
          worldY >= pos.y &&
          worldY <= pos.y + NODE_HEIGHT
        )
      })

      if (hit) onSelectNode?.(hit.id)
    },
    [layout.positions, nodes, onSelectNode],
  )

  const pan = Gesture.Pan().onChange((event) => {
    translateX.value += event.changeX
    translateY.value += event.changeY
  })

  const pinch = Gesture.Pinch()
    .onChange((event) => {
      const next = scale.value * event.scaleChange
      scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next))
    })
    .onEnd(() => {
      const snapped = Math.round(scale.value / SCALE_STEP) * SCALE_STEP
      scale.value = withTiming(Math.min(MAX_SCALE, Math.max(MIN_SCALE, snapped)), {
        duration: 120,
      })
    })

  const tap = Gesture.Tap().onEnd((event) => {
    // Skia has no scene-graph hit testing. With the layout already in memory,
    // converting to world space and testing rects is a few lines.
    const worldX = (event.x - translateX.value) / scale.value
    const worldY = (event.y - translateY.value) / scale.value
    runOnJS(selectAt)(worldX, worldY)
  })

  const gesture = Gesture.Race(tap, Gesture.Simultaneous(pan, pinch))

  const transform = useDerivedValue(() => [
    { translateX: translateX.value },
    { translateY: translateY.value },
    { scale: scale.value },
  ])

  /**
   * Edges as stepped orthogonal paths. Right angles read as far more 8-bit
   * than bezier curves, which immediately look modern.
   */
  const edgePaths = useMemo(() => {
    return edges.flatMap((edge) => {
      const from = layout.positions[edge.from]
      const to = layout.positions[edge.to]
      if (!from || !to) return []

      const startX = from.x + NODE_WIDTH / 2
      const startY = from.y + NODE_HEIGHT
      const endX = to.x + NODE_WIDTH / 2
      const endY = to.y
      const midY = startY + (endY - startY) / 2

      const path = Skia.Path.Make()
      path.moveTo(startX, startY)
      path.lineTo(startX, midY)
      path.lineTo(endX, midY)
      path.lineTo(endX, endY)

      // An edge is "charged" once its prerequisite is done, which makes the
      // unlocked frontier readable at a glance.
      const energised = progress[edge.from] === 'complete'

      return [{ key: `${edge.from}->${edge.to}`, path, energised }]
    })
  }, [edges, layout.positions, progress])

  return (
    <View className="flex-1" onLayout={onCanvasLayout}>
      <GestureDetector gesture={gesture}>
        <Canvas style={{ flex: 1 }}>
          <Group transform={transform}>
            {edgePaths.map((edge) => (
              <Path
                key={edge.key}
                path={edge.path}
                style="stroke"
                strokeWidth={edge.energised ? 4 : 2}
                color={edge.energised ? COLORS.gold : COLORS.steel}
              />
            ))}

            {nodes.map((node) => {
              const pos = layout.positions[node.id]
              if (!pos) return null

              const status = progress[node.id] ?? 'locked'
              const palette = NODE_STATE_COLORS[status]
              const lines = labels[node.id] ?? []

              return (
                <Group key={node.id}>
                  {/* Hard offset shadow, never blurred. */}
                  <Rect
                    x={pos.x + BORDER}
                    y={pos.y + BORDER}
                    width={NODE_WIDTH}
                    height={NODE_HEIGHT}
                    color={COLORS.void}
                  />
                  <Rect
                    x={pos.x}
                    y={pos.y}
                    width={NODE_WIDTH}
                    height={NODE_HEIGHT}
                    color={palette.fill}
                  />
                  <Rect
                    x={pos.x}
                    y={pos.y}
                    width={NODE_WIDTH}
                    height={NODE_HEIGHT}
                    style="stroke"
                    strokeWidth={BORDER}
                    color={palette.border}
                  />

                  {font
                    ? lines.map((line, index) => (
                        <SkiaText
                          key={`${node.id}-line-${index}`}
                          x={pos.x + (NODE_WIDTH - line.length * FONT_SIZE) / 2}
                          y={
                            pos.y +
                            NODE_HEIGHT / 2 +
                            FONT_SIZE / 2 +
                            (index - (lines.length - 1) / 2) * (FONT_SIZE + 4)
                          }
                          text={line}
                          font={font}
                          color={palette.text}
                        />
                      ))
                    : null}
                </Group>
              )
            })}
          </Group>
        </Canvas>
      </GestureDetector>
    </View>
  )
}
