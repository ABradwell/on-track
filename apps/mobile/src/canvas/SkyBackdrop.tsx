import {
  Canvas,
  ImageFormat,
  LinearGradient,
  Path,
  Rect,
  Skia,
  TileMode,
  vec,
  type SkImage,
  type SkPath,
  type SkPathBuilder,
} from '@shopify/react-native-skia'
import { COLORS, SKY } from '@on-track/pixel-ui'
import { useMemo } from 'react'
import { Image as RNImage, PixelRatio, useWindowDimensions } from 'react-native'

/**
 * The dusk field behind every screen.
 *
 * One Skia Canvas, mounted once in `app/_layout.tsx`, never remounted on
 * navigation and never scrolled: content moves through a fixed atmosphere.
 * Skia rather than a gradient library because only Skia can draw the ramp, the
 * dither, the ridge and the window lights in a single pass, and because it is
 * already a dependency — this adds no native module and needs no prebuild.
 *
 * Every shape is arithmetic from a fixed seed, so the illustration costs no
 * artwork and is identical on every launch and every device.
 */

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const

/** 4px is the dither cell and the smallest unit anything here is drawn on. */
const CELL = 4
/** The ridge steps in 8px treads, which is what makes it read as pixel art. */
const TREAD = 8

/**
 * Bayer 4x4 ordered dither. Comparing a cell's threshold against a target
 * density is what turns a smooth ramp into stepped pixel shading, and it is
 * also insurance: a five-stop gradient across 2400 device pixels will band
 * visibly on a cheap Android panel, and dithering hides that.
 */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]

/** Where the ramp is broken into visible steps. Five, so no one seam is the event. */
const DITHER_AT = [0.24, 0.41, 0.57, 0.72, 0.86]
/** Rows per wedge. Ten 4px rows is 40px of transition, enough to read as steps. */
const DITHER_ROWS = 10

/**
 * A seeded linear congruential generator.
 *
 * `Math.random` would re-roll the star field on every re-render, so the sky
 * would shimmer whenever a query resolved. Everything random here is drawn from
 * this instead, once, inside a `useMemo`.
 */
function lcg(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 0x100000000
  }
}

function mixHex(a: string, b: string, t: number): string {
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)
  const out = [1, 3, 5]
    .map((at) => Math.round(channel(a, at) + (channel(b, at) - channel(a, at)) * t))
    .map((v) => v.toString(16).padStart(2, '0'))
  return `#${out.join('')}`
}

/**
 * The ramp's colour at a fractional height.
 *
 * Each dither wedge is drawn in the colour of the sky slightly *above* it, so
 * the darker upper tone bleeds downward in visible steps. Dithering in a fixed
 * colour instead — as the first attempt did — paints a lighter shelf across the
 * join and advertises the seam rather than hiding it.
 */
function sampleSky(t: number): string {
  const clamped = Math.min(1, Math.max(0, t))
  let i = 0
  while (i < SKY.positions.length - 2 && clamped > SKY.positions[i + 1]!) i++
  const from = SKY.positions[i]!
  const to = SKY.positions[i + 1]!
  const f = to === from ? 0 : (clamped - from) / (to - from)
  return mixHex(SKY.stops[i]!, SKY.stops[i + 1]!, f)
}

function rect(builder: SkPathBuilder, x: number, y: number, w: number, h: number) {
  builder.addRect(Skia.XYWHRect(Math.round(x), Math.round(y), w, h))
}

/**
 * A ridgeline as value noise: control points every few columns, smoothstepped
 * between, then quantised to whole treads. Interpolating first and quantising
 * last is what gives long shoulders and occasional peaks rather than the
 * uniform jitter a per-column random walk produces.
 */
function ridgeProfile(rand: () => number, columns: number, min: number, max: number): number[] {
  const spacing = 6
  const controls = Array.from(
    { length: Math.ceil(columns / spacing) + 2 },
    () => min + rand() * (max - min),
  )
  const out: number[] = []

  for (let i = 0; i < columns; i++) {
    const t = i / spacing
    const index = Math.floor(t)
    const f = t - index
    const smooth = f * f * (3 - 2 * f)
    const a = controls[index]!
    const b = controls[index + 1]!
    out.push(Math.round((a + (b - a) * smooth) / TREAD) * TREAD)
  }

  return out
}

