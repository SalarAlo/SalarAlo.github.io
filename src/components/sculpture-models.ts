import { particleGeometry } from './particle-geometry'

type Vector = [x: number, y: number, z: number]
type Surface = (u: number, v: number) => Vector

interface Sample {
  position: Vector
  normal: Vector
  tone?: number
}

interface Model {
  points: Sample[]
  yaw: number
  pitch: number
  swing: number
  period: number
  flow?: number
  shell?: boolean
}

const tau = Math.PI * 2

function unit([x, y, z]: Vector): Vector {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

function subtract(a: Vector, b: Vector): Vector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function surfacePoint(surface: Surface, u: number, v: number): Sample {
  const offset = 0.001
  const tangentU = subtract(surface(u + offset, v), surface(u - offset, v))
  const tangentV = subtract(surface(u, v + offset), surface(u, v - offset))
  return { position: surface(u, v), normal: unit(cross(tangentU, tangentV)) }
}

function grid(surface: Surface, columns: number, rows: number) {
  const points: Sample[] = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const u = (col + 0.3 + (row % 2) * 0.4) / columns
      points.push(surfacePoint(surface, u, (row + 0.5) / rows))
    }
  }
  return points
}

function bust() {
  // Cross sections follow the shoulders, neck, jaw, and crown of a faceless bust.
  const sections = [
    [-0.95, 0.81, 0.36, 0.00], [-0.81, 0.85, 0.39, 0.00], [-0.65, 0.70, 0.34, -0.02],
    [-0.47, 0.39, 0.25, -0.05], [-0.34, 0.23, 0.20, -0.055], [-0.21, 0.24, 0.23, -0.025],
    [-0.07, 0.34, 0.29, 0.02], [0.09, 0.40, 0.32, 0.02], [0.29, 0.44, 0.36, 0],
    [0.51, 0.42, 0.35, -0.04], [0.71, 0.34, 0.29, -0.055], [0.84, 0.21, 0.19, -0.06],
    [0.90, 0.035, 0.032, -0.06],
  ]
  const points: Sample[] = []
  let row = 0

  for (let index = 1; index < sections.length; index++) {
    const [y0, w0, d0, z0] = sections[index - 1]
    const [y1, w1, d1, z1] = sections[index]
    const surface: Surface = (t, angle) => {
      const width = w0 + (w1 - w0) * t
      const depth = d0 + (d1 - d0) * t
      const y = y0 + (y1 - y0) * t
      const x = width * Math.cos(angle)
      const nose = 0.044 * Math.exp(-((y - 0.24) ** 2 / 0.02 + x ** 2 / 0.009)) * Math.max(0, Math.sin(angle))
      return [x, y, z0 + (z1 - z0) * t + depth * Math.sin(angle) + nose]
    }
    const rings = Math.max(1, Math.round(Math.hypot(y1 - y0, w1 - w0, d1 - d0) / 0.06))
    for (let ring = 0; ring < rings; ring++, row++) {
      const t = (ring + 0.5) / rings
      const perimeter = tau * Math.hypot(w0 + (w1 - w0) * t, d0 + (d1 - d0) * t) / Math.SQRT2
      const count = Math.max(4, Math.round(perimeter / 0.07))
      for (let col = 0; col < count; col++) {
        points.push(surfacePoint(surface, t, tau * (col + 0.5 * (row % 2)) / count))
      }
    }
  }
  return points
}

function box(center: Vector, size: Vector, spacing: number): Sample[] {
  const points: Sample[] = []
  for (const axis of [0, 1, 2]) {
    const u = (axis + 1) % 3
    const v = (axis + 2) % 3
    const columns = Math.max(1, Math.round(size[u] / spacing))
    const rows = Math.max(1, Math.round(size[v] / spacing))
    for (const side of [-1, 1]) {
      const normal: Vector = [0, 0, 0]
      normal[axis] = side
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          const position: Vector = [...center]
          position[axis] += side * size[axis] / 2
          position[u] += size[u] * ((col + 0.5) / columns - 0.5)
          position[v] += size[v] * ((row + 0.5) / rows - 0.5)
          points.push({ position, normal })
        }
      }
    }
  }
  return points
}

