const KEY_LIGHT = normalize([-0.55, 0.78, 0.3])
const FILL_LIGHT = normalize([0.62, -0.42, 0.45])
const DUST_SHARE = 0.02
const SPECKS_PER_SEED = 6
const FLOATS_PER_POINT = 9

const CLUSTERS = [
  { group: 'back', x: 0.3, y: -1.75, z: -5.6, width: 5.4, height: 0.45, depth: 1.4, puffs: 30, size: 0.7, share: 0.14, tint: 0.4 },
  { group: 'back', x: -2.75, y: -1, z: -3.1, width: 1.5, height: 0.95, depth: 0.8, puffs: 16, size: 0.55, share: 0.14, tint: 0 },
  { group: 'back', x: 2.85, y: -1.15, z: -2.7, width: 1.4, height: 0.8, depth: 0.8, puffs: 14, size: 0.5, share: 0.12, tint: 0.85 },
  { group: 'back', x: 0.3, y: 0.8, z: -2.9, width: 1.5, height: 0.35, depth: 0.6, puffs: 9, size: 0.38, share: 0.05, tint: 0.25 },
  { group: 'back', x: -0.2, y: -2.05, z: -1.6, width: 1.7, height: 0.45, depth: 0.8, puffs: 10, size: 0.42, share: 0.05, tint: 0.6 },
  { group: 'ring', x: 0, y: -0.2, z: 0, width: 0.7, height: 0.12, depth: 0.7, puffs: 8, size: 0.34, share: 0.06, tint: 0.2 },
  { group: 'ring', shape: 'ring', puffs: 18, size: 0.3, share: 0.36, tint: 0.08 }
]

const PINK = [
  [0.06, 0.03, 0.12],
  [0.18, 0.08, 0.34],
  [0.36, 0.17, 0.6],
  [0.62, 0.3, 0.78],
  [0.93, 0.56, 0.84],
  [1, 0.86, 0.95]
]

const MINT = [
  [0.03, 0.06, 0.12],
  [0.07, 0.17, 0.27],
  [0.13, 0.36, 0.42],
  [0.3, 0.64, 0.6],
  [0.58, 0.9, 0.78],
  [0.88, 1, 0.93]
]

function normalize(v) {
  const length = Math.hypot(v[0], v[1], v[2])
  return [v[0] / length, v[1] / length, v[2] / length]
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value))
}

function mix(a, b, t) {
  return a + (b - a) * t
}

function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function bellRandom() {
  return Math.random() + Math.random() + Math.random() - 1.5
}

function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function valueNoise(x, y, z) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const fx = smoothstep(0, 1, x - ix)
  const fy = smoothstep(0, 1, y - iy)
  const fz = smoothstep(0, 1, z - iz)
  const nearBottom = mix(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx)
  const nearTop = mix(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx)
  const farBottom = mix(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx)
  const farTop = mix(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx)
  return mix(mix(nearBottom, nearTop, fy), mix(farBottom, farTop, fy), fz)
}

function fbm(x, y, z) {
  let sum = 0
  let amplitude = 0.5
  for (let octave = 0; octave < 4; octave++) {
    sum += amplitude * valueNoise(x, y, z)
    x = x * 2.03 + 17.1
    y = y * 2.03 + 3.7
    z = z * 2.03 + 9.3
    amplitude *= 0.5
  }
  return sum / 0.9375
}

function ramp(stops, t) {
  const scaled = clamp(t, 0, 1) * (stops.length - 1)
  const index = Math.min(Math.floor(scaled), stops.length - 2)
  const local = scaled - index
  const a = stops[index]
  const b = stops[index + 1]
  return [mix(a[0], b[0], local), mix(a[1], b[1], local), mix(a[2], b[2], local)]
}

function mixColor(a, b, t) {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}

function ringPuff(cluster, i, a, b, c, d) {
  const angle = ((i + a * 0.6) / cluster.puffs) * Math.PI * 2
  const front = Math.max(0, Math.cos(angle))
  const reach = 0.95 + (c - 0.5) * 0.3
  return {
    x: Math.sin(angle) * reach,
    y: -0.08 + (d - 0.5) * 0.24 - front * 0.1,
    z: Math.cos(angle) * reach,
    r: cluster.size * (0.75 + b * 0.5) * (1 - front * 0.35),
    light: 0.48 + (d - 0.5) * 0.12,
    tint: clamp(cluster.tint + 0.6 * smoothstep(-0.4, 0.9, Math.sin(angle)), 0, 1)
  }
}

function heapPuff(cluster, a, b, c, d) {
  const rise = Math.pow(b, 1.4)
  return {
    x: cluster.x + (a - 0.5) * 2 * cluster.width * (1 - rise * 0.35),
    y: cluster.y + rise * cluster.height,
    z: cluster.z + (c - 0.5) * 2 * cluster.depth,
    r: cluster.size * (0.6 + d * 0.6) * (1 - rise * 0.4),
    light: 0.34 + rise * 0.32,
    tint: cluster.tint
  }
}

function makePuffs(cluster, index, total) {
  const puffs = []
  for (let i = 0; i < cluster.puffs; i++) {
    const a = hash(i, index, 11)
    const b = hash(i, index, 23)
    const c = hash(i, index, 37)
    const d = hash(i, index, 51)
    puffs.push(cluster.shape === 'ring' ? ringPuff(cluster, i, a, b, c, d) : heapPuff(cluster, a, b, c, d))
  }
  const weight = puffs.reduce((sum, puff) => sum + puff.r * puff.r, 0)
  puffs.forEach((puff, i) => {
    puff.seeds = Math.round((total * cluster.share * puff.r * puff.r) / (weight * SPECKS_PER_SEED))
    puff.salt = index * 31 + i * 7.3
  })
  return puffs
}

