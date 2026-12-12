const colors = new Map()

const averageColor = (image) => {
  const size = 24
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0, size, size)
  const pixels = ctx.getImageData(0, 0, size, size).data
  let red = 0
  let green = 0
  let blue = 0
  let total = 0
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i]
    const g = pixels[i + 1]
    const b = pixels[i + 2]
    const high = Math.max(r, g, b)
    const spread = high - Math.min(r, g, b)
    if (high > 40) {
      const weight = 0.05 + (spread / 255) * (spread / 255)
      red += r * weight
      green += g * weight
      blue += b * weight
      total += weight
    }
  }
  if (total === 0) {
    return null
  }
  const brightest = Math.max(red, green, blue) / total
  return [red / total / brightest, green / total / brightest, blue / total / brightest]
}

const readColor = (url) => new Promise((resolve) => {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.onload = () => {
    try {
      resolve(averageColor(image))
    } catch (error) {
      resolve(null)
    }
  }
  image.onerror = () => resolve(null)
  image.src = url
})

export const loadCoverColor = (url) => {
  if (!colors.has(url)) {
    colors.set(url, readColor(url))
  }
  return colors.get(url)
}
