import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { MathUtils, Vector2, Vector3, Vector4, type BufferAttribute, type Points, type ShaderMaterial } from 'three'
import { particleGeometry } from './particle-geometry'
import { particleFragment, particleVertex } from './particle-shaders'
import { symbols, type ParticleSymbol } from './particle-symbols'
import { matchSymbol, sampleSymbol, symbolDepths } from './particle-targets'
import type { ArtworkInput } from './ParticleArtwork'

const cameraDistance = 7.6
const fov = 37
const zoomRatio = 2 * cameraDistance * Math.tan(MathUtils.degToRad(fov / 2))

interface SimulationProps {
  input: RefObject<ArtworkInput>
  reduced: boolean
}

function moveSpring(value: number, velocity: number, target: number, rate: number, dt: number) {
  const offset = value - target
  const speed = velocity + offset * rate
  const decay = Math.exp(-rate * dt)
  return [(offset + speed * dt) * decay + target, (velocity - rate * speed * dt) * decay]
}

function Particles({ input, reduced, sphereCount, symbolCount }: SimulationProps & { sphereCount: number; symbolCount: number }) {
  const targets = useMemo(() => {
    const positions = new Float32Array(symbolCount * 3)
    positions.set(particleGeometry(sphereCount))
    positions.set(particleGeometry(symbolCount - sphereCount), sphereCount * 3)
    const filler = new Float32Array(symbolCount).fill(1, sphereCount)
    return {
      positions,
      filler,
      from: new Float32Array(symbolCount * 2),
      to: new Float32Array(symbolCount * 2),
      depth: symbolDepths(sphereCount, symbolCount),
      samples: new Map<ParticleSymbol, ReturnType<typeof sampleSymbol>>(),
    }
  }, [sphereCount, symbolCount])
  const from = useRef<BufferAttribute>(null!)
  const to = useRef<BufferAttribute>(null!)
  const points = useRef<Points>(null!)
  const material = useRef<ShaderMaterial>(null!)
  const invalidate = useThree(state => state.invalidate)
  const lastImpulse = useRef(-Infinity)
  const shape = useRef({ key: null as ParticleSymbol | null, rotation: 0 })
  const spring = useRef({ id: 0, originX: 0, originY: 0, x: 0, y: 0, vx: 0, vy: 0 })
  const initialUniforms = useMemo(() => ({
    uTime: { value: 0 },
    uRadius: { value: 1 },
    uOpacity: { value: 0 },
    uPointSize: { value: 2 },
    uDpr: { value: 1 },
    uViewport: { value: new Vector2(1, 1) },
    uCenter: { value: new Vector2() },
    uPointer: { value: new Vector2() },
    uHover: { value: 0 },
    uPulse: { value: new Vector3(0, 0, 3) },
    uMotion: { value: 0 },
    uMorph: { value: 0 },
    uTargetBlend: { value: 1 },
    uSymbolRadius: { value: 0 },
    uSymbolAngle: { value: 0 },
    uGrab: { value: new Vector4() },
  }), [])

  useEffect(() => {
    input.current.redraw = invalidate
    invalidate()
    const controls = input.current
    return () => { controls.redraw = () => {} }
  }, [input, invalidate])

  useEffect(() => invalidate(), [reduced, invalidate])

  useEffect(() => {
    if (reduced || !matchMedia('(any-hover: hover)').matches) return
    const pending = Object.keys(symbols) as ParticleSymbol[]
    let timer: number
    function warm() {
      const key = pending.shift()
      if (!key) return
      if (!targets.samples.has(key)) targets.samples.set(key, sampleSymbol(key, symbolCount))
      timer = window.setTimeout(warm, 36)
    }
    timer = window.setTimeout(warm, 170)
    return () => window.clearTimeout(timer)
  }, [symbolCount, reduced, targets])

  useFrame(({ size, gl }, delta) => {
    const controls = input.current
    const uniforms = material.current.uniforms as typeof initialUniforms
    const dt = Math.min(delta, 0.1)
    if (!size.height || !size.width) return
    const x = size.width / 2
    const y = size.height / 2
    const radius = Math.min(size.width * 0.39, size.height * 0.47)
    const symbolRadius = Math.min(154, radius * 0.72)
    const now = performance.now()
    const formation = shape.current
    const request = reduced || symbolRadius < 54 ? null : controls.symbol
    const morph = uniforms.uMorph
    const blend = uniforms.uTargetBlend
    if (request && formation.key !== request) {
      const starting = morph.value < 0.004
      if (starting) formation.rotation = uniforms.uTime.value
      let samples = targets.samples.get(request)
      if (!samples) {
        samples = sampleSymbol(request, symbolCount)
        targets.samples.set(request, samples)
      }
      if (!starting) {
        // Snapshot the displayed intermediate target before replacing it.
        // Retargeting mid-flight then continues from the visible positions.
        for (let i = 0; i < targets.from.length; i++) {
          targets.from[i] = MathUtils.lerp(targets.from[i], targets.to[i], blend.value)
        }
      }
      targets.to.set(matchSymbol(targets.positions, samples, formation.rotation))
      if (starting) {
        targets.from.set(targets.to)
        uniforms.uSymbolAngle.value = 0.13
      }
      from.current.needsUpdate = to.current.needsUpdate = true
      blend.value = starting ? 1 : 0
      formation.key = request
    }
    morph.value = reduced ? 0 : MathUtils.damp(morph.value, request ? 1 : 0, request ? 10 : 20, dt)
    if (morph.value < 0.004) {
      morph.value = 0
      if (!request) formation.key = null
    } else if (morph.value > 0.996) morph.value = 1
    blend.value = MathUtils.damp(blend.value, 1, 13, dt)
    if (blend.value > 0.996) blend.value = 1
    if (morph.value > 0.02 && !controls.grab.held) {
      const angle = uniforms.uSymbolAngle
      if (blend.value < 0.96) {
        const facing = 0.13 - angle.value
        const turn = Math.atan2(Math.sin(facing), Math.cos(facing))
        angle.value += turn * (1 - Math.exp(-13 * dt))
      } else {
        const rate = 0.57 + 0.36 * (1 - Math.abs(Math.cos(angle.value)))
        angle.value = (angle.value + dt * rate * morph.value) % (2 * Math.PI)
      }
    }
    const visibleRadius = MathUtils.lerp(radius, symbolRadius, morph.value)
    const pixelsPerUnit = size.height / zoomRatio
    const object = points.current
    const drawCount = morph.value > 0 ? symbolCount : sphereCount
    if (object.geometry.drawRange.count !== drawCount) object.geometry.setDrawRange(0, drawCount)
    object.scale.setScalar(radius / pixelsPerUnit)
    controls.hit.x = x
    controls.hit.y = y
    controls.hit.radius = visibleRadius * 1.08

    uniforms.uRadius.value = visibleRadius
    uniforms.uOpacity.value = MathUtils.lerp(1, 0.94, morph.value)
    uniforms.uSymbolRadius.value = symbolRadius
    uniforms.uPointSize.value = size.width < 430 ? 1.83 : 2.36
    uniforms.uDpr.value = gl.getPixelRatio()
    uniforms.uCenter.value.set(x, y)
    uniforms.uViewport.value.set(size.width, size.height)
    uniforms.uMotion.value = reduced ? 0 : 1
    uniforms.uTime.value = reduced ? 0 : uniforms.uTime.value + dt * (1 - morph.value)

    const pointer = controls.pointer
    const grab = controls.grab
    const elastic = spring.current
    if (grab.id !== elastic.id) {
      elastic.id = grab.id
      elastic.originX = (grab.x - x) / visibleRadius
      elastic.originY = (grab.y - y) / visibleRadius
    }
    const active = !reduced && grab.active
    if (reduced) {
      elastic.x = elastic.y = elastic.vx = elastic.vy = 0
    } else if (active || Math.max(Math.abs(elastic.x), Math.abs(elastic.y), Math.abs(elastic.vx), Math.abs(elastic.vy)) > 0.02) {
      const [nextX, velocityX] = moveSpring(elastic.x, elastic.vx, active ? grab.dx : 0, active ? 25 : 13, dt)
      const [nextY, velocityY] = moveSpring(elastic.y, elastic.vy, active ? grab.dy : 0, active ? 25 : 13, dt)
      Object.assign(elastic, { x: nextX, y: nextY, vx: velocityX, vy: velocityY })
    }
    uniforms.uGrab.value.set(x + elastic.originX * visibleRadius, y + elastic.originY * visibleRadius, elastic.x, elastic.y)

    const hover = !reduced && !grab.active && pointer.allowed
      && Math.hypot(pointer.x - x, pointer.y - y) < controls.hit.radius
    if (hover) uniforms.uPointer.value.set(pointer.x, pointer.y)
    uniforms.uHover.value = hover ? 1 : reduced ? 0 : MathUtils.damp(uniforms.uHover.value, 0, 14, dt)

    const impulse = controls.impulse
    if (impulse.time !== lastImpulse.current) {
      lastImpulse.current = impulse.time
      uniforms.uPulse.value.setX((impulse.x - x) / visibleRadius).setY((impulse.y - y) / visibleRadius)
    }
    const pulseAge = (now - impulse.time) / 1000
    uniforms.uPulse.value.z = pulseAge < (reduced ? 0.28 : 0.84) ? pulseAge : 3
  })

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[targets.positions, 3]} />
        <bufferAttribute ref={from} attach="attributes-aSymbolFrom" args={[targets.from, 2]} />
        <bufferAttribute ref={to} attach="attributes-aSymbolTo" args={[targets.to, 2]} />
        <bufferAttribute attach="attributes-aSymbolDepth" args={[targets.depth, 1]} />
        <bufferAttribute attach="attributes-aSymbolFiller" args={[targets.filler, 1]} />
      </bufferGeometry>
      <shaderMaterial ref={material} vertexShader={particleVertex} fragmentShader={particleFragment}
        uniforms={initialUniforms} transparent depthWrite={false} toneMapped={false} />
    </points>
  )
}

