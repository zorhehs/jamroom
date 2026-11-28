import { HttpError } from '../utils/HttpError.js'
import { parseYoutubeId } from '../utils/youtube.js'
import { parseSpotifyTrackId, fetchSpotifyTrack } from '../utils/spotify.js'
import { searchYoutube, isSearchReady } from '../utils/youtubeSearch.js'

const findSpotifySongOnYoutube = async (trackId) => {
  if (!isSearchReady()) {
    throw new HttpError(503, 'Spotify links need song search, which is not set up yet. Paste a YouTube link instead.')
  }
  const track = await fetchSpotifyTrack(trackId)
  const results = await searchYoutube(`${track.artist} ${track.title}`.trim())
  if (results.length === 0) {
    throw new HttpError(404, `Could not find "${track.title}" on YouTube`)
  }
  return results[0].youtubeId
}

export const findYoutubeId = async (link) => {
  const youtubeId = parseYoutubeId(link)
  if (youtubeId) {
    return youtubeId
  }
  const spotifyId = parseSpotifyTrackId(link)
  if (spotifyId) {
    return findSpotifySongOnYoutube(spotifyId)
  }
  throw new HttpError(400, 'Please paste a YouTube or Spotify song link')
}
