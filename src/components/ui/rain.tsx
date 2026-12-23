import { useEffect, useRef } from "react"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

export interface RainProps {
  className?: string
  /** Direction of fall in degrees: 0 is straight down, positive leans right. */
  angle?: number
  /** Any CSS colour. */
  color?: string
  /** How many drops fall, 0–1. Scales with the area covered. */
  density?: number
  /** Contrast between near and far drops, 0 (flat) – 1 (deep). */
  depth?: number
  /** How far the wind sways the rain to either side of `angle`, 0–1. */
  gust?: number
  /** Brightness of the drops and mist, 0–1. */
  intensity?: number
  /** Streak length multiplier. */
  length?: number
  /** Thickness of the nearest drops, in pixels. */
  lineWidth?: number
  /** Fog along the ground, 0–1. */
  mist?: number
  /** Opacity of the whole effect, 0–1. */
  opacity?: number
  /** Fall speed multiplier. */
  speed?: number
  /** Droplets thrown up by each impact; 0 turns splashes off. */
  splashes?: number
}

interface Drop {
  x: number
  y: number
  /** Where this drop lands, so impacts scatter over a strip of ground. */
  ground: number
}

interface Droplet {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

/** Far, middle, near. Each is drawn as one path, so cost barely grows with drops. */
const LAYERS = [
  { nearness: 0, share: 0.45 },
  { nearness: 0.5, share: 0.33 },
  { nearness: 1, share: 0.22 },
]
const FALL_SPEED = 1000 // px/s for the nearest drops at speed 1
const STREAK_SECONDS = 0.065 // streak length, as time travelled
const PIXELS_PER_DROP = 2500 // at density 1
const MAX_DROPS = 500
const MAX_DROPLETS = 160
const DROPLET_LIFE = 0.35 // seconds
const GRAVITY = 500 // px/s²
const MAX_PIXEL_RATIO = 1.5 // sharper than this is invisible on moving streaks
const MAX_STEP = 0.05 // seconds; stops drops teleporting after a pause

/** A bank of fog. Eased stops, because a plain two-stop fade shows a hard edge. */
const fog = (color: string, shape: string) => {
  const at = (percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`
  return `radial-gradient(${shape}, ${at(80)}, ${at(48)} 25%, ${at(20)} 50%, ${at(5)} 75%, transparent)`
}

/** Decorative rain filling its container. Position it with `className`. */
export function Rain({
  className,
  angle = 0,
  color = "#94a3b8",
  density = 0.5,
  depth = 0.7,
  gust = 0.2,
  intensity = 0.5,
  length = 1,
  lineWidth = 1.2,
  mist = 0.3,
  opacity = 1,
  speed = 1,
  splashes = 2,
}: RainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    // Eased so low intensities stay visible: thin streaks on black look far
    // dimmer than their opacity suggests.
    const brightness = Math.sqrt(Math.max(0, Math.min(1, intensity)))
    const layers = LAYERS.map(({ nearness, share }) => {
      const scale = 1 - depth * (1 - nearness) * 0.65
      return {
        share,
        near: nearness === 1,
        velocity: FALL_SPEED * speed * scale,
        length: FALL_SPEED * STREAK_SECONDS * Math.max(speed, 0.4) * length * scale,
        width: Math.max(0.5, lineWidth * scale),
        alpha: brightness * scale,
        drops: [] as Drop[],
      }
    })
    const baseSlant = Math.tan((Math.max(-60, Math.min(60, angle)) * Math.PI) / 180)
    const sway = gust * 0.4
    let droplets: Droplet[] = []
    let width = 0
    let height = 0
    let time = Math.random() * 100
    let frame = 0
    let last = 0

    /** Sideways drift per pixel fallen, wandering slowly like real gusts. */
    const slantAt = (t: number) =>
      baseSlant + sway * (0.6 * Math.sin(t * 0.31) + 0.4 * Math.sin(t * 0.73 + 1.3))

    const place = (drop: Drop, y: number) => {
      // Start beyond the upwind edge so slanted rain still covers all of it.
      const left = height * Math.max(0, baseSlant + sway)
      const right = height * Math.max(0, sway - baseSlant)
      drop.x = Math.random() * (width + left + right) - left
      drop.y = y
      drop.ground = height * (0.92 + Math.random() * 0.08)
      return drop
    }

    const resize = () => {
      const box = canvas.getBoundingClientRect()
      width = box.width
      height = box.height
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.lineCap = "round"
      ctx.strokeStyle = color
      ctx.fillStyle = color

      const total = Math.min(MAX_DROPS, (width * height * density) / PIXELS_PER_DROP)
      for (const layer of layers) {
        const count = Math.round(total * layer.share)
        // Keep existing drops: phones resize every time the address bar moves.
        layer.drops.length = Math.min(layer.drops.length, count)
        while (layer.drops.length < count) {
          layer.drops.push(place({ x: 0, y: 0, ground: 0 }, Math.random() * height))
        }
      }
      draw()
    }

    const splash = (x: number, y: number) => {
      for (let i = 0; i < splashes && droplets.length < MAX_DROPLETS; i++) {
        droplets.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 90,
          vy: -50 - Math.random() * 70,
          life: DROPLET_LIFE,
        })
      }
    }

    const step = (dt: number) => {
      time += dt
      const slant = slantAt(time)
      for (const layer of layers) {
        const fall = layer.velocity * dt
        for (const drop of layer.drops) {
          drop.y += fall
          drop.x += fall * slant
          if (drop.y < drop.ground) continue
          if (layer.near) splash(drop.x, drop.ground)
          place(drop, -layer.length - Math.random() * height * 0.2)
        }
      }
      for (const d of droplets) {
        d.vy += GRAVITY * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.life -= dt
      }
      droplets = droplets.filter((d) => d.life > 0)
    }

    /** Stroke the leading `portion` of every streak in a layer as one path. */
    const strokeLayer = (layer: (typeof layers)[number], slant: number, portion: number) => {
      const dy = layer.length * portion
      ctx.beginPath()
      for (const { x, y } of layer.drops) {
        ctx.moveTo(x - dy * slant, y - dy)
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const slant = slantAt(time)
      for (const layer of layers) {
        ctx.lineWidth = layer.width
        // A faint full streak under a brighter head reads as a fading tail,
        // without the cost of a gradient per drop.
        ctx.globalAlpha = layer.alpha * 0.45
        strokeLayer(layer, slant, 1)
        ctx.globalAlpha = layer.alpha
        strokeLayer(layer, slant, 0.4)
      }
      const size = Math.max(1, lineWidth)
      for (const d of droplets) {
        ctx.globalAlpha = brightness * (d.life / DROPLET_LIFE)
        ctx.fillRect(d.x, d.y, size, size)
      }
    }

    const tick = (now: number) => {
      step(Math.min((now - last) / 1000, MAX_STEP))
      last = now
      draw()
      frame = requestAnimationFrame(tick)
    }

    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    // Only animate while visible, and never for people who asked for less
    // motion: they keep the still frame that `resize` has already drawn.
    const visibility = new IntersectionObserver(([entry]) => {
      stop()
      if (!entry.isIntersecting || reducedMotion) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    })
    visibility.observe(canvas)

    return () => {
      stop()
      resizeObserver.disconnect()
      visibility.disconnect()
    }
  }, [angle, color, density, depth, gust, intensity, length, lineWidth, reducedMotion, speed, splashes])

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none relative overflow-hidden", className)}
      style={{ opacity }}
    >
      {mist > 0 && (
        <div
          className="absolute inset-x-0 bottom-0 h-3/5"
          style={{
            opacity: Math.min(1, mist * intensity * 0.6),
            backgroundImage: `${fog(color, "75% 100% at 15% 100%")}, ${fog(color, "65% 75% at 85% 100%")}`,
          }}
        />
      )}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
