const WORD = 'JAMROOM'
const WORDS_ON_RING = 3
const DISPLAY_FONT = '"Space Grotesk", "Helvetica Neue", Arial, sans-serif'

export const waitForDisplayFont = (onReady) => {
  let done = false
  let attempts = 0
  const finish = () => {
    if (!done) {
      done = true
      onReady()
    }
  }
  const fallback = setTimeout(finish, 2500)
  const check = () => {
    document.fonts.load(`700 100px "Space Grotesk"`, WORD).then((faces) => {
      if (faces.length) {
        clearTimeout(fallback)
        finish()
      } else if (++attempts < 12) {
        setTimeout(check, 200)
      }
    }, () => {})
  }
  if (document.fonts) {
    check()
  }
  return () => {
    done = true
    clearTimeout(fallback)
  }
}

export const paintLetters = (width) => {
  const height = width / 16
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height
  const ctx = sheet.getContext('2d')
  ctx.font = `700 100px ${DISPLAY_FONT}`
  const probe = ctx.measureText(WORD)
  const slot = width / WORDS_ON_RING
  const fontSize = (slot / (probe.actualBoundingBoxLeft + probe.actualBoundingBoxRight + 78)) * 100
  ctx.font = `700 ${fontSize}px ${DISPLAY_FONT}`
  const box = ctx.measureText(WORD)
  const ink = box.actualBoundingBoxLeft + box.actualBoundingBoxRight
  const gap = slot - ink
  const baseline = height / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2
  const middle = baseline - box.actualBoundingBoxAscent / 2
  ctx.fillStyle = '#fff'
  for (let i = 0; i < WORDS_ON_RING; i++) {
    const start = i * slot + gap / 4
    ctx.fillText(WORD, start + box.actualBoundingBoxLeft, baseline)
    ctx.beginPath()
    ctx.arc(start + ink + gap / 2, middle, fontSize * 0.075, 0, Math.PI * 2)
    ctx.fill()
  }
  const inkHeight = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent
  return {
    sheet,
    centre: (gap / 4 + ink / 2) / width,
    half: ((inkHeight / 2) / width) * Math.PI * 2
  }
}