function architecture() {
  const modules: Vector[] = [
    [-0.4, -0.4, -0.4], [0.4, -0.4, -0.4], [-0.4, -0.4, 0.4], [0.4, -0.4, 0.4],
    [-0.4, 0.4, -0.4], [0.4, 0.4, -0.4], [-0.4, 0.4, 0.4],
  ]
  return modules.flatMap(center => box(center, [0.63, 0.63, 0.63], 0.112))
}

function kernel() {
  const chassis = [
    ...box([0, -0.68, 0.03], [1.64, 0.09, 1.04], 0.118),
    ...box([0, -0.43, 0.03], [1.42, 0.095, 0.89], 0.118),
    ...box([0, 0.74, 0], [1.75, 0.14, 0.15], 0.074),
    ...box([0, -0.16, 0], [1.75, 0.105, 0.15], 0.074),
    ...box([-0.82, 0.30, 0], [0.10, 0.91, 0.15], 0.074),
    ...box([0.82, 0.30, 0], [0.10, 0.91, 0.15], 0.074),
  ]
  const prompt = [
    ...stroke([[-0.49, 0.54, 0.055], [-0.25, 0.35, 0.075], [-0.49, 0.15, 0.055]], 0.047, 24),
    ...stroke([[-0.12, 0.13, 0.060], [0.23, 0.13, 0.060]], 0.043, 18),
  ]
  return [...chassis, ...prompt]
}

function curve(a: Vector, b: Vector, c: Vector, d: Vector) {
  return (t: number): Vector => {
    const s = 1 - t
    return a.map((value, index) => s ** 3 * value + 3 * s * s * t * b[index]
      + 3 * s * t * t * c[index] + t ** 3 * d[index]) as Vector
  }
}

function tube(path: (t: number) => Vector, radius: (t: number) => number, rows: number, sides: number) {
  const points: Sample[] = []
  for (let row = 0; row < rows; row++) {
    const t = (row + 0.5) / rows
    const center = path(t)
    const tangent = unit(subtract(path(t + 0.002), path(t - 0.002)))
    const direction = unit(cross(tangent, Math.abs(tangent[2]) > 0.89 ? [0, 1, 0] : [0, 0, 1]))
    const binormal = cross(tangent, direction)
    for (let side = 0; side < sides; side++) {
      const angle = tau * (side + (row % 2) * 0.5) / sides
      const normal = direction.map((value, i) => value * Math.cos(angle) + binormal[i] * Math.sin(angle)) as Vector
      const position = center.map((value, i) => value + radius(t) * normal[i]) as Vector
      points.push({ position, normal })
    }
  }
  return points
}

function stroke(vertices: Vector[], radius: number, rows: number) {
  const spans = vertices.slice(1).map((next, index) => Math.hypot(...subtract(next, vertices[index])))
  const total = spans.reduce((sum, span) => sum + span, 0)
  return tube(t => {
    let remaining = t * total
    let segment = 0
    while (segment < spans.length - 1 && remaining > spans[segment]) remaining -= spans[segment++]
    const fraction = remaining / spans[segment]
    return vertices[segment].map((value, i) => value + fraction * (vertices[segment + 1][i] - value)) as Vector
  }, () => radius, rows, 7)
}

