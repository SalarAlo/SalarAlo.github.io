import { symbols, type ParticleSymbol } from './particle-symbols'
import { sculptureTarget } from './sculpture-models'

const resolution = 360
type Point = [number, number]
type Target = [number, number, number?]

function random(index: number) {
  let hash = Math.imul(index + 11, 0x45d9f3b)
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b)
  return ((hash ^ (hash >>> 16)) >>> 0) / 0x100000000
}

export function symbolDepths(sphereCount: number, symbolCount: number) {
  const depths = new Float32Array(symbolCount)
  for (let index = 0; index < symbolCount; index++) {
    const layer = random(index + 26018)
    const spread = random(index + 92712)
    // Reserve a few surface points for the faces. The remaining points,
    // including the entire symbol-only set, fill the volume between them.
    depths[index] = index < sphereCount && layer < 0.14 ? -0.18 + spread * 0.017
      : index < sphereCount && layer > 0.86 ? 0.163 + spread * 0.017 : (spread - 0.5) * 0.326
  }
  return depths
}

function rasterize(paths: readonly string[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = resolution
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Particle symbol sampling needs a 2D canvas.')

  context.scale(resolution / 100, resolution / 100)
  for (const path of paths) context.fill(new Path2D(path), 'evenodd')
  const rgba = context.getImageData(0, 0, resolution, resolution).data
  const inside = new Uint8Array(resolution * resolution)
  let area = 0

  // Keep dots off the antialiased edge so narrow cutouts survive projection.
  for (let y = 2; y < resolution - 2; y++) {
    for (let x = 2; x < resolution - 2; x++) {
      const index = y * resolution + x
      if (rgba[index * 4 + 3] < 245 || rgba[(index - 1) * 4 + 3] < 245 || rgba[(index + 1) * 4 + 3] < 245 ||
          rgba[(index - resolution) * 4 + 3] < 245 || rgba[(index + resolution) * 4 + 3] < 245) continue
      inside[index] = 1
      area++
    }
  }

  return { inside, area }
}

export function sampleSymbol(symbol: ParticleSymbol, count: number): Target[] {
  const source = symbols[symbol]
  if (typeof source === 'string') return sculptureTarget(source, count)
  const { inside, area } = rasterize(source)
  if (!area) throw new Error(`Particle symbol "${symbol}" has no filled area.`)

  // A mildly jittered hexagonal lattice gives even coverage without contour
  // sampling or the streaks and clumps of independent random points.
  function lattice(step: number): Point[] {
    const points: Point[] = []
    const rowHeight = step * Math.sqrt(3) / 2
    for (let row = 0; row * rowHeight < resolution; row++) {
      for (let col = 0; col * step < resolution; col++) {
        const seed = row * 1009 + col
        const x = step * (col + 0.35 + (row % 2) * 0.5 + (random(seed) - 0.5) * 0.34)
        const y = rowHeight * (row + 0.5 + (random(seed + 65537) - 0.5) * 0.34)
        if (x >= resolution || y >= resolution || !inside[Math.floor(y) * resolution + Math.floor(x)]) continue
        points.push([2 * x / resolution - 1, 1 - 2 * y / resolution])
      }
    }
    return points
  }

  const step = Math.sqrt(area / (count * Math.sqrt(3) / 2))
  let lower = step * 0.86
  let upper = step * 1.13
  let best = lattice(lower)
  while (best.length < count) {
    lower *= 0.8
    best = lattice(lower)
  }
  for (let iteration = 0; iteration < 9; iteration++) {
    const test = (lower + upper) / 2
    const points = lattice(test)
    if (points.length < count) upper = test
    else {
      lower = test
      if (points.length < best.length) best = points
    }
  }
  if (best.length === count) return best
  // Spread the removal of the small surplus over the whole formation.
  return Array.from({ length: count }, (_, index) => best[Math.floor((index + 0.5) * best.length / count)])
}

export function matchSymbol(positions: Float32Array, points: Target[], time: number, depths: Float32Array) {
  const count = positions.length / 3
  const source: Point[] = new Array(count)
  const target = new Float32Array(count * 3)
  const angle = 0.19 + time * 0.095
  const s = Math.sin(angle)
  const c = Math.cos(angle)

  for (let index = 0; index < count; index++) {
    const offset = index * 3
    const x = positions[offset]
    const y = positions[offset + 1]
    const z = positions[offset + 2]
    source[index] = [x * c + (y * 0.239 + z * 0.971) * s, y * 0.971 - z * 0.239]
  }

  // Match equal populations in corresponding spatial subdivisions. Each
  // point has one destination, and nearby particles mostly travel together.
  function assign(from: number[], to: number[], axis: 0 | 1) {
    from.sort((a, b) => source[a][axis] - source[b][axis])
    to.sort((a, b) => points[a][axis] - points[b][axis])
    if (from.length <= 6) {
      from.forEach((index, i) => {
        const [x, y, z] = points[to[i]]
        target.set([x, y, z ?? depths[index]], index * 3)
      })
      return
    }

    const half = Math.floor(from.length / 2)
    const next = axis === 0 ? 1 : 0
    assign(from.slice(0, half), to.slice(0, half), next)
    assign(from.slice(half), to.slice(half), next)
  }

  const indices = Array.from({ length: count }, (_, i) => i)
  assign(indices, indices.slice(), 0)
  return target
}
