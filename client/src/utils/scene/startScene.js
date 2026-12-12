import { buildCloud, pointCount } from './cloud.js'
import { fitProjection, lookAtCentre, measureRing, orbit } from './camera.js'
import { loadCoverColor } from './coverColor.js'
import { bindAttributes, createBandMesh, createProgram, unbindAttributes } from './glTools.js'
import { paintLetters, waitForDisplayFont } from './letters.js'
import { particleFragment, particleVertex, ringFragment, ringVertex } from './shaders.js'

const DISTANCE = 4.4
const RING_TILT = -0.3
const CLOUD_TILT = 0.24
const SPIN_SPEED = 0.09
const BAND_HEIGHT = (Math.PI * 2) / 16
const VIOLET = [0.7, 0.55, 1]
const PARTICLE_LAYOUT = [
  { name: 'aPosition', size: 3 },
  { name: 'aColor', size: 3 },
  { name: 'aStyle', size: 3 }
]
const RING_LAYOUT = [{ name: 'aBand', size: 2 }]
const ROOM = { cloud: 0, tint: 0.6, fps: 30, pixelRatio: 1.25 }

const smoothstep = (edge0, edge1, value) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

const approach = (current, target, seconds, time) => current + (target - current) * (1 - Math.exp(-seconds / time))

const mixRect = (a, b, t) => ({
  left: a.left + (b.left - a.left) * t,
  top: a.top + (b.top - a.top) * t,
  width: a.width + (b.width - a.width) * t,
  height: a.height + (b.height - a.height) * t
})

const particleTotal = () => {
  const width = Math.min(window.innerWidth, window.screen.width || window.innerWidth)
  if (width < 700) {
    return 90000
  }
  return width < 1200 ? 190000 : 270000
}

const pixelRatioLimit = () => Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2)

const readSlot = () => {
  const element = document.querySelector('[data-ring]')
  if (!element) {
    return { element: null, rect: null }
  }
  const box = element.getBoundingClientRect()
  if (box.width < 1) {
    return { element, rect: null }
  }
  return { element, rect: { left: box.left, top: box.top, width: box.width, height: box.height } }
}

const publishRingShape = (shape) => {
  const style = document.documentElement.style
  style.setProperty('--ring-ratio', shape.ratio.toFixed(4))
  style.setProperty('--ring-clear', shape.clear.toFixed(4))
  style.setProperty('--ring-clear-wide', shape.wide.toFixed(4))
  style.setProperty('--ring-waist', shape.waist.toFixed(4))
}

