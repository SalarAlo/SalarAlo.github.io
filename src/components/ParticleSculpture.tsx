import { useEffect, useRef } from 'react'
import { addRipple, expireRipples, projectRipples, ripple, type RipplePulse } from './particle-ripple'
import { sculptureModels, type SculptureKind, type SculptureModel } from './sculpture-models'

const view = { width: 320, height: 240, margin: 15, dot: 1.07 }
const labels = {
  about: 'About', origo: 'Origo', tunaos: 'TunaOS', noct: 'Noct', neuro: 'Neuro',
  experience: 'Experience', writing: 'Writing', contact: 'Contact',
} satisfies Record<SculptureKind, string>
const silver = Math.round(ripple.silver * 255)
const [redOffset, greenOffset, blueOffset] = ripple.crimson.map(channel => Math.round(channel * 255) - silver)
const shades = [0.16, 0.23, 0.3, 0.37, 0.44, 0.51, 0.58, 0.65, 0.72, 0.79, 0.86]
const active = new Set<(time: number) => void>()
let requestedFrame = 0
let lastDraw = 0

function animate(time: number) {
  requestedFrame = 0
  if (time - lastDraw >= 1000 / 30 - 2) {
    lastDraw = time
    for (const draw of active) draw(time)
  }
  if (active.size) requestedFrame = requestAnimationFrame(animate)
}

function enter(draw: (time: number) => void) {
  active.add(draw)
  if (!requestedFrame) requestedFrame = requestAnimationFrame(animate)
}

function leave(draw: (time: number) => void) {
  active.delete(draw)
  if (!active.size) {
    cancelAnimationFrame(requestedFrame)
    requestedFrame = 0
    lastDraw = 0
  }
}

function project(model: SculptureModel, phase: number, visit: (x: number, y: number, shade: number) => void) {
  const yaw = model.yaw + model.swing * Math.sin(phase)
  const pitch = model.pitch + 0.062 * Math.sin(phase + 0.63)
  const cy = Math.cos(yaw), sy = Math.sin(yaw)
  const cp = Math.cos(pitch), sp = Math.sin(pitch)

  for (const { position: [x, y, z], normal: [nx, ny, nz], tone = 1 } of model.points) {
    const lift = model.flow ? model.flow * Math.sin(phase + x * 2.8 + z * 1.6) : 0
    const px = x * cy + z * sy
    const depth = z * cy - x * sy
    const py = (y + lift) * cp - depth * sp
    const pz = (y + lift) * sp + depth * cp
    const perspective = 1 / (1 - 0.16 * pz)

    const lightX = nx * cy + nz * sy
    const normalDepth = nz * cy - nx * sy
    const lightY = ny * cp - normalDepth * sp
    const facing = ny * sp + normalDepth * cp
    const diffuse = Math.max(0, -0.39 * lightX + 0.53 * lightY + 0.75 * facing)
    const fill = model.shell ? 0.23 : 0.46
    const visibility = fill + (1 - fill) * Math.max(0, Math.min(1, (facing + 0.36) / 0.70))
    const light = (0.50 + 0.27 * diffuse + 0.10 * Math.max(0, facing) + 0.11 * pz) * visibility * tone
    const shade = Math.min(shades.length - 1, Math.max(0, Math.round((light - shades[0]) / 0.07)))

    visit(px * perspective, -py * perspective, shade)
  }
}

function frameModel(model: SculptureModel) {
  let left = Infinity
  let right = -Infinity
  let top = Infinity
  let bottom = -Infinity
  for (let viewIndex = 0; viewIndex < 12; viewIndex++) {
    project(model, viewIndex * Math.PI / 6, (x, y) => {
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    })
  }
  const scale = Math.min((view.width - view.margin * 2) / (right - left), (view.height - view.margin * 2) / (bottom - top))
  const centerX = (view.width - (left + right) * scale) * 0.5
  const centerY = (view.height - (top + bottom) * scale) * 0.5
  const fallback = shades.map(() => '')
  project(model, 0, (x, y, shade) => {
    fallback[shade] += `M${(x * scale + centerX).toFixed(1)} ${(y * scale + centerY).toFixed(1)}h.01`
  })
  const rippleRadius = Math.max(right - left, bottom - top) * scale / 2
  return { scale, centerX, centerY, rippleRadius, fallback }
}

