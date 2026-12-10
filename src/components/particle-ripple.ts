export const ripple = {
  duration: 0.84,
  reducedDuration: 0.28,
  maxActive: 64,
  maxTravel: 14,
  speed: 3.05,
  silver: 0.88,
  crimson: [0.74, 0.18, 0.24],
} as const

export interface RipplePulse {
  x: number
  y: number
  startedAt: number
}

export function expireRipples(pulses: RipplePulse[], now: number, reduced: boolean) {
  const duration = (reduced ? ripple.reducedDuration : ripple.duration) * 1000
  let expired = 0
  while (expired < pulses.length && now - pulses[expired].startedAt >= duration) expired++
  if (expired) pulses.splice(0, expired)
}

export function addRipple(pulses: RipplePulse[], pulse: RipplePulse, reduced: boolean) {
  expireRipples(pulses, pulse.startedAt, reduced)
  // Keep the frame budget bounded without displacing waves already in flight.
  if (pulses.length >= ripple.maxActive) return false
  pulses.push(pulse)
  return true
}

type Plot = (x: number, y: number, shade: number, heat?: number) => void

function smoothstep(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

// Canvas counterpart to the hero shader's expanding crests and trailing echoes.
export function projectRipples(plot: Plot, pulses: RipplePulse[], radius: number, now: number, reduced: boolean): Plot {
  if (!pulses.length) return plot
  const width = Math.max(12, Math.min(47, radius * 0.21))
  if (reduced) {
    return (x, y, shade) => {
      let heat = 0
      for (const pulse of pulses) {
        const distance = Math.hypot(x - pulse.x, y - pulse.y)
        heat = Math.max(heat, 0.72 * (1 - smoothstep(0, width * 2, distance)))
      }
      plot(x, y, shade, heat)
    }
  }

  const waves = pulses.map(pulse => {
    const time = Math.max(0, (now - pulse.startedAt) / 1000)
    return {
      x: pulse.x, y: pulse.y, time,
      distance: (time + 0.012) * radius * ripple.speed,
      wobble: width * 0.13 * smoothstep(0, 0.12, time),
      echoStrength: 0.32 * smoothstep(0.09, 0.18, time),
      decay: 1 - smoothstep(0.26, ripple.duration, time),
    }
  })
  const displacement = Math.min(13, radius * 0.105)

  return (x, y, shade) => {
    let moveX = 0
    let moveY = 0
    let heat = 0
    for (const wave of waves) {
      const { time, wobble, echoStrength, decay } = wave
      const dx = x - wave.x, dy = y - wave.y
      const distance = Math.sqrt(dx * dx + dy * dy)
      if (distance > wave.distance + width + wobble || distance < wave.distance - width * 2.16 - wobble) continue
      const angle = Math.atan2(dy, dx + 0.001)
      const phase = (distance - wave.distance - wobble * Math.sin(angle * 5 - time * 15)) / width
      const front = 1 - smoothstep(0.16, 1, Math.abs(phase))
      const echo = echoStrength * (1 - smoothstep(0.08, 0.76, Math.abs(phase + 1.4)))
      const waveHeat = (front + echo) * decay
      const radial = (front - echo) * displacement
      const tangent = waveHeat * Math.sin(angle * 4 + time * 12) * 3.4
      const scale = decay / Math.max(distance, 7)
      moveX += (dx * radial - dy * tangent) * scale
      moveY += (dy * radial + dx * tangent) * scale
      heat = Math.max(heat, waveHeat)
    }
    const travelSquared = moveX * moveX + moveY * moveY
    const cap = travelSquared > ripple.maxTravel ** 2 ? ripple.maxTravel / Math.sqrt(travelSquared) : 1
    plot(x + moveX * cap, y + moveY * cap, shade, heat)
  }
}
