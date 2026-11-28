import { HttpError } from './HttpError.js'

const linkPattern = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]{22})/
const uriPattern = /^spotify:track:([A-Za-z0-9]{22})$/

export const parseSpotifyTrackId = (link) => {
  if (typeof link !== 'string') {
    return null
  }
  const text = link.trim()
  const match = text.match(linkPattern) || text.match(uriPattern)
  return match ? match[1] : null
}

const readMeta = (html, name) => {
  const pattern = new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`)
  const match = html.match(pattern)
  return match ? match[1].replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"') : ''
}

const requestTrackPage = async (trackId) => {
  try {
    return await fetch(`https://open.spotify.com/track/${trackId}`, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  } catch (error) {
    throw new HttpError(502, 'Could not reach Spotify. Please try again.')
  }
}

export const fetchSpotifyTrack = async (trackId) => {
  const response = await requestTrackPage(trackId)
  if (!response.ok) {
    throw new HttpError(400, 'No Spotify song was found for that link')
  }
  const html = await response.text()
  const title = readMeta(html, 'og:title')
  if (!title) {
    throw new HttpError(400, 'No Spotify song was found for that link')
  }
  return { title, artist: readMeta(html, 'music:musician_description') }
}
