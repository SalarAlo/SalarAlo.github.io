import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { isParticleSymbol, type ParticleSymbol } from './particle-symbols'

const Scene = lazy(() => import('./ParticleScene'))

function hoveredSymbol(target: EventTarget | null): ParticleSymbol | null {
  const key = target instanceof Element ? target.closest<HTMLElement>('a[data-particle-symbol]')?.dataset.particleSymbol : undefined
  return isParticleSymbol(key) ? key : null
}

export interface ArtworkInput {
  pointer: { x: number; y: number; allowed: boolean }
  impulse: { x: number; y: number; time: number }
  symbol: ParticleSymbol | null
  grab: { x: number; y: number; dx: number; dy: number; held: boolean; active: boolean; id: number }
  hit: { x: number; y: number; radius: number }
  redraw: () => void
}

function hitsArtwork(input: ArtworkInput, x: number, y: number) {
  const hit = input.hit
  return Math.hypot(x - hit.x, y - hit.y) <= hit.radius
}

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function ParticleArtwork() {
  const stage = useRef<HTMLDivElement>(null)
  const [load, setLoad] = useState(false)
  const [live, setLive] = useState(false)
  const [visible, setVisible] = useState(false)
  const [reduced, setReduced] = useState(true)
  const clearPulse = useRef<number | undefined>(undefined)
  const input = useRef<ArtworkInput>({
    pointer: { x: 0, y: 0, allowed: false },
    impulse: { x: 0, y: 0, time: -Infinity },
    symbol: null,
    grab: { x: 0, y: 0, dx: 0, dy: 0, held: false, active: false, id: 0 },
    hit: { x: 0, y: 0, radius: 0 },
    redraw: () => {},
  })

  const activate = useCallback((x?: number, y?: number) => {
    const controls = input.current
    controls.impulse = { x: x ?? controls.hit.x, y: y ?? controls.hit.y, time: performance.now() }
    controls.redraw()
    if (reduced) {
      window.clearTimeout(clearPulse.current)
      clearPulse.current = window.setTimeout(controls.redraw, 290)
    }
  }, [reduced])

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => setReduced(motion.matches)
    updateMotion()
    motion.addEventListener('change', updateMotion)

    let inView = false
    const syncVisibility = () => setVisible(inView && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView) setLoad(true)
      syncVisibility()
    })
    if (stage.current) observer.observe(stage.current)
    document.addEventListener('visibilitychange', syncVisibility)

    return () => {
      observer.disconnect()
      window.clearTimeout(clearPulse.current)
      motion.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', syncVisibility)
    }
  }, [])

  useEffect(() => {
    if (!stage.current || !live || !visible) return
    const element = stage.current
    const controls = input.current
    const { pointer, grab } = controls
    let press: { x: number; y: number; top: number; id: number } | null = null

    function move(event: PointerEvent) {
      if (press?.id === event.pointerId && !reduced) {
        const dx = event.clientX - press.x
        const dy = event.clientY - press.y
        const distance = Math.hypot(dx, dy)
        if (grab.active || distance > 5) {
          const limit = event.pointerType === 'touch' ? 56 : 92
          const ratio = Math.min(1, limit / Math.max(distance, 1))
          grab.active = true
          grab.dx = dx * ratio
          grab.dy = dy * ratio
        }
      }
      if (event.pointerType === 'touch') return
      controls.symbol = hoveredSymbol(event.target)
      pointer.allowed = event.target instanceof Node && element.contains(event.target)
      if (pointer.allowed) {
        const bounds = element.getBoundingClientRect()
        pointer.x = event.clientX - bounds.left
        pointer.y = event.clientY - bounds.top
      }
      const overArt = pointer.allowed && hitsArtwork(controls, pointer.x, pointer.y)
      document.documentElement.toggleAttribute('data-art-pointer', grab.active || overArt)
      document.documentElement.toggleAttribute('data-art-grab', grab.active)
    }

    function down(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return
      const bounds = element.getBoundingClientRect()
      const x = event.clientX - bounds.left
      const y = event.clientY - bounds.top
      if (!hitsArtwork(controls, x, y)) return
      press = { x: event.clientX, y: event.clientY, top: bounds.top, id: event.pointerId }
      grab.x = x
      grab.y = y
      grab.dx = grab.dy = 0
      grab.held = true
      grab.id++
    }

    function up(event: PointerEvent) {
      const start = press
      if (!start || start.id !== event.pointerId) return
      press = null
      grab.held = false
      if (grab.active) {
        grab.active = false
        pointer.allowed = false
        document.documentElement.removeAttribute('data-art-grab')
        return
      }
      const bounds = element.getBoundingClientRect()
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10 || Math.abs(bounds.top - start.top) > 8) return
      const x = event.clientX - bounds.left
      const y = event.clientY - bounds.top
      if (hitsArtwork(controls, x, y)) activate(x, y)
    }

    function leave() {
      press = null
      grab.held = grab.active = false
      pointer.allowed = false
      controls.symbol = null
      document.documentElement.removeAttribute('data-art-pointer')
      document.documentElement.removeAttribute('data-art-grab')
    }

    function over(event: PointerEvent) {
      if (event.pointerType !== 'touch') controls.symbol = hoveredSymbol(event.target)
    }

    function out(event: PointerEvent) {
      if (event.pointerType !== 'touch') controls.symbol = hoveredSymbol(event.relatedTarget)
      if (!(event.relatedTarget instanceof Node && element.contains(event.relatedTarget))) {
        pointer.allowed = false
        if (!grab.active) document.documentElement.removeAttribute('data-art-pointer')
      }
    }

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', over, { passive: true })
    window.addEventListener('pointerout', out, { passive: true })
    element.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointerup', up, { passive: true })
    window.addEventListener('pointercancel', leave, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('blur', leave)
    return () => {
      leave()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointerout', out)
      element.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', leave)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('blur', leave)
    }
  }, [live, visible, activate, reduced])

  return (
    <div className="art-slot-hero" data-particle-hero data-live={live} ref={stage}>
      <img className="artwork-poster" src="/images/sphere.webp" width="880" height="716"
        srcSet="/images/sphere-small.webp 520w, /images/sphere.webp 880w" sizes="(max-width: 760px) 94vw, 51vw"
        alt={live ? '' : 'A sphere drawn with evenly spaced silver points.'} fetchPriority="high" decoding="async" />
      {load && <div className="artwork-canvas" aria-hidden="true">
        <SceneBoundary onFailure={() => setLive(false)}>
          <Suspense fallback={null}><Scene input={input} reduced={reduced} visible={visible} onReady={setLive} /></Suspense>
        </SceneBoundary>
      </div>}
      {live && <button className="artwork-trigger" type="button" aria-label="Send a ripple through the particles" onClick={() => activate()} />}
    </div>
  )
}
