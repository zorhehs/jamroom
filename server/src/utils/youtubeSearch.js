import { HttpError } from './HttpError.js'

const cache = new Map()
const cacheMinutes = 10

const entities = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>' }

const decodeText = (text) => {
  return text.replace(/&amp;|&quot;|&#39;|&lt;|&gt;/g, (entity) => entities[entity])
}

const toResult = (item) => {
  const thumbnails = item.snippet.thumbnails
  return {
    youtubeId: item.id.videoId,
    title: decodeText(item.snippet.title),
    channel: decodeText(item.snippet.channelTitle),
    thumbnail: (thumbnails.medium || thumbnails.default).url
  }
}

export const isSearchReady = () => Boolean(process.env.YOUTUBE_API_KEY)

const readCache = (key) => {
  const saved = cache.get(key)
  if (saved && Date.now() - saved.savedAt < cacheMinutes * 60 * 1000) {
    return saved.results
  }
  return null
}

const callYoutube = async (query) => {
  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    videoEmbeddable: 'true',
    maxResults: '8',
    q: query,
    key: process.env.YOUTUBE_API_KEY
  })
  try {
    return await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`)
  } catch (error) {
    throw new HttpError(502, 'Could not reach YouTube. Please try again.')
  }
}

export const searchYoutube = async (query) => {
  if (!isSearchReady()) {
    throw new HttpError(503, 'Song search is not set up yet. Paste a YouTube link instead.')
  }
  const key = query.trim().toLowerCase()
  const cached = readCache(key)
  if (cached) {
    return cached
  }

  const response = await callYoutube(query)
  if (response.status === 403 || response.status === 400) {
    console.error('YouTube search refused:', response.status, await response.text())
    throw new HttpError(503, 'Song search is unavailable right now. Paste a YouTube link instead.')
  }
  if (!response.ok) {
    throw new HttpError(502, 'Could not search YouTube right now')
  }
  const data = await response.json()
  const results = data.items.filter((item) => item.id && item.id.videoId).map(toResult)
  cache.set(key, { results, savedAt: Date.now() })
  return results
}
