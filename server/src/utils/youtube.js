import { HttpError } from './HttpError.js'

const idPattern = /^[A-Za-z0-9_-]{11}$/
const pathTypes = ['shorts', 'embed', 'live']

const readIdFromUrl = (url) => {
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '')
  const parts = url.pathname.split('/')
  if (host === 'youtu.be') {
    return parts[1]
  }
  if (host !== 'youtube.com') {
    return null
  }
  if (url.pathname === '/watch') {
    return url.searchParams.get('v')
  }
  if (pathTypes.includes(parts[1])) {
    return parts[2]
  }
  return null
}

export const parseYoutubeId = (link) => {
  if (typeof link !== 'string') {
    return null
  }
  const text = link.trim()
  const fullLink = /^https?:\/\//i.test(text) ? text : `https://${text}`
  let url
  try {
    url = new URL(fullLink)
  } catch (error) {
    return null
  }
  const id = readIdFromUrl(url)
  return id && idPattern.test(id) ? id : null
}

const requestVideoInfo = async (youtubeId) => {
  const videoUrl = `https://www.youtube.com/watch?v=${youtubeId}`
  const oembedUrl = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(videoUrl)}`
  try {
    return await fetch(oembedUrl)
  } catch (error) {
    throw new HttpError(502, 'Could not reach YouTube. Please try again.')
  }
}

export const fetchVideoInfo = async (youtubeId) => {
  const response = await requestVideoInfo(youtubeId)
  if (response.status === 401 || response.status === 403) {
    throw new HttpError(400, 'This video does not allow embedding, so it cannot be played here')
  }
  if (response.status === 400 || response.status === 404) {
    throw new HttpError(400, 'No YouTube video was found for that link')
  }
  if (!response.ok) {
    throw new HttpError(502, 'Could not reach YouTube. Please try again.')
  }
  const data = await response.json()
  return { title: data.title, thumbnail: data.thumbnail_url }
}
