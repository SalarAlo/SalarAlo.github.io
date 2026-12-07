export const ripple = {
  duration: 0.84,
  reducedDuration: 0.28,
  speed: 3.05,
  silver: 0.88,
  crimson: [0.74, 0.18, 0.24],
} as const

type Plot = (x: number, y: number, shade: number, heat?: number) => void

function smoothstep(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

// Canvas counterpart to the hero shader's expanding crest and trailing echo.
export function projectRipple(plot: Plot, sourceX: number, sourceY: number, radius: number, time: number, reduced: boolean): Plot {
  const width = Math.max(12, Math.min(47, radius * 0.21))
  if (reduced) {
    return (x, y, shade) => {
      const distance = Math.hypot(x - sourceX, y - sourceY)
      plot(x, y, shade, 0.72 * (1 - smoothstep(0, width * 2, distance)))
    }
  }

  const wave = (time + 0.012) * radius * ripple.speed
  const wobble = width * 0.13 * smoothstep(0, 0.12, time)
  const echoStrength = 0.32 * smoothstep(0.09, 0.18, time)
  const decay = 1 - smoothstep(0.26, ripple.duration, time)
  const displacement = Math.min(13, radius * 0.105)

  return (x, y, shade) => {
    const dx = x - sourceX, dy = y - sourceY
    const distance = Math.sqrt(dx * dx + dy * dy)
    if (distance > wave + width + wobble || distance < wave - width * 2.16 - wobble) {
      plot(x, y, shade)
      return
    }
    const angle = Math.atan2(dy, dx + 0.001)
    const phase = (distance - wave - wobble * Math.sin(angle * 5 - time * 15)) / width
    const front = 1 - smoothstep(0.16, 1, Math.abs(phase))
    const echo = echoStrength * (1 - smoothstep(0.08, 0.76, Math.abs(phase + 1.4)))
    const heat = (front + echo) * decay
    const radial = (front - echo) * displacement
    const tangent = heat * Math.sin(angle * 4 + time * 12) * 3.4
    const scale = decay / Math.max(distance, 7)
    plot(x + (dx * radial - dy * tangent) * scale, y + (dy * radial + dx * tangent) * scale, shade, heat)
  }
}
