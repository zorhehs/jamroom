import { request } from '../api.js'

const isOnThisComputer = () => {
  const host = window.location.hostname
  return host === 'localhost' || host === '127.0.0.1'
}

export const getInviteUrl = async (code) => {
  const { protocol, port, origin } = window.location
  if (isOnThisComputer()) {
    try {
      const data = await request('/network')
      if (data.address) {
        const host = `${data.address.replaceAll('.', '-')}.sslip.io`
        return `${protocol}//${host}:${port}/room/${code}`
      }
    } catch (error) {
      return `${origin}/room/${code}`
    }
  }
  return `${origin}/room/${code}`
}

const copyWithTextBox = (text) => {
  const box = document.createElement('textarea')
  box.value = text
  box.setAttribute('readonly', '')
  box.style.position = 'fixed'
  box.style.opacity = '0'
  document.body.appendChild(box)
  box.select()
  document.execCommand('copy')
  box.remove()
}

export const copyText = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text)
    return
  }
  copyWithTextBox(text)
}

export const canShare = () => Boolean(navigator.share)

export const shareInvite = async (room, url) => {
  try {
    await navigator.share({ title: `Join ${room.name} on JamRoom`, text: `Room code ${room.code}`, url })
  } catch (error) {
    if (error.name !== 'AbortError') {
      await copyText(url)
    }
  }
}
