import {
  Canvas,
  Circle,
  Group,
  Path,
  Skia,
  Text as SkiaText,
  useFont,
  type SkPath,
} from '@shopify/react-native-skia'
import {
  deriveRoutes,
  layoutRadial,
  type NodeStatus,
  type Point,
  type TreeEdge,
  type TreeNode,
} from '@on-track/core'
import { COLORS, type PaletteName } from '@on-track/pixel-ui'
import { useCallback, useMemo, useState } from 'react'
import { View, type LayoutChangeEvent } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { runOnJS, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated'

import FONT from '@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'

/**
 * The skill tree as a transit map.
 *
 * One hub in the middle and a route fanning out for each way the tree branches,
 * each in its own colour. The decomposition is `deriveRoutes` in core, which
 * models a route as a chain of edges rather than a set of nodes — so a spur
 * records that it leaves Metal Types rather than the hub, and no line asserts a
 * prerequisite that does not exist.
 *
 * Radius comes from longest-path depth, so a station always sits further out
 * than everything it depends on. Reading outward is reading forward.
 */

/** Distance between depth rings. */
const RING = 96
const STATION_R = 13
const HUB_R = 20
const LINE_W = 7
const FONT_SIZE = 12
const LABEL_GAP = 17
/** Corner radius on the dog-leg elbow. */
const ELBOW = 14

/** Far enough out to take in a whole tree; shapes still read, labels get small. */
const MIN_SCALE = 0.35
const MAX_SCALE = 3
/**
 * Where a tree opens. Not a fit-to-screen: a four-deep tree only fits a phone
 * at about a third scale, which puts the labels at 4pt. A map is meant to be
 * panned, so it opens readable and centred on the hub instead.
 */
const OPENING_SCALE = 0.8

/*
  Zoom used to snap to half steps, because pixel art drawn at 1.37x lands sprite
  edges on fractional device pixels and turns to mush. Nothing here is a sprite
  any more — circles, strokes and text are all resolution independent — so the
  snap bought nothing and actively broke fitting, by rounding a 0.32 fit up to
  the 0.5 floor and pushing the outermost stations off screen.
*/

/** Generous enough to tap a 26px circle without hunting for it. */
const TAP_R = STATION_R + 14

/** Move `corner` back toward `from` by `distance`, without overshooting. */
function retreat(from: Point, corner: Point, distance: number): Point {
  const dx = corner.x - from.x
  const dy = corner.y - from.y
  const length = Math.hypot(dx, dy)
  if (length <= 0.001) return corner
  const t = Math.min(distance, length / 2) / length
  return { x: corner.x - dx * t, y: corner.y - dy * t }
}

/**
 * A single 90-degree turn with a rounded corner.
 *
 * This is the move that makes a transit map readable: every segment is
 * vertical, horizontal or one elbow, so the eye follows a line through a
 * crossing instead of losing it. The corner takes whichever axis the segment
 * travels furthest along, which keeps the long leg pointing where the route is
 * actually going.
 */
function elbow(builder: ReturnType<typeof Skia.PathBuilder.Make>, p: Point, q: Point) {
  const corner: Point =
    Math.abs(q.y - p.y) >= Math.abs(q.x - p.x) ? { x: p.x, y: q.y } : { x: q.x, y: p.y }

  const into = retreat(p, corner, ELBOW)
  const outOf = retreat(q, corner, ELBOW)

  builder.moveTo(p.x, p.y)
  builder.lineTo(into.x, into.y)
  builder.quadTo(corner.x, corner.y, outOf.x, outOf.y)
  builder.lineTo(q.x, q.y)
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

  const map = useMemo(() => deriveRoutes(nodes, edges), [nodes, edges])
  const layout = useMemo(() => layoutRadial(nodes, map, { ring: RING }), [nodes, map])

  /**
   * One path per route, plus one for every dormant route and one for all the
   * connectors. Batching by colour keeps the element count in the low tens
   * rather than one per edge, and this Group re-draws on every pan frame.
   */
  const lines = useMemo(() => {
    const out: { key: string; path: SkPath; colour: string; dormant: boolean }[] = []

    for (const route of map.routes) {
      const live = Skia.PathBuilder.Make()
      const dead = Skia.PathBuilder.Make()
      let hasLive = false
      let hasDead = false

      for (const edge of route.edges) {
        const p = layout.positions[edge.from]
        const q = layout.positions[edge.to]
        if (!p || !q) continue

        // A segment is lit once the station it leads to has been reached.
        const reached = progress[edge.to] !== undefined && progress[edge.to] !== 'locked'
        elbow(reached ? live : dead, p, q)
        if (reached) hasLive = true
        else hasDead = true
      }

      const colour = COLORS[route.colour as PaletteName]
      if (hasLive)
        out.push({ key: `${route.id}-live`, path: live.detach(), colour, dormant: false })
      if (hasDead) out.push({ key: `${route.id}-dead`, path: dead.detach(), colour, dormant: true })
    }

    return out
  }, [map, layout.positions, progress])

  /** The edges that belong to no route: what makes this a graph, not a forest. */
  const connectors = useMemo(() => {
    const builder = Skia.PathBuilder.Make()
    let any = false

    for (const edge of map.connectors) {
      const p = layout.positions[edge.from]
      const q = layout.positions[edge.to]
      if (!p || !q) continue
      elbow(builder, p, q)
      any = true
    }

    return any ? builder.detach() : null
  }, [map.connectors, layout.positions])

  const stations = useMemo(() => {
    const interchanges = new Set(map.interchanges)
    const roots = new Set(map.roots)

    return nodes.flatMap((node) => {
      const at = layout.positions[node.id]
      if (!at) return []

      const status = progress[node.id] ?? 'locked'
      const isHub = roots.has(node.id)
      const routeId = map.routeOfNode[node.id]
      const route = map.routes.find((r) => r.id === routeId)
      const colour = isHub ? COLORS.gold : COLORS[(route?.colour ?? 'steel') as PaletteName]

      /*
        Route owns hue, so state has to be carried by shape: solid is complete,
        a ring is available, a dimmed hollow ring is locked, and an amber pip
        means in progress. It survives greyscale, and it leaves gold meaning
        only one thing on this screen — the hub.
      */
      const solid = isHub || status === 'complete'

      /*
        Labels sit tangentially, beside the line rather than below the station.
        Below puts them straight on top of the route wherever it carries on
        outward, which on the device was the single worst thing about the first
        pass. The tangent is always clear because a route runs radially.
      */
      const radius = Math.hypot(at.x, at.y)
      const tangent = radius > 0.001 ? { x: at.y / radius, y: -at.x / radius } : { x: 0, y: 1 }

      return [
        {
          id: node.id,
          at,
          colour,
          radius: isHub ? HUB_R : STATION_R,
          fill: solid ? colour : COLORS.void,
          opacity: status === 'locked' && !isHub ? 0.45 : 1,
          pip: status === 'in_progress',
          interchange: interchanges.has(node.id),
          label: node.title,
          labelTone: status === 'locked' && !isHub ? COLORS.steel : COLORS.bone,
          labelAt: {
            x: at.x + tangent.x * ((isHub ? HUB_R : STATION_R) + LABEL_GAP),
            y: at.y + tangent.y * ((isHub ? HUB_R : STATION_R) + LABEL_GAP) + FONT_SIZE / 3,
          },
          /** Anchor away from the hub so the text never runs back over the map. */
          labelAlign: tangent.x >= 0 ? ('start' as const) : ('end' as const),
        },
      ]
    })
  }, [nodes, layout.positions, progress, map])

  const onCanvasLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout
      if (centred || width <= 0 || height <= 0) return

      // Centre on the hub, which is the origin, and open at a scale where the
      // labels can be read. Small trees end up fully visible anyway; large ones
      // are panned, which is what a map is for.
      const room = Math.min(width, height) * 0.34
      const fitted = layout.extent > 0 ? room / layout.extent : 1

      scale.value = Math.min(OPENING_SCALE, Math.max(MIN_SCALE, fitted))
      translateX.value = width / 2
      translateY.value = height / 2
      setCentred(true)
    },
    // Shared values are stable refs for the life of the component. Listing them
    // as dependencies makes the compiler treat writing to them as mutating a
    // hook argument, which is exactly what they are designed for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [centred, layout.extent],
  )

  /** Screen point to world point, then nearest station within the tap radius. */
  const selectAt = useCallback(
    (worldX: number, worldY: number) => {
      let best: { id: string; distance: number } | undefined

      for (const node of nodes) {
        const at = layout.positions[node.id]
        if (!at) continue
        const distance = Math.hypot(worldX - at.x, worldY - at.y)
        if (distance <= TAP_R && (!best || distance < best.distance)) {
          best = { id: node.id, distance }
        }
      }

      if (best) onSelectNode?.(best.id)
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
      // Only correct an overshoot; otherwise leave the zoom exactly where it
      // was let go.
      const clamped = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale.value))
      if (clamped !== scale.value) scale.value = withTiming(clamped, { duration: 120 })
    })

  const tap = Gesture.Tap().onEnd((event) => {
    // Skia has no scene-graph hit testing. With the layout already in memory,
    // converting to world space and testing distance is a few lines.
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

  return (
    <View className="flex-1" onLayout={onCanvasLayout}>
      <GestureDetector gesture={gesture}>
        <Canvas style={{ flex: 1 }}>
          <Group transform={transform}>
            {connectors ? (
              <Path
                path={connectors}
                style="stroke"
                strokeWidth={2}
                strokeCap="round"
                strokeJoin="round"
                color={COLORS.bone}
                opacity={0.16}
              />
            ) : null}

            {lines.map((line) => (
              <Path
                key={line.key}
                path={line.path}
                style="stroke"
                strokeWidth={LINE_W}
                strokeCap="round"
                strokeJoin="round"
                color={line.colour}
                opacity={line.dormant ? 0.3 : 0.85}
              />
            ))}

            {stations.map((station) => (
              <Group key={station.id}>
                {/* Punch the line out from under the station so a route passing
                    behind one does not show through its middle. */}
                <Circle
                  cx={station.at.x}
                  cy={station.at.y}
                  r={station.radius + 3}
                  color={COLORS.void}
                />
                <Circle
                  cx={station.at.x}
                  cy={station.at.y}
                  r={station.radius}
                  color={station.fill}
                  opacity={station.opacity}
                />
                <Circle
                  cx={station.at.x}
                  cy={station.at.y}
                  r={station.radius}
                  style="stroke"
                  strokeWidth={4}
                  color={station.colour}
                  opacity={station.opacity}
                />
                {station.interchange ? (
                  <Circle
                    cx={station.at.x}
                    cy={station.at.y}
                    r={station.radius - 6}
                    color={COLORS.void}
                    opacity={station.opacity}
                  />
                ) : null}
                {station.pip ? (
                  <Circle cx={station.at.x} cy={station.at.y} r={5} color={COLORS.amber} />
                ) : null}

                {font ? (
                  <SkiaText
                    x={
                      station.labelAt.x -
                      (station.labelAlign === 'end' ? font.measureText(station.label).width : 0)
                    }
                    y={station.labelAt.y}
                    text={station.label}
                    font={font}
                    color={station.labelTone}
                  />
                ) : null}
              </Group>
            ))}
          </Group>
        </Canvas>
      </GestureDetector>
    </View>
  )
}