function syntax() {
  type Point = [x: number, y: number]
  const halfStroke = 0.092
  const depth = 0.19
  const spacing = 0.045

  function extrude(outline: Point[]) {
    const edges = outline.map(([x, y], index) => {
      const [endX, endY] = outline[(index + 1) % outline.length]
      return { x, y, endY, dx: endX - x, dy: endY - y }
    })
    const points: Sample[] = []
    const marginSquared = (spacing * 0.26) ** 2
    const minX = Math.min(...outline.map(([x]) => x))
    const maxX = Math.max(...outline.map(([x]) => x))
    const minY = Math.min(...outline.map(([, y]) => y))
    const maxY = Math.max(...outline.map(([, y]) => y))
    const rowHeight = spacing * Math.sqrt(3) / 2

    function inside(x: number, y: number) {
      let filled = false
      for (const edge of edges) {
        const rx = x - edge.x, ry = y - edge.y
        const along = Math.max(0, Math.min(1, (rx * edge.dx + ry * edge.dy) / (edge.dx ** 2 + edge.dy ** 2)))
        if ((rx - along * edge.dx) ** 2 + (ry - along * edge.dy) ** 2 < marginSquared) return false
        if ((edge.y > y) !== (edge.endY > y) && rx < ry * edge.dx / edge.dy) filled = !filled
      }
      return filled
    }

    // Both planar faces use the same staggered lattice. The inset separates
    // their outermost points from the samples on the perpendicular walls.
    for (const side of [-1, 1]) {
      for (let row = 0; minY + row * rowHeight <= maxY; row++) {
        const y = minY + (row + (side > 0 ? 0.5 : 0.2)) * rowHeight
        const offset = (row % 2) * 0.5 + (side > 0 ? 0.25 : 0.5)
        for (let x = minX + spacing * offset; x <= maxX; x += spacing) {
          if (inside(x, y)) points.push({ position: [x, y, side * depth / 2], normal: [0, 0, side] })
        }
      }
    }

    for (const { x, y, dx, dy } of edges) {
      const columns = Math.round(Math.hypot(dx, dy) / spacing)
      const rows = Math.round(depth / rowHeight)
      const normal = unit([dy, -dx, 0])
      for (let row = 0; row < rows; row++) {
        const z = depth * ((row + 0.5) / rows - 0.5)
        for (let col = 0; col < columns; col++) {
          const along = (col + (row % 2 ? 0.62 : 0.38)) / columns
          points.push({ position: [x + along * dx, y + along * dy, z], normal })
        }
      }
    }
    return points
  }

  const elbow = -1.05, arm = 0.43, rise = 0.54
  const armLength = Math.hypot(arm, rise)
  const edgeX = halfStroke * rise / armLength, edgeY = halfStroke * arm / armLength
  const miter = halfStroke * armLength / rise
  const end = elbow + arm
  const left = extrude([
    [end - edgeX, rise + edgeY], [elbow - miter, 0], [end - edgeX, -rise - edgeY],
    [end + edgeX, -rise + edgeY], [elbow + miter, 0], [end + edgeX, rise - edgeY],
  ])
  const slashX = 0.195, slashY = 0.455
  const slashLength = Math.hypot(slashX, slashY)
  const slashEdgeX = halfStroke * slashY / slashLength, slashEdgeY = halfStroke * slashX / slashLength
  const slash = extrude([
    [-slashX + slashEdgeX, -slashY - slashEdgeY], [slashX + slashEdgeX, slashY - slashEdgeY],
    [slashX - slashEdgeX, slashY + slashEdgeY], [-slashX - slashEdgeX, -slashY + slashEdgeY],
  ])
  return [
    ...left,
    ...slash,
    ...left.map(({ position: [x, y, z], normal: [nx, ny, nz] }): Sample => ({
      position: [-x, y, z], normal: [-nx, ny, nz],
    })),
  ]
}

