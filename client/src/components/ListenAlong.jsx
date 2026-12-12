import { useEffect, useRef, useState } from 'react'
import YouTubePlayer from './YouTubePlayer.jsx'

const allowedDrift = 1.5
const seekPause = 5000
const startGrace = 2500

const targetFor = (playback, songId) => {
  if (!playback || playback.songId !== songId) {
    return null
  }
  const passed = playback.playing ? (Date.now() - playback.receivedAt) / 1000 : 0
  const position = playback.position + passed
  return { position: playback.duration > 0 ? Math.min(position, playback.duration) : position, playing: playback.playing }
}

const ListenAlong = ({ song, playback }) => {
  const playerRef = useRef(null)
  const lastSeekRef = useRef(0)
  const playbackRef = useRef(playback)
  const startedRef = useRef(Date.now())
  const [needsTap, setNeedsTap] = useState(false)
  const [failed, setFailed] = useState(false)
  playbackRef.current = playback

  const sync = () => {
    const player = playerRef.current
    const target = targetFor(playbackRef.current, song.id)
    if (!player || !player.getCurrentTime || !target) {
      return
    }
    const states = window.YT.PlayerState
    const state = player.getPlayerState()
    if (state === states.BUFFERING) {
      return
    }
    const settled = state === states.PLAYING || state === states.PAUSED
    const drifted = Math.abs(player.getCurrentTime() - target.position) > allowedDrift
    if (settled && drifted && Date.now() - lastSeekRef.current > seekPause) {
      player.seekTo(target.position, true)
      lastSeekRef.current = Date.now()
    }
    const running = state === states.PLAYING
    if (target.playing && !running) {
      player.playVideo()
    }
    if (!target.playing && running) {
      player.pauseVideo()
    }
    const stuck = target.playing && !running && Date.now() - startedRef.current > startGrace
    const silent = running && (player.isMuted() || player.getVolume() === 0)
    setNeedsTap(stuck || silent)
  }

  const handleTap = () => {
    const player = playerRef.current
    const target = targetFor(playbackRef.current, song.id)
    if (!player) {
      return
    }
    player.unMute()
    player.setVolume(100)
    if (target) {
      player.seekTo(target.position, true)
    }
    player.playVideo()
    startedRef.current = Date.now()
    setNeedsTap(false)
  }

  useEffect(sync, [playback])

  const handleReady = (player) => {
    playerRef.current = player
    player.unMute()
    player.setVolume(100)
    sync()
  }

  return (
    <div className="listen-player">
      <YouTubePlayer videoId={song.youtubeId} onReady={handleReady} onEnded={() => {}} onError={() => setFailed(true)} onProgress={sync} />
      {failed && (
        <div className="listen-failed">
          <p>YouTube would not play this song inside the page here.</p>
          <a className="button button-small" href={`https://www.youtube.com/watch?v=${song.youtubeId}`} target="_blank" rel="noreferrer">
            Open it on YouTube
          </a>
        </div>
      )}
      {needsTap && !failed && (
        <button type="button" className="listen-tap" onClick={handleTap}>
          Tap to hear the music
        </button>
      )}
    </div>
  )
}

export default ListenAlong