function SceneStatus({ onReady }: { onReady: (ready: boolean) => void }) {
  const canvas = useThree(state => state.gl.domElement)
  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault()
      onReady(false)
    }
    const restored = () => onReady(true)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    const frame = requestAnimationFrame(() => onReady(true))
    return () => {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [canvas, onReady])
  return null
}

type Device = { sphereCount: number; symbolCount: number; dpr: number }

export default function ParticleScene({ visible, onReady, ...simulation }: SimulationProps & {
  visible: boolean
  onReady: (ready: boolean) => void
}) {
  const [device, setDevice] = useState<Device>()
  const [contextReady, setContextReady] = useState(true)

  useEffect(() => {
    try {
      const probe = document.createElement('canvas')
      probe.width = probe.height = 1
      const context = probe.getContext('webgl2', { powerPreference: 'low-power' })
      if (!context) return
      const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
      const constrained = matchMedia('(pointer: coarse)').matches || memory <= 4 || navigator.hardwareConcurrency <= 4
      context.getExtension('WEBGL_lose_context')?.loseContext()
      setDevice(constrained ? { sphereCount: 1300, symbolCount: 2400, dpr: 1.25 }
        : { sphereCount: 2500, symbolCount: 4700, dpr: 1.6 })
    } catch {
      // The static sphere remains visible if WebGL is unavailable.
    }
  }, [])

  const updateStatus = useCallback((ready: boolean) => {
    setContextReady(ready)
    onReady(ready)
  }, [onReady])

  if (!device) return null

  return (
    <Canvas dpr={[1, device.dpr]} frameloop={!visible || !contextReady ? 'never' : simulation.reduced ? 'demand' : 'always'}
      camera={{ position: [0, 0, cameraDistance], fov, near: 0.1, far: 20 }}
      gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}>
      <SceneStatus onReady={updateStatus} />
      <Particles {...simulation} sphereCount={device.sphereCount} symbolCount={device.symbolCount} />
    </Canvas>
  )
}