export function SkyBackdrop() {
  const { width, height } = useWindowDimensions()

  const scene = useMemo(() => {
    // One generator threaded through every layer, so the whole illustration is
    // one deterministic draw rather than several independent ones.
    const rand = lcg(0x0b0a13)

    const columns = Math.ceil(width / TREAD)
    // Valleys sit just past the 0.92 stop so the ramp's first warming shows as
    // glow above the silhouette; the full horizon colour below stays covered.
    const heights = ridgeProfile(rand, columns, height * 0.87, height * 0.93)
    const heightAt = (x: number) =>
      heights[Math.min(columns - 1, Math.max(0, Math.floor(x / TREAD)))]!

    const ridge = Skia.PathBuilder.Make()
    for (let i = 0; i < columns; i++) {
      rect(ridge, i * TREAD, heights[i]!, TREAD, height - heights[i]! + TREAD)
    }

    // Conifers rooted below the ridge line so only their crowns clear it. Drawn
    // before the ridge, so the silhouette cuts their trunks off for free. They
    // have to be tall — a short tree is entirely swallowed, which is what
    // happened at five rows and made the canopy invisible on the device.
    const canopy = Skia.PathBuilder.Make()
    for (let x = -CELL; x < width + CELL; x += CELL * 5) {
      if (rand() > 0.55) continue
      const base = heightAt(x) + CELL * 3
      const rows = 7 + Math.floor(rand() * 4)
      for (let r = 0; r < rows; r++) {
        const w = (r * 2 + 1) * CELL
        rect(canopy, x - w / 2 + CELL / 2, base - (rows - r) * CELL, w, CELL)
      }
    }

    // Eight lit windows on the hillside. This is the app's one small densely
    // detailed subject — the thing the eye lands on after the emptiness.
    const windows = Skia.PathBuilder.Make()
    const townX = width * 0.62
    for (let i = 0; i < 8; i++) {
      const x = townX + (rand() - 0.5) * 120
      rect(windows, x, heightAt(x) + CELL * 2 + Math.floor(rand() * 6) * CELL, CELL, CELL)
    }

    // Plain 2px squares in three brightnesses. The first pass drew the bright
    // tier as a six-pixel cross, which at this size reads as a typed `+` rather
    // than as a star, and a dozen plus signs floating over a ledger is noise.
    const star = (builder: SkPathBuilder, count: number) => {
      for (let i = 0; i < count; i++) {
        // Squaring biases the field hard toward the zenith. Stars low on the
        // screen sit behind body copy, where they read as dirt on the glass.
        rect(builder, rand() * width, height * 0.62 * rand() ** 2, 2, 2)
      }
    }

    const starsFaint = Skia.PathBuilder.Make()
    const starsMid = Skia.PathBuilder.Make()
    const starsBright = Skia.PathBuilder.Make()
    star(starsFaint, 60)
    star(starsMid, 30)
    star(starsBright, 10)

    const wedges = DITHER_AT.map((position) => {
      const builder = Skia.PathBuilder.Make()
      const top = Math.round((height * position) / CELL) * CELL
      for (let r = 0; r < DITHER_ROWS; r++) {
        const density = 0.85 * (1 - r / (DITHER_ROWS - 1))
        for (let c = 0; c * CELL < width; c++) {
          if (BAYER[r % 4]![c % 4]! / 16 >= density) continue
          rect(builder, c * CELL, top + r * CELL, CELL, CELL)
        }
      }
      return { path: builder.detach(), color: sampleSky(position - 0.04) }
    })

    return {
      ridge: ridge.detach(),
      canopy: canopy.detach(),
      windows: windows.detach(),
      starsFaint: starsFaint.detach(),
      starsMid: starsMid.detach(),
      starsBright: starsBright.detach(),
      wedges,
    }
  }, [width, height])

  /**
   * Rasterise the whole field once, then blit the result.
   *
   * Measured on the emulator, scrolling the plan screen six times:
   *
   *   no sky at all          1.6% janky   16ms median
   *   gradient only          5.2% janky   16ms median
   *   ~2,500 declarative rects  40.6% janky   36ms median, 85ms p95
   *   this                   0.5% janky   16ms median
   *
   * The overlay is free and the rects were the entire bill — they were being
   * re-rasterised on every frame. Drawing them once and compositing a single
   * texture costs about 10MB of RGBA at 1080x2400 and buys the field back for
   * nothing.
   *
   * The surface is allocated in physical pixels and the canvas scaled to match,
   * so the blit is 1:1 with the display. Snapshotting at logical size and
   * letting the GPU upscale would soften every pixel edge in the field, which
   * is the one thing this aesthetic cannot afford.
   */
  const raster = useMemo<SkImage | null>(() => {
    const density = PixelRatio.get()
    const surface = Skia.Surface.MakeOffscreen(
      Math.ceil(width * density),
      Math.ceil(height * density),
    )
    if (!surface) return null

    const canvas = surface.getCanvas()
    canvas.scale(density, density)

    const paint = (color: string, opacity = 1) => {
      const p = Skia.Paint()
      p.setColor(Skia.Color(color))
      p.setAlphaf(opacity)
      // Off. Every edge here is axis-aligned and on a whole pixel, so
      // antialiasing can only add half-lit fringes to crisp pixel art.
      p.setAntiAlias(false)
      return p
    }

    const ramp = Skia.Paint()
    ramp.setShader(
      Skia.Shader.MakeLinearGradient(
        vec(0, 0),
        vec(0, height),
        SKY.stops.map((stop) => Skia.Color(stop)),
        [...SKY.positions],
        TileMode.Clamp,
      ),
    )
    canvas.drawRect(Skia.XYWHRect(0, 0, width, height), ramp)

    for (const wedge of scene.wedges) canvas.drawPath(wedge.path, paint(wedge.color))
    canvas.drawPath(scene.starsFaint, paint(COLORS.bone, 0.14))
    canvas.drawPath(scene.starsMid, paint(COLORS.bone, 0.3))
    canvas.drawPath(scene.starsBright, paint(COLORS.bone, 0.6))
    canvas.drawPath(scene.canopy, paint(COLORS.moss, 0.22))
    canvas.drawPath(scene.ridge, paint(COLORS.void))
    canvas.drawPath(scene.windows, paint(COLORS.amber, 0.6))

    // The snapshot is GPU-backed and tied to the offscreen context, so drawing
    // it in the render context produces nothing at all — a silent blank rather
    // than an error. `makeNonTextureImage` copies it to CPU memory, which makes
    // it portable across contexts.
    return surface.makeImageSnapshot().makeNonTextureImage()
  }, [scene, width, height])

  /**
   * Hand the finished field to React Native as an ordinary image.
   *
   * This is not a stylistic choice, it is what makes the frosted panels work.
   * Android's blur renders its target view into a software canvas, and Skia
   * draws through a hardware surface that a software canvas cannot read — so a
   * Skia sky blurs to nothing while every plain view around it blurs perfectly.
   * Proved on the device with a probe of coloured stripes: the stripes blurred,
   * the sky did not.
   *
   * Encoding once at startup turns the sky into something the blur can sample,
   * and it is cheaper to composite than a Canvas besides.
   */
  const uri = useMemo(() => {
    if (!raster) return null
    // ~600ms cold, ~60ms warm, and the PNG lands at 27KB: flat colour and
    // ordered dither compress about as well as anything can.
    return `data:image/png;base64,${raster.encodeToBase64(ImageFormat.PNG)}`
  }, [raster])

  // Offscreen surfaces can fail to allocate. Falling back to the declarative
  // tree costs frames and cannot be blurred, but it keeps the field.
  if (!uri) return <DeclarativeSky scene={scene} width={width} height={height} />

  return <RNImage source={{ uri }} style={FILL} resizeMode="stretch" fadeDuration={0} />
}

interface Scene {
  ridge: SkPath
  canopy: SkPath
  windows: SkPath
  starsFaint: SkPath
  starsMid: SkPath
  starsBright: SkPath
  wedges: { path: SkPath; color: string }[]
}

function DeclarativeSky({ scene, width, height }: { scene: Scene; width: number; height: number }) {
  return (
    <Canvas style={FILL} pointerEvents="none">
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(0, height)}
          colors={[...SKY.stops]}
          positions={[...SKY.positions]}
        />
      </Rect>

      {scene.wedges.map((wedge, i) => (
        <Path key={i} path={wedge.path} color={wedge.color} />
      ))}

      <Path path={scene.starsFaint} color={COLORS.bone} opacity={0.14} />
      <Path path={scene.starsMid} color={COLORS.bone} opacity={0.3} />
      <Path path={scene.starsBright} color={COLORS.bone} opacity={0.6} />

      <Path path={scene.canopy} color={COLORS.moss} opacity={0.22} />
      <Path path={scene.ridge} color={COLORS.void} />
      <Path path={scene.windows} color={COLORS.amber} opacity={0.6} />
    </Canvas>
  )
}