function brain() {
  // The profile runs from the occipital pole over the crown and around the frontal and temporal lobes.
  const outline = [1, 0.99, 0.96, 0.99, 0.99, 1.01, 1.03, 1.04, 1.03, 0.91, 0.80, 0.85, 0.90, 0.79, 0.78, 0.91]
  const sulci: [Vector, Vector, Vector, Vector][] = [
    // Lateral fissure and central sulcus.
    [[-0.91, 0.01, 0], [-0.60, 0.09, 0], [-0.24, 0.10, 0], [0.34, 0.41, 0]],
    [[0.10, 0.77, 0], [0.27, 0.57, 0], [-0.22, 0.51, 0], [-0.15, 0.25, 0]],
    [[-0.10, 0.75, 0], [-0.12, 0.56, 0], [-0.40, 0.45, 0], [-0.36, 0.21, 0]],
    [[0.33, 0.75, 0], [0.54, 0.60, 0], [0.09, 0.45, 0], [0.13, 0.32, 0]],
    // Frontal, temporal, and posterior folds curve in different directions.
    [[-0.91, 0.45, 0], [-0.75, 0.53, 0], [-0.57, 0.38, 0], [-0.29, 0.57, 0]],
    [[-0.99, 0.24, 0], [-0.82, 0.16, 0], [-0.74, 0.38, 0], [-0.56, 0.27, 0]],
    [[-0.55, -0.13, 0], [-0.22, -0.16, 0], [-0.11, 0.08, 0], [0.48, 0.04, 0]],
    [[-0.32, -0.29, 0], [-0.08, -0.37, 0], [0.10, -0.01, 0], [0.55, -0.13, 0]],
    [[0.48, 0.53, 0], [0.88, 0.52, 0], [0.64, 0.21, 0], [0.45, 0.19, 0]],
    [[0.88, 0.30, 0], [0.62, 0.24, 0], [0.82, 0.08, 0], [0.72, -0.04, 0]],
  ]
  const foldLines = sulci.map(controls => {
    const path = curve(...controls)
    return Array.from({ length: 17 }, (_, index) => path(index / 16))
  })

  function foldAt(x: number, y: number) {
    let nearest = Infinity
    for (const line of foldLines) {
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1]
        const dx = line[i][0] - ax, dy = line[i][1] - ay
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        nearest = Math.min(nearest, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2)
      }
    }
    return Math.exp(-nearest / 0.002)
  }

  const points: Sample[] = []
  for (const hemisphere of [-1, 1]) {
    const sphere = particleGeometry(hemisphere > 0 ? 1_040 : 390)
    const surface: Surface = (angle, latitude) => {
      const step = ((angle / tau + 1) % 1) * outline.length
      const index = Math.floor(step)
      const t = step - index
      const edge = outline[index] * (1 - t) + outline[(index + 1) % outline.length] * t
      const crown = Math.sin(latitude)
      const ripple = 1 + 0.022 * Math.sin(angle * 17 + 0.9 * Math.sin(angle * 3))
      const radius = edge * ripple * Math.cos(latitude)
      const vertical = Math.sin(angle)
      const x = radius * (1.09 * Math.cos(angle) - 0.13 * Math.max(0, vertical) ** 2)
      const y = 0.17 + 0.67 * radius * vertical
      const furrow = crown > 0 ? foldAt(x, y) * Math.sin(latitude + 0.3) : 0
      const width = Math.max(0.01, 0.10 + (crown > 0 ? 0.43 : 0.09) * crown - 0.11 * furrow)
      return [x, y, hemisphere * width]
    }

    for (let index = 0; index < sphere.length; index += 3) {
      const height = sphere[index + 1]
      // Sample the visible side across its projected area so the folds stay legible at small sizes.
      const latitude = hemisphere > 0 ? Math.acos(Math.sqrt((1 - height) / 2)) : Math.asin(height)
      const angle = Math.atan2(sphere[index + 2], sphere[index]) + hemisphere * 0.11
      const { position, normal } = surfacePoint(surface, angle, latitude)
      const fold = latitude > 0 ? foldAt(position[0], position[1]) : 0
      if (fold > 0.49) continue
      const tone = (latitude > 0 && hemisphere > 0 ? 1.12 : 0.50) * (1 - 0.55 * fold)
      points.push({ position, normal: [normal[0] * hemisphere, normal[1] * hemisphere, normal[2] * hemisphere], tone })
    }
  }

  const cerebellarFold = (x: number, y: number) => (0.5 + 0.5 * Math.sin(24 * (y - 0.22 * x - 0.27 * x * x))) ** 4
  const cerebellarSurface: Surface = (angle, latitude) => {
    const x = Math.cos(latitude) * Math.cos(angle)
    const y = Math.cos(latitude) * Math.sin(angle)
    const z = Math.sin(latitude)
    const radius = 1 - 0.065 * cerebellarFold(x, y)
    return [0.59 + x * 0.36 * radius, -0.44 + (0.22 * y + 0.1 * x) * radius, z * 0.31 * radius]
  }
  const cerebellum = particleGeometry(310)
  for (let index = 0; index < cerebellum.length; index += 3) {
    const latitude = Math.asin(cerebellum[index + 1])
    const angle = Math.atan2(cerebellum[index + 2], cerebellum[index])
    const stripe = cerebellarFold(Math.cos(latitude) * Math.cos(angle), Math.cos(latitude) * Math.sin(angle))
    if (stripe > 0.67) continue
    points.push({ ...surfacePoint(cerebellarSurface, angle, latitude), tone: 1 - 0.65 * stripe })
  }
  const stem = curve([-0.01, -0.30, 0], [-0.03, -0.51, 0.05], [0.08, -0.68, 0.04], [0.16, -0.82, 0.02])
  return [...points, ...tube(stem, t => 0.123 - t * 0.062, 12, 8)]
}