const frames = Object.fromEntries(Object.entries(sculptureModels).map(([kind, model]) => [kind, frameModel(model)]))

function drawPoint(frame: ImageData, x: number, y: number, radius: number, alpha: number, heat: number) {
  const { data, width, height } = frame
  const edge = radius + 0.5
  const red = silver + redOffset * heat
  const green = silver + greenOffset * heat
  const blue = silver + blueOffset * heat
  const minX = Math.max(0, Math.floor(x - edge))
  const maxX = Math.min(width - 1, Math.ceil(x + edge))
  const minY = Math.max(0, Math.floor(y - edge))
  const maxY = Math.min(height - 1, Math.ceil(y + edge))
  for (let row = minY; row <= maxY; row++) {
    const dy = row + 0.5 - y
    for (let col = minX; col <= maxX; col++) {
      const dx = col + 0.5 - x
      const coverage = Math.min(1, edge - Math.sqrt(dx * dx + dy * dy))
      if (coverage <= 0) continue
      const offset = (row * width + col) * 4
      const previous = data[offset + 3]
      const ink = coverage * alpha
      const combined = previous + (255 - previous) * ink
      if (!previous || (!heat && data[offset + 1] === silver)) {
        data[offset] = red
        data[offset + 1] = green
        data[offset + 2] = blue
      } else {
        const weight = 255 * ink / combined
        data[offset] += (red - data[offset]) * weight
        data[offset + 1] += (green - data[offset + 1]) * weight
        data[offset + 2] += (blue - data[offset + 2]) * weight
      }
      data[offset + 3] = combined
    }
  }
}