function shadeSeed(puff, gx, gy, gz, grain) {
  const reach = Math.hypot(gx, gy, gz) + 1e-6
  const rim = smoothstep(0.1, 0.9, reach)
  const keyFacing = (gx * KEY_LIGHT[0] + gy * KEY_LIGHT[1] + gz * KEY_LIGHT[2]) / reach
  const fillFacing = (gx * FILL_LIGHT[0] + gy * FILL_LIGHT[1] + gz * FILL_LIGHT[2]) / reach
  const tone = clamp(puff.light + rim * keyFacing * 0.4 + (grain - 0.5) * 0.6, 0, 0.92)
  const tint = clamp(puff.tint + rim * Math.max(fillFacing, 0) * 0.45, 0, 1)
  return {
    x: puff.x + gx * puff.r,
    y: puff.y + gy * puff.r * 0.85,
    z: puff.z + gz * puff.r,
    color: mixColor(ramp(PINK, tone), ramp(MINT, tone), tint),
    alpha: 0.28 + tone * 0.5
  }
}

function writePoint(data, index, x, y, z, color, alpha) {
  const at = index * FLOATS_PER_POINT
  data[at] = x
  data[at + 1] = y
  data[at + 2] = z
  data[at + 3] = color[0]
  data[at + 4] = color[1]
  data[at + 5] = color[2]
  data[at + 6] = 0.8 + Math.random() * 0.6
  data[at + 7] = alpha
  data[at + 8] = Math.random() * 6.283
}

function addPuff(data, count, puff) {
  const spread = 0.012 + puff.r * 0.04
  for (let made = 0, tries = 0; made < puff.seeds && tries < puff.seeds * 10; tries++) {
    const gx = bellRandom()
    const gy = bellRandom()
    const gz = bellRandom()
    const reach = Math.hypot(gx, gy, gz)
    const grain = fbm((puff.x + gx * puff.r) * 2.4 + puff.salt, (puff.y + gy * puff.r) * 2.4, (puff.z + gz * puff.r) * 2.4)
    if (Math.random() < smoothstep(0.3, 0.62, grain + 0.3 - reach * 0.32)) {
      const seed = shadeSeed(puff, gx, gy, gz, grain)
      for (let i = 0; i < SPECKS_PER_SEED; i++) {
        const x = seed.x + bellRandom() * spread
        const y = seed.y + bellRandom() * spread
        const z = seed.z + bellRandom() * spread
        writePoint(data, count, x, y, z, seed.color, seed.alpha * (0.9 + Math.random() * 0.2))
        count++
      }
      made++
    }
  }
  return count
}

function addDust(data, count, wanted) {
  for (let made = 0; made < wanted;) {
    const x = (Math.random() - 0.5) * 11
    const y = -2.6 + Math.random() * 3.6
    const z = -8 + Math.random() * 4
    if (fbm(x * 0.5, y * 0.5, z * 0.5) > 0.58) {
      const tint = smoothstep(0.4, 0.7, valueNoise(x * 0.3 + 20, y * 0.3, z * 0.3))
      writePoint(data, count, x, y, z, mixColor(ramp(PINK, 0.5), ramp(MINT, 0.55), tint), 0.15 + Math.random() * 0.2)
      count++
      made++
    }
  }
  return count
}

function sortFarFirst(puffs, tilt) {
  const lean = Math.sin(tilt)
  const level = Math.cos(tilt)
  return puffs.sort((a, b) => (a.y * lean + a.z * level) - (b.y * lean + b.z * level))
}

function planGroup(group, total, tilt) {
  const puffs = CLUSTERS.flatMap((cluster, index) => (cluster.group === group ? makePuffs(cluster, index, total) : []))
  const share = CLUSTERS.filter((cluster) => cluster.group === group).reduce((sum, cluster) => sum + cluster.share, 0)
  const dust = group === 'back' ? Math.round(total * DUST_SHARE) : 0
  return { puffs: sortFarFirst(puffs, tilt), dust, data: new Float32Array(Math.round(total * share * 1.1 + dust) * FLOATS_PER_POINT) }
}

function fillGroup(plan, onDone, isStopped) {
  let count = addDust(plan.data, 0, plan.dust)
  let next = 0
  const work = () => {
    if (isStopped()) {
      return
    }
    const pauseAt = performance.now() + 10
    while (next < plan.puffs.length && performance.now() < pauseAt) {
      count = addPuff(plan.data, count, plan.puffs[next])
      next++
    }
    if (next < plan.puffs.length) {
      setTimeout(work, 0)
    } else {
      onDone(plan.data.subarray(0, count * FLOATS_PER_POINT))
    }
  }
  work()
}

export const buildCloud = ({ total, backTilt, ringTilt, onBack, onRing, isStopped }) => {
  fillGroup(planGroup('back', total, backTilt), (data) => {
    onBack(data)
    fillGroup(planGroup('ring', total, ringTilt), onRing, isStopped)
  }, isStopped)
}

export const pointCount = (data) => data.length / FLOATS_PER_POINT