export const startScene = (root) => {
  const canvas = root.querySelector('canvas')
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' })
  const shape = { ring: measureRing(DISTANCE, RING_TILT, 0.13), cloud: measureRing(DISTANCE, CLOUD_TILT, 0.13) }
  publishRingShape(shape.ring)

  if (!gl) {
    document.documentElement.classList.add('scene-flat')
    return { setRoom: () => {}, setCover: () => {}, stop: () => {} }
  }

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const view = new Float32Array(16)
  const projection = new Float32Array(16)
  const pointer = { x: 0, y: 0 }
  const eased = { x: 0, y: 0 }
  const groups = { back: { buffer: null, data: null }, ring: { buffer: null, data: null } }
  const tint = VIOLET.slice()
  const gpu = {}

  let stopped = false
  let frameId = 0
  let lastFrame = 0
  let lastDraw = 0
  let lastKey = ''
  let clock = 0
  let width = 1
  let height = 1
  let pixelRatio = 1
  let ratioLimit = pixelRatioLimit()
  let letters = null
  let cloudShownAt = 0
  let inRoom = false
  let coverUrl = null
  let tintTarget = null
  let tintAmount = 0
  let cloudAlpha = 1
  let ringAlpha = 0
  let ringRect = null
  let slot = null
  let moveFrom = null
  let moveStart = 0
  let slowDraws = 0
  let countedDraws = 0

  const uploadGroup = (group) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, group.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, group.data, gl.STATIC_DRAW)
  }

  const uploadLetters = () => {
    gl.bindTexture(gl.TEXTURE_2D, gpu.letters)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, letters.sheet)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (gpu.anisotropy) {
      const strongest = gl.getParameter(gpu.anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)
      gl.texParameterf(gl.TEXTURE_2D, gpu.anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, strongest))
    }
  }

  const setupGraphics = () => {
    gpu.particles = createProgram(gl, particleVertex, particleFragment)
    gpu.ring = createProgram(gl, ringVertex, ringFragment)
    const band = createBandMesh(256)
    gpu.bandVertices = band.length / 2
    gpu.band = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.band)
    gl.bufferData(gl.ARRAY_BUFFER, band, gl.STATIC_DRAW)
    gpu.letters = gl.createTexture()
    gpu.anisotropy = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
    Object.values(groups).forEach((group) => {
      group.buffer = gl.createBuffer()
      if (group.data) {
        uploadGroup(group)
      }
    })
    if (letters) {
      uploadLetters()
    }
    gl.clearColor(0, 0, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
  }

  const releaseGraphics = () => {
    gl.deleteProgram(gpu.particles.program)
    gl.deleteProgram(gpu.ring.program)
    gl.deleteBuffer(gpu.band)
    gl.deleteTexture(gpu.letters)
    Object.values(groups).forEach((group) => gl.deleteBuffer(group.buffer))
  }

  const cloudRect = () => {
    const wide = width > height
    const ringWidth = wide ? Math.min(width * 0.5, 1000) : width * 0.92
    const ringHeight = ringWidth * shape.cloud.ratio
    return { left: (width - ringWidth) / 2, top: height * (wide ? 0.4 : 0.36) - ringHeight / 2, width: ringWidth, height: ringHeight }
  }

  const drawParticles = (group, scale, alpha) => {
    if (!group.data || alpha < 0.005) {
      return
    }
    const shader = gpu.particles
    gl.useProgram(shader.program)
    bindAttributes(gl, shader, group.buffer, PARTICLE_LAYOUT)
    gl.uniformMatrix4fv(shader.uniforms.uProjection, false, projection)
    gl.uniformMatrix4fv(shader.uniforms.uView, false, view)
    gl.uniform1f(shader.uniforms.uTime, clock)
    gl.uniform1f(shader.uniforms.uPixelRatio, pixelRatio)
    gl.uniform1f(shader.uniforms.uPointScale, 4.4 * Math.sqrt(scale / 1200))
    gl.uniform1f(shader.uniforms.uAlpha, alpha)
    gl.uniform3fv(shader.uniforms.uTint, tint)
    gl.uniform1f(shader.uniforms.uTintAmount, tintAmount)
    gl.depthMask(false)
    gl.drawArrays(gl.POINTS, 0, pointCount(group.data))
    gl.depthMask(true)
    unbindAttributes(gl, shader)
  }

  const drawRing = (eye, alpha) => {
    const shader = gpu.ring
    gl.useProgram(shader.program)
    bindAttributes(gl, shader, gpu.band, RING_LAYOUT)
    gl.uniformMatrix4fv(shader.uniforms.uProjection, false, projection)
    gl.uniformMatrix4fv(shader.uniforms.uView, false, view)
    gl.uniform3fv(shader.uniforms.uCamera, eye)
    gl.uniform1f(shader.uniforms.uSpin, letters.startSpin - clock * SPIN_SPEED)
    gl.uniform1f(shader.uniforms.uHeight, BAND_HEIGHT)
    gl.uniform1f(shader.uniforms.uAlpha, alpha)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, gpu.letters)
    gl.uniform1i(shader.uniforms.uLetters, 0)
    gl.depthMask(alpha > 0.98)
    gl.enable(gl.CULL_FACE)
    gl.cullFace(gl.FRONT)
    gl.drawArrays(gl.TRIANGLES, 0, gpu.bandVertices)
    gl.cullFace(gl.BACK)
    gl.drawArrays(gl.TRIANGLES, 0, gpu.bandVertices)
    gl.disable(gl.CULL_FACE)
    gl.depthMask(true)
    unbindAttributes(gl, shader)
  }

  const ringOnScreen = () => ringRect && ringAlpha > 0.004 && ringRect.top + ringRect.height * 1.5 > 0 && ringRect.top - ringRect.height * 0.5 < height

  const draw = (now) => {
    const calm = motion.matches
    const reveal = calm ? 1 : smoothstep(0, 1600, now - cloudShownAt)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    lookAtCentre(orbit(DISTANCE, eased.x * 0.06, CLOUD_TILT - eased.y * 0.03), view)
    const cloudScale = fitProjection(shape.cloud.box, cloudRect(), width, height, projection)
    drawParticles(groups.back, cloudScale, cloudAlpha * reveal)
    if (!ringOnScreen()) {
      return
    }
    const eye = orbit(DISTANCE, eased.x * 0.1, RING_TILT - eased.y * 0.02)
    lookAtCentre(eye, view)
    const ringScale = fitProjection(shape.ring.box, ringRect, width, height, projection)
    if (letters) {
      const letterReveal = calm ? 1 : smoothstep(0, 1400, now - letters.shownAt)
      drawRing(eye, ringAlpha * letterReveal)
    }
    drawParticles(groups.ring, ringScale, ringAlpha * reveal)
  }

  const followSlot = (now, calm) => {
    const found = readSlot()
    if (found.element !== slot) {
      moveFrom = found.rect && ringRect && ringAlpha > 0.05 && !calm ? ringRect : null
      moveStart = now
      slot = found.element
    }
    if (!found.rect) {
      return 0
    }
    if (moveFrom) {
      const t = smoothstep(0, 1, (now - moveStart) / 900)
      ringRect = mixRect(moveFrom, found.rect, t)
      if (t >= 1) {
        moveFrom = null
      }
    } else {
      ringRect = found.rect
    }
    return Number(found.element.dataset.ring) || 1
  }

  const updateState = (now, seconds, calm) => {
    const strength = followSlot(now, calm)
    const cloudGoal = inRoom ? ROOM.cloud : 1
    const tintGoal = inRoom && tintTarget ? ROOM.tint : 0
    const step = calm ? Infinity : seconds
    ringAlpha = approach(ringAlpha, strength, step, 0.35)
    cloudAlpha = approach(cloudAlpha, cloudGoal, step, 0.5)
    tintAmount = approach(tintAmount, tintGoal, step, 0.7)
    if (tintTarget) {
      tint.forEach((value, i) => {
        tint[i] = approach(value, tintTarget[i], step, 0.7)
      })
    }
    const follow = inRoom || calm ? 0 : 1
    eased.x = approach(eased.x, pointer.x * follow, calm ? Infinity : seconds, 0.45)
    eased.y = approach(eased.y, pointer.y * follow, calm ? Infinity : seconds, 0.45)
  }

  const stateKey = () => [
    width,
    height,
    pixelRatio,
    ringRect ? Math.round(ringRect.left) + ',' + Math.round(ringRect.top) + ',' + Math.round(ringRect.width) : '',
    ringAlpha.toFixed(2),
    cloudAlpha.toFixed(2),
    tintAmount.toFixed(2),
    tint.map((value) => value.toFixed(2)).join(','),
    Boolean(groups.back.data),
    Boolean(groups.ring.data),
    Boolean(letters)
  ].join('|')

  const adaptQuality = (interval) => {
    if (interval > 120) {
      return
    }
    countedDraws++
    if (interval > (inRoom ? 48 : 24)) {
      slowDraws++
    }
    if (countedDraws < 90) {
      return
    }
    if (slowDraws > 45 && ratioLimit > 1) {
      ratioLimit = Math.max(1, ratioLimit - 0.5)
      resize()
    }
    countedDraws = 0
    slowDraws = 0
  }

  const frame = (now) => {
    frameId = 0
    if (stopped) {
      return
    }
    const calm = motion.matches
    const seconds = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0
    lastFrame = now
    updateState(now, seconds, calm)
    if (calm) {
      const key = stateKey()
      if (key !== lastKey) {
        lastKey = key
        draw(now)
      }
    } else if (now - lastDraw >= 1000 / (inRoom ? ROOM.fps : 60) - 2) {
      const interval = lastDraw ? now - lastDraw : 0
      clock += Math.min(interval / 1000, 0.1)
      if (interval) {
        adaptQuality(interval)
      }
      lastDraw = now
      draw(now)
    }
    schedule()
  }

  const schedule = () => {
    if (!frameId && !stopped && !document.hidden && !gl.isContextLost()) {
      frameId = requestAnimationFrame(frame)
    }
  }

  const pause = () => {
    cancelAnimationFrame(frameId)
    frameId = 0
    lastFrame = 0
    lastDraw = 0
  }

  const resize = () => {
    const cap = inRoom ? Math.min(ratioLimit, ROOM.pixelRatio) : ratioLimit
    pixelRatio = cap
    width = Math.max(1, root.clientWidth)
    height = Math.max(1, root.clientHeight)
    canvas.width = Math.round(width * pixelRatio)
    canvas.height = Math.round(height * pixelRatio)
    lastKey = ''
    if (!gl.isContextLost()) {
      draw(performance.now())
    }
  }

  const showLetters = () => {
    if (stopped) {
      return
    }
    const size = Math.min(window.innerWidth < 700 ? 4096 : 8192, gl.getParameter(gl.MAX_TEXTURE_SIZE))
    const painted = paintLetters(size)
    letters = { sheet: painted.sheet, startSpin: -painted.centre * Math.PI * 2, shownAt: performance.now() }
    shape.ring = measureRing(DISTANCE, RING_TILT, painted.half)
    publishRingShape(shape.ring)
    uploadLetters()
  }

  const handleMove = (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1
  }

  const handleLeave = () => {
    pointer.x = 0
    pointer.y = 0
  }

  const handleVisibility = () => {
    if (document.hidden) {
      pause()
    } else {
      schedule()
    }
  }

  const handleLost = (event) => {
    event.preventDefault()
    pause()
  }

  const handleRestored = () => {
    setupGraphics()
    resize()
    schedule()
  }

  const setRoom = (value) => {
    if (value !== inRoom) {
      inRoom = value
      resize()
    }
  }

  const setCover = (url) => {
    coverUrl = url
    if (!url) {
      tintTarget = null
      return
    }
    loadCoverColor(url).then((color) => {
      if (coverUrl === url) {
        tintTarget = color
      }
    })
  }

  setupGraphics()
  resize()
  const sizes = new ResizeObserver(resize)
  sizes.observe(root)
  window.addEventListener('pointermove', handleMove, { passive: true })
  document.addEventListener('pointerleave', handleLeave)
  document.addEventListener('visibilitychange', handleVisibility)
  canvas.addEventListener('webglcontextlost', handleLost)
  canvas.addEventListener('webglcontextrestored', handleRestored)
  const cancelFont = waitForDisplayFont(showLetters)

  buildCloud({
    total: particleTotal(),
    backTilt: CLOUD_TILT,
    ringTilt: RING_TILT,
    isStopped: () => stopped,
    onBack: (data) => {
      groups.back.data = data
      uploadGroup(groups.back)
      cloudShownAt = performance.now()
    },
    onRing: (data) => {
      groups.ring.data = data
      uploadGroup(groups.ring)
    }
  })
  schedule()

  return {
    setRoom,
    setCover,
    stop: () => {
      stopped = true
      pause()
      cancelFont()
      sizes.disconnect()
      window.removeEventListener('pointermove', handleMove)
      document.removeEventListener('pointerleave', handleLeave)
      document.removeEventListener('visibilitychange', handleVisibility)
      canvas.removeEventListener('webglcontextlost', handleLost)
      canvas.removeEventListener('webglcontextrestored', handleRestored)
      if (!gl.isContextLost()) {
        releaseGraphics()
      }
    }
  }
}