function openBook(density = 1) {
  const steps = (count: number) => Math.round(count * density)
  const points: Sample[] = []
  for (const side of [-1, 1]) {
    const lift = (u: number) => 0.15 * Math.sin(Math.PI * u * 0.83) - 0.086 * (1 - u) ** 3
    const page = (u: number, v: number, depth = 0): Vector => [
      side * (0.043 + 0.88 * u),
      (v - 0.5) * 1.24 + lift(u) - 0.028 * depth,
      0.19 * Math.sin(Math.PI * u * 0.87) - 0.11 * u - 0.11 * depth,
    ]
    const lines = [
      { y: 0.69, end: 0.83 }, { y: 0.53, end: 0.82 }, { y: 0.37, end: side < 0 ? 0.64 : 0.70 },
    ]
    const face: Surface = (u, v) => page(side < 0 ? 1 - u : u, v)
    for (const sample of grid(face, steps(21), steps(24))) {
      const [x, y] = sample.position
      const u = (Math.abs(x) - 0.043) / 0.88
      const v = (y - lift(u)) / 1.24 + 0.5
      if (lines.some(line => Math.abs(v - line.y) < 0.03 && u > 0.18 && u < line.end + 0.02)) continue
      points.push({ ...sample, tone: 0.74 })
    }

    // The lines replace points in the paper rather than sitting on top of them.
    for (const { y, end } of lines) {
      const line: Surface = (u, v) => page(0.20 + (end - 0.20) * (side < 0 ? 1 - u : u), y + (v - 0.5) * 0.034)
      points.push(...grid(line, steps(21), steps(2)))
    }

    for (const edge of [0, 1]) {
      points.push(...grid((u, v) => page(u, edge, v), steps(23), steps(3)))
    }
    points.push(...grid((v, depth) => page(1, v, depth), steps(26), steps(3)))
  }
  const spine = tube(t => [0, (t - 0.5) * 1.23 - 0.09, -0.105], () => 0.026, steps(24), steps(4))
  return [...points, ...spine]
}

