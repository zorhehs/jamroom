const NEAR = 0.1
const FAR = 40

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

const normalize = (v) => {
  const length = Math.hypot(v[0], v[1], v[2])
  return [v[0] / length, v[1] / length, v[2] / length]
}

export const orbit = (distance, yaw, pitch) => [
  distance * Math.sin(yaw) * Math.cos(pitch),
  distance * Math.sin(pitch),
  distance * Math.cos(yaw) * Math.cos(pitch)
]

export const lookAtCentre = (eye, view = new Float32Array(16)) => {
  const zAxis = normalize(eye)
  const xAxis = normalize([zAxis[2], 0, -zAxis[0]])
  const yAxis = [
    zAxis[1] * xAxis[2] - zAxis[2] * xAxis[1],
    zAxis[2] * xAxis[0] - zAxis[0] * xAxis[2],
    zAxis[0] * xAxis[1] - zAxis[1] * xAxis[0]
  ]
  view.set([
    xAxis[0], yAxis[0], zAxis[0], 0,
    xAxis[1], yAxis[1], zAxis[1], 0,
    xAxis[2], yAxis[2], zAxis[2], 0,
    -dot(xAxis, eye), -dot(yAxis, eye), -dot(zAxis, eye), 1
  ])
  return view
}

const toScreen = (view, p) => {
  const x = view[0] * p[0] + view[4] * p[1] + view[8] * p[2] + view[12]
  const y = view[1] * p[0] + view[5] * p[1] + view[9] * p[2] + view[13]
  const z = view[2] * p[0] + view[6] * p[1] + view[10] * p[2] + view[14]
  return { x: x / -z, y: y / -z, near: p[2] > 0 }
}

const ringPoints = (view, half) => {
  const points = []
  for (let i = 0; i < 240; i++) {
    const angle = (i / 240) * Math.PI * 2
    points.push(toScreen(view, [Math.sin(angle), half, Math.cos(angle)]))
    points.push(toScreen(view, [Math.sin(angle), -half, Math.cos(angle)]))
  }
  return points
}

export const measureRing = (distance, tilt, half) => {
  const points = ringPoints(lookAtCentre(orbit(distance, 0, tilt)), half)
  const box = {
    left: Math.min(...points.map((p) => p.x)),
    right: Math.max(...points.map((p) => p.x)),
    top: Math.max(...points.map((p) => p.y)),
    bottom: Math.min(...points.map((p) => p.y))
  }
  const width = box.right - box.left
  const clearBelow = (share) => {
    const reach = (share * width) / 2
    const lowest = Math.min(...points.filter((p) => p.near && Math.abs(p.x) <= reach).map((p) => p.y))
    return (box.top - lowest) / width
  }
  return { box, ratio: (box.top - box.bottom) / width, clear: clearBelow(0.62), wide: clearBelow(0.8), waist: clearBelow(1.02) }
}

export const fitProjection = (box, rect, width, height, projection) => {
  const scale = Math.min(rect.width / (box.right - box.left), rect.height / (box.top - box.bottom))
  const centreX = rect.left + rect.width / 2
  const centreY = rect.top + rect.height / 2
  const boxX = (box.left + box.right) / 2
  const boxY = (box.top + box.bottom) / 2
  projection.fill(0)
  projection[0] = (2 * scale) / width
  projection[5] = (2 * scale) / height
  projection[8] = 1 - (2 * (centreX - boxX * scale)) / width
  projection[9] = (2 * (centreY + boxY * scale)) / height - 1
  projection[10] = (FAR + NEAR) / (NEAR - FAR)
  projection[11] = -1
  projection[14] = (2 * FAR * NEAR) / (NEAR - FAR)
  return scale
}
