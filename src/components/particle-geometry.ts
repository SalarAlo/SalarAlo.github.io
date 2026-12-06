const goldenAngle = Math.PI * (3 - Math.sqrt(5))

export function particleGeometry(count: number) {
  const positions = new Float32Array(count * 3)

  for (let index = 0; index < count; index++) {
    const y = 1 - 2 * (index + 0.5) / count
    const radius = Math.sqrt(1 - y * y)
    const longitude = index * goldenAngle
    positions[index * 3] = radius * Math.cos(longitude)
    positions[index * 3 + 1] = y
    positions[index * 3 + 2] = radius * Math.sin(longitude)
  }

  return positions
}