export default function ParticleSculpture({ kind, reveal = true }: { kind: SculptureKind; reveal?: boolean }) {
  const frame = frames[kind]
  const model = sculptureModels[kind]
  const figure = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!figure.current || !canvas.current || !trigger.current) return
    const element = figure.current
    const surface = canvas.current
    const button = trigger.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let elapsed = 0
    let previous = 0
    let inView = false
    let context: CanvasRenderingContext2D | null = null
    let pixels: ImageData | null = null
    const pulses: RipplePulse[] = []
    const cursor = { x: 0, y: 0, inside: false, strength: 0 }

    function draw(time: number) {
      if (!context || !pixels) return
      const reduced = motion.matches
      expireRipples(pulses, time, reduced)
      if (reduced && !pulses.length) {
        leave(draw)
        delete element.dataset.animated
        return
      }
      const delta = previous ? Math.max(0, Math.min(time - previous, 70)) : 0
      if (!reduced) elapsed += delta
      previous = reduced ? 0 : time
      const phase = reduced ? 0 : elapsed * 2 * Math.PI / (model.period * 1000)
      const frameData = pixels
      const scaleX = frameData.width / view.width
      const scaleY = frameData.height / view.height
      const radius = view.dot * scaleX
      const strength = cursor.inside && !reduced ? 1 : 0
      cursor.strength += (strength - cursor.strength) * (1 - Math.exp(-delta / (strength ? 24 : 62)))
      const reachSquared = Math.min(64, frame.rippleRadius * 0.5) ** 2
      const pull = reduced || cursor.strength < 0.01 ? 0 : 0.62 * cursor.strength
      frameData.data.fill(0)
      const paint = (x: number, y: number, shade: number, heat = 0) => {
        const alpha = shades[shade]
        drawPoint(frameData, x * scaleX, y * scaleY, radius, alpha, heat * (0.55 + 0.45 * alpha / 0.86))
      }
      const plot = projectRipples(paint, pulses, frame.rippleRadius, time, reduced)
      project(model, phase, (x, y, shade) => {
        const px = x * frame.scale + frame.centerX
        const py = y * frame.scale + frame.centerY
        if (!pull) {
          plot(px, py, shade)
          return
        }
        const dx = cursor.x - px, dy = cursor.y - py
        const falloff = Math.max(0, 1 - (dx * dx + dy * dy) / reachSquared)
        const attraction = falloff * falloff * pull
        plot(px + dx * attraction, py + dy * attraction, shade)
      })
      context.putImageData(frameData, 0, 0)
      if (!element.dataset.animated) element.dataset.animated = 'true'
    }

    function resize() {
      if (!context) return
      const ratio = Math.min(window.devicePixelRatio || 1, 1.65)
      const width = Math.max(1, Math.round(element.clientWidth * ratio))
      const height = Math.max(1, Math.round(element.clientHeight * ratio))
      if (!pixels || surface.width !== width || surface.height !== height) {
        surface.width = width
        surface.height = height
        pixels = context.createImageData(width, height)
        delete element.dataset.animated
      }
    }

    function prepareCanvas() {
      if (!context) {
        context = surface.getContext('2d')
        if (!context) {
          button.disabled = true
          return false
        }
      }
      resize()
      return true
    }

    function activate(event: MouseEvent) {
      if (document.hidden || !prepareCanvas()) return
      const bounds = element.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      const now = performance.now()
      if (!addRipple(pulses, {
        x: event.detail ? (event.clientX - bounds.left) * view.width / bounds.width : view.width / 2,
        y: event.detail ? (event.clientY - bounds.top) * view.height / bounds.height : view.height / 2,
        startedAt: now,
      }, motion.matches)) return
      if (pulses.length === 1) draw(now)
      if (inView) enter(draw)
    }

    function moveCursor(event: PointerEvent) {
      if (event.pointerType === 'touch' || motion.matches) return
      const bounds = element.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      cursor.x = (event.clientX - bounds.left) * view.width / bounds.width
      cursor.y = (event.clientY - bounds.top) * view.height / bounds.height
      cursor.inside = true
    }

    function leaveCursor() {
      cursor.inside = false
    }

    function sync() {
      const reduced = motion.matches
      expireRipples(pulses, performance.now(), reduced)
      if (!inView || document.hidden || (reduced && !pulses.length)) {
        leave(draw)
        previous = 0
        cursor.inside = false
        cursor.strength = 0
        if (reduced) delete element.dataset.animated
      } else if (prepareCanvas()) {
        enter(draw)
      }
    }

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    })
    const size = new ResizeObserver(resize)
    visibility.observe(element)
    size.observe(element)
    button.addEventListener('click', activate)
    button.addEventListener('pointermove', moveCursor, { passive: true })
    button.addEventListener('pointerleave', leaveCursor)
    button.disabled = false
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)

    return () => {
      leave(draw)
      delete element.dataset.animated
      button.removeEventListener('click', activate)
      button.removeEventListener('pointermove', moveCursor)
      button.removeEventListener('pointerleave', leaveCursor)
      button.disabled = true
      visibility.disconnect()
      size.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [frame, model])

  return (
    <figure className={`sculpture sculpture-${kind}`} data-sculpture={kind} data-reveal={reveal || undefined} ref={figure}>
      <svg viewBox={`0 0 ${view.width} ${view.height}`} width={view.width} height={view.height} focusable="false" aria-hidden="true"
        fill="none" stroke={`rgb(${silver}, ${silver}, ${silver})`} strokeWidth={view.dot * 2} strokeLinecap="round">
        {frame.fallback.map((path, index) => path && <path key={index} d={path} opacity={shades[index]} />)}
      </svg>
      <canvas ref={canvas} width={view.width} height={view.height} aria-hidden="true" />
      <button ref={trigger} className="sculpture-trigger" type="button" disabled
        aria-label={`Send a ripple through the ${labels[kind]} sculpture`} />
    </figure>
  )
}