function pen(density = 1) {
  const steps = (count: number) => Math.round(count * density)
  const barrel = grid((u, v) => {
    const y = -0.61 + v * 1.65
    const cap = y > 0.38
    const crown = Math.max(0, y - 0.91)
    const bands = Math.exp(-(((y - 0.40) / 0.038) ** 2)) + Math.exp(-(((y + 0.55) / 0.035) ** 2))
    const radius = (cap ? 0.162 : 0.115 + (y + 0.61) * 0.034) + 0.017 * bands - crown * 0.64
    return [radius * Math.cos(-tau * u), y, radius * Math.sin(-tau * u)]
  }, steps(22), steps(38))
  const nib = grid((u, v) => {
    const width = (u - 0.5) * 2
    const y = -1.11 + v * 0.53
    const curve = 1 - width * width
    return [width * (0.008 + 0.141 * v ** 0.8), y, 0.049 + 0.056 * curve * v]
  }, steps(11), steps(12)).filter(({ position: [x, y] }) => {
    const slit = Math.abs(x) < 0.012 && y < -0.84
    const vent = Math.hypot(x, y + 0.84) < 0.036
    return !slit && !vent
  })
  const clip = tube(curve([0, 0.93, 0.123], [-0.02, 0.88, 0.236], [-0.02, 0.52, 0.215], [0, 0.49, 0.159]), () => 0.030, steps(19), steps(6))
  const roll = 0.76
  const orient = ([x, y, z]: Vector): Vector => [x * Math.cos(roll) + y * Math.sin(roll), y * Math.cos(roll) - x * Math.sin(roll), z]
  return [...barrel, ...nib, ...clip].map(({ position, normal }) => ({ position: orient(position), normal: orient(normal) }))
}

function connection(density = 1) {
  const steps = (count: number) => Math.round(count * density)
  return [
    ...tube(t => [0.69 * Math.cos(t * tau) - 0.36, 0.69 * Math.sin(t * tau), 0], () => 0.067, steps(77), steps(6)),
    ...tube(t => [0.65 * Math.cos(t * tau) + 0.35, 0, 0.65 * Math.sin(t * tau)], () => 0.067, steps(74), steps(6)),
  ]
}

const sculptureTargets = {
  experience: (count: number) => openBook(Math.sqrt(count / 1_510) * 1.08).map(sample => sample.position),
  writing: (count: number) => pen(Math.sqrt(count / 950) * 1.07).map(sample => sample.position),
  contact: (count: number) => {
    // Tilt the rings so both openings are readable as soon as the morph settles.
    const tilt = 0.40
    const sin = Math.sin(tilt), cos = Math.cos(tilt)
    return connection(Math.sqrt(count / 906) * 1.08).map(({ position: [x, y, z] }): Vector =>
      [x, y * cos - z * sin, y * sin + z * cos])
  },
}

export function sculptureTarget(kind: keyof typeof sculptureTargets, count: number): Vector[] {
  const target = sculptureTargets[kind](count)
  return Array.from({ length: count }, (_, index) =>
    target[Math.floor((index + 0.5) * target.length / count)])
}

export const sculptureModels = {
  about: { points: bust(), yaw: 0.42, pitch: 0.06, swing: 0.24, period: 17 },
  origo: { points: architecture(), yaw: 0.73, pitch: 0.53, swing: 0.14, period: 18, shell: true },
  tunaos: { points: kernel(), yaw: 0.42, pitch: 0.24, swing: 0.17, period: 19, shell: true },
  noct: { points: syntax(), yaw: -0.18, pitch: 0.18, swing: 0.17, period: 19, shell: true },
  neuro: { points: brain(), yaw: -0.23, pitch: 0.17, swing: 0.12, period: 19, shell: true },
  experience: { points: openBook(), yaw: -0.32, pitch: 0.24, swing: 0.22, period: 20 },
  writing: { points: pen(1.13), yaw: -0.21, pitch: 0.22, swing: 0.24, period: 18 },
  contact: { points: connection(1.32), yaw: 0.31, pitch: 0.52, swing: 0.21, period: 20 },
} satisfies Record<string, Model>

export type SculptureKind = keyof typeof sculptureModels
export type SculptureModel = Model
