import { useEffect, useRef } from 'react'
import { sculptureModels, type SculptureKind, type SculptureModel } from './sculpture-models'

const view = { width: 320, height: 240, margin: 15, dot: 1.07 }
const ink = '#e0e0e0'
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
  return { scale, centerX, centerY, fallback }
}

const frames = Object.fromEntries(Object.entries(sculptureModels).map(([kind, model]) => [kind, frameModel(model)]))

function drawPoint(frame: ImageData, x: number, y: number, radius: number, alpha: number) {
  const { data, width, height } = frame
  const edge = radius + 0.5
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
      data[offset] = data[offset + 1] = data[offset + 2] = 224
      data[offset + 3] = previous + (255 - previous) * coverage * alpha
    }
  }
}

export default function ParticleSculpture({ kind }: { kind: SculptureKind }) {
  const frame = frames[kind]
  const model = sculptureModels[kind]
  const figure = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!figure.current || !canvas.current) return
    const element = figure.current
    const surface = canvas.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let elapsed = 0
    let previous = 0
    let inView = false
    let context: CanvasRenderingContext2D | null = null
    let pixels: ImageData | null = null

    function draw(time: number) {
      if (!context || !pixels) return
      if (previous) elapsed += Math.min(time - previous, 70)
      previous = time
      const phase = elapsed * 2 * Math.PI / (model.period * 1000)
      const frameData = pixels
      const scaleX = frameData.width / view.width
      const scaleY = frameData.height / view.height
      const radius = view.dot * scaleX
      frameData.data.fill(0)
      project(model, phase, (x, y, shade) => {
        drawPoint(frameData, (x * frame.scale + frame.centerX) * scaleX,
          (y * frame.scale + frame.centerY) * scaleY, radius, shades[shade])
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
      }
      if (inView && !motion.matches && !document.hidden) draw(performance.now())
    }

    function sync() {
      if (motion.matches || !inView || document.hidden) {
        leave(draw)
        previous = 0
        if (motion.matches) delete element.dataset.animated
        return
      }
      if (!context) {
        context = surface.getContext('2d')
        if (!context) return
      }
      resize()
      enter(draw)
    }

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    })
    const size = new ResizeObserver(resize)
    visibility.observe(element)
    size.observe(element)
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)

    return () => {
      leave(draw)
      delete element.dataset.animated
      visibility.disconnect()
      size.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [frame, model])

  return (
    <figure className={`sculpture sculpture-${kind}`} data-sculpture={kind} aria-hidden="true" ref={figure}>
      <svg viewBox={`0 0 ${view.width} ${view.height}`} width={view.width} height={view.height} focusable="false"
        fill="none" stroke={ink} strokeWidth={view.dot * 2} strokeLinecap="round">
        {frame.fallback.map((path, index) => path && <path key={index} d={path} opacity={shades[index]} />)}
      </svg>
      <canvas ref={canvas} width={view.width} height={view.height} />
    </figure>
  )
}
