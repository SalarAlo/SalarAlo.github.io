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
    const rings = Math.max(1, Math.round(Math.hypot(y1 - y0, w1 - w0, d1 - d0) / 0.084))
    for (let ring = 0; ring < rings; ring++, row++) {
      const t = (ring + 0.5) / rings
      const perimeter = tau * Math.hypot(w0 + (w1 - w0) * t, d0 + (d1 - d0) * t) / Math.SQRT2
      const count = Math.max(4, Math.round(perimeter / 0.098))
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
  return modules.flatMap(center => box(center, [0.63, 0.63, 0.63], 0.145))
}

function kernel() {
  const chassis = [
    ...box([0, -0.68, 0.03], [1.64, 0.09, 1.04], 0.144),
    ...box([0, -0.43, 0.03], [1.42, 0.095, 0.89], 0.144),
    ...box([0, 0.74, 0], [1.75, 0.14, 0.15], 0.088),
    ...box([0, -0.16, 0], [1.75, 0.105, 0.15], 0.088),
    ...box([-0.82, 0.30, 0], [0.10, 0.91, 0.15], 0.088),
    ...box([0.82, 0.30, 0], [0.10, 0.91, 0.15], 0.088),
  ]
  const prompt = [
    ...stroke([[-0.49, 0.54, 0.055], [-0.25, 0.35, 0.075], [-0.49, 0.15, 0.055]], 0.047, 18),
    ...stroke([[-0.12, 0.13, 0.060], [0.23, 0.13, 0.060]], 0.043, 13),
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
  return [
    ...stroke([[-0.65, 0.53, -0.02], [-1.06, 0, 0.07], [-0.65, -0.53, -0.02]], 0.086, 32),
    ...stroke([[-0.23, -0.69, 0.03], [0.25, 0.69, 0.03]], 0.075, 31),
    ...stroke([[0.65, 0.53, -0.02], [1.06, 0, 0.07], [0.65, -0.53, -0.02]], 0.086, 32),
  ]
}

function brain() {
  const sphere = particleGeometry(425)
  const points: Sample[] = []
  for (const hemisphere of [-1, 1]) {
    function sulcus(latitude: number, longitude: number) {
      const crease = Math.sin(8 * longitude + 4.7 * latitude + 0.82 * Math.sin(latitude * 5 + hemisphere * 0.68))
      const branch = Math.cos(13 * latitude - 2.6 * Math.cos(latitude) * Math.sin(longitude) + hemisphere * 0.68)
      return Math.max((0.5 + 0.5 * crease) ** 8 * Math.cos(latitude), (0.5 + 0.5 * branch) ** 9 * 0.62)
    }

    const surface: Surface = (latitude, longitude) => {
      const horizontal = Math.cos(latitude)
      const x = horizontal * Math.cos(longitude)
      const y = Math.sin(latitude)
      const z = horizontal * Math.sin(longitude)
      const folds = 1 - 0.10 * sulcus(latitude, longitude)
      return [
        hemisphere * 0.423 + x * 0.407 * folds,
        y * 0.56 * folds + 0.069 * z,
        z * 0.72 * folds,
      ]
    }

    for (let index = 0; index < sphere.length; index += 3) {
      const latitude = Math.asin(sphere[index + 1])
      const longitude = Math.atan2(sphere[index + 2], sphere[index]) + hemisphere * 0.36
      points.push({ ...surfacePoint(surface, latitude, longitude), tone: 1 - 0.46 * sulcus(latitude, longitude) })
    }
  }
  const stem = curve([0, -0.36, -0.36], [-0.04, -0.46, -0.39], [-0.02, -0.64, -0.45], [0.01, -0.75, -0.41])
  return [...points, ...tube(stem, t => 0.146 - t * 0.069, 10, 10)]
}

function progression() {
  return [0.72, 0.685, 0.635, 0.582, 0.52].flatMap((radius, level) => tube(t => {
    const angle = t * tau
    const x = radius * Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** 0.64
    const z = radius * Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** 0.64
    const twist = (level - 2) * 0.10
    return [x * Math.cos(twist) - z * Math.sin(twist), (level - 2) * 0.36, z * Math.cos(twist) + x * Math.sin(twist)]
  }, () => 0.039, Math.round(radius * 87), 4))
}

function pen() {
  const barrel = grid((u, v) => {
    const y = -0.61 + v * 1.65
    const cap = y > 0.38
    const crown = Math.max(0, y - 0.91)
    const bands = Math.exp(-(((y - 0.40) / 0.038) ** 2)) + Math.exp(-(((y + 0.55) / 0.035) ** 2))
    const radius = (cap ? 0.162 : 0.115 + (y + 0.61) * 0.034) + 0.017 * bands - crown * 0.64
    return [radius * Math.cos(-tau * u), y, radius * Math.sin(-tau * u)]
  }, 22, 38)
  const nib = grid((u, v) => {
    const width = (u - 0.5) * 2
    const y = -1.11 + v * 0.53
    const curve = 1 - width * width
    return [width * (0.008 + 0.141 * v ** 0.8), y, 0.049 + 0.056 * curve * v]
  }, 11, 12).filter(({ position: [x, y] }) => {
    const slit = Math.abs(x) < 0.012 && y < -0.84
    const vent = Math.hypot(x, y + 0.84) < 0.036
    return !slit && !vent
  })
  const clip = tube(curve([0, 0.93, 0.123], [-0.02, 0.88, 0.236], [-0.02, 0.52, 0.215], [0, 0.49, 0.159]), () => 0.030, 19, 6)
  const roll = 0.76
  const orient = ([x, y, z]: Vector): Vector => [x * Math.cos(roll) + y * Math.sin(roll), y * Math.cos(roll) - x * Math.sin(roll), z]
  return [...barrel, ...nib, ...clip].map(({ position, normal }) => ({ position: orient(position), normal: orient(normal) }))
}

function connection() {
  return [
    ...tube(t => [0.69 * Math.cos(t * tau) - 0.36, 0.69 * Math.sin(t * tau), 0], () => 0.067, 77, 6),
    ...tube(t => [0.65 * Math.cos(t * tau) + 0.35, 0, 0.65 * Math.sin(t * tau)], () => 0.067, 74, 6),
  ]
}

export const sculptureModels = {
  about: { points: bust(), yaw: 0.42, pitch: 0.06, swing: 0.24, period: 17 },
  origo: { points: architecture(), yaw: 0.73, pitch: 0.53, swing: 0.14, period: 18, shell: true },
  tunaos: { points: kernel(), yaw: 0.42, pitch: 0.24, swing: 0.17, period: 19, shell: true },
  noct: { points: syntax(), yaw: -0.24, pitch: 0.13, swing: 0.26, period: 16 },
  neuro: { points: brain(), yaw: 0.29, pitch: 0.48, swing: 0.25, period: 17, flow: 0.017 },
  experience: { points: progression(), yaw: 0.47, pitch: 0.31, swing: 0.19, period: 20 },
  writing: { points: pen(), yaw: -0.21, pitch: 0.22, swing: 0.24, period: 18 },
  contact: { points: connection(), yaw: 0.31, pitch: 0.52, swing: 0.21, period: 20 },
} satisfies Record<string, Model>

export type SculptureKind = keyof typeof sculptureModels
export type SculptureModel = Model
