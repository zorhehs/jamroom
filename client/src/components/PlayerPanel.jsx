import { useEffect, useRef, useState } from 'react'
import useCanSetVolume from '../hooks/useCanSetVolume.js'
import Icon from './Icon.jsx'
import ProgressBar from './ProgressBar.jsx'
import YouTubePlayer from './YouTubePlayer.jsx'

const ignoreKeysFrom = 'button, a, input, select, textarea, [contenteditable="true"], [role="slider"], [role="switch"], .people-pop'

const PlayerPanel = ({ song, nextSong, skipping, onSkip, onEnded, onError, onProgress, skipNeeded }) => {
  const playerRef = useRef(null)
  const [playing, setPlaying] = useState(true)
  const [volume, setVolume] = useState(80)
  const [muted, setMuted] = useState(false)
  const canSetVolume = useCanSetVolume()
  const [progress, setProgress] = useState(null)

  const handleReady = (player) => {
    playerRef.current = player
    player.setVolume(volume)
    if (muted) {
      player.mute()
    }
  }

  const handleProgress = (progress) => {
    setPlaying(progress.playing)
    setProgress({ ...progress, songId: song.id, receivedAt: Date.now() })
    onProgress(progress)
  }

  const togglePlaying = () => {
    const player = playerRef.current
    if (!player) {
      return
    }
    if (playing) {
      player.pauseVideo()
    } else {
      player.playVideo()
    }
    setPlaying(!playing)
  }

  const toggleMuted = () => {
    const player = playerRef.current
    if (player) {
      if (muted) {
        player.unMute()
      } else {
        player.mute()
      }
    }
    setMuted(!muted)
  }

  const changeVolume = (event) => {
    const value = Number(event.target.value)
    setVolume(value)
    const player = playerRef.current
    if (player) {
      player.setVolume(value)
      if (muted && value > 0) {
        player.unMute()
        setMuted(false)
      }
    }
  }

  const seekTo = (seconds) => {
    const player = playerRef.current
    if (!player || !progress) {
      return
    }
    player.seekTo(seconds, true)
    const update = { position: seconds, duration: progress.duration, playing }
    setProgress({ ...update, songId: song.id, receivedAt: Date.now() })
    onProgress({ ...update, seeked: true })
  }

  const actionsRef = useRef({})
  actionsRef.current = {
    togglePlaying,
    toggleMuted,
    onSkip,
    skipping,
    play: () => !playing && togglePlaying(),
    pause: () => playing && togglePlaying()
  }

  useEffect(() => {
    const handleKey = (event) => {
      const fromControl = event.target.closest && event.target.closest(ignoreKeysFrom)
      if (event.repeat || fromControl || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }
      const actions = actionsRef.current
      if (event.code === 'Space' || event.key === 'k') {
        event.preventDefault()
        actions.togglePlaying()
      } else if (event.shiftKey && (event.key === 'N' || event.key === 'ArrowRight')) {
        if (!actions.skipping) {
          actions.onSkip()
        }
      } else if (event.key === 'm') {
        actions.toggleMuted()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return
    }
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: song.title,
      artist: `Added by ${song.addedBy.name}`,
      album: 'JamRoom',
      artwork: [{ src: song.thumbnail, sizes: '480x360', type: 'image/jpeg' }]
    })
    navigator.mediaSession.setActionHandler('play', () => actionsRef.current.play())
    navigator.mediaSession.setActionHandler('pause', () => actionsRef.current.pause())
    navigator.mediaSession.setActionHandler('nexttrack', () => actionsRef.current.onSkip())
    return () => {
      navigator.mediaSession.setActionHandler('play', null)
      navigator.mediaSession.setActionHandler('pause', null)
      navigator.mediaSession.setActionHandler('nexttrack', null)
      navigator.mediaSession.metadata = null
    }
  }, [song.id])

  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'
    }
  }, [playing])

  return (
    <div className={playing ? 'player-wrap is-playing' : 'player-wrap'}>
      <YouTubePlayer
        videoId={song.youtubeId}
        onReady={handleReady}
        onEnded={onEnded}
        onError={onError}
        onProgress={handleProgress}
      />
      <div className="player-card">
        <div className="player-bar">
          <img className="player-art" src={song.thumbnail} alt="" />
          <div className="song-info">
            <p className="now-title">{song.title}</p>
            <p className="song-meta">Added by {song.addedBy.name}</p>
          </div>
          {song.skipVotes.length > 0 && (
            <span className="skip-badge" role="status">
              {song.skipVotes.length} of {skipNeeded} want to skip
            </span>
          )}
        </div>
        {progress && progress.songId === song.id && progress.duration > 0 && <ProgressBar playback={progress} onSeek={seekTo} />}
        <div className="controls">
          <button className="control control-main" onClick={togglePlaying} aria-label={playing ? 'Pause' : 'Play'} aria-keyshortcuts="Space" title={playing ? 'Pause (Space)' : 'Play (Space)'}>
            <Icon name={playing ? 'pause' : 'play'} size={24} />
          </button>
          <button className="control" onClick={onSkip} disabled={skipping} aria-label="Skip to the next song" aria-keyshortcuts="Shift+N" title="Next song (Shift + N)">
            <Icon name="next" size={22} />
          </button>
          <div className="volume">
            <button className="control control-small" onClick={toggleMuted} aria-label={muted ? 'Unmute' : 'Mute'} aria-keyshortcuts="M" title={muted ? 'Unmute (M)' : 'Mute (M)'}>
              <Icon name={muted || volume === 0 ? 'mute' : 'volume'} size={20} />
            </button>
            {canSetVolume ? (
              <input
                type="range"
                min="0"
                max="100"
                value={muted ? 0 : volume}
                onChange={changeVolume}
                aria-label="Volume"
                style={{ '--level': `${muted ? 0 : volume}%` }}
              />
            ) : (
              <span className="volume-hint">Use the volume buttons</span>
            )}
          </div>
        </div>
        <div className="player-foot">
          {nextSong ? (
            <p className="next-up">
              <span className="next-up-label">Next</span>
              <img src={nextSong.thumbnail} alt="" />
              <span className="next-up-title">{nextSong.title}</span>
            </p>
          ) : (
            <p className="next-up muted">Nothing queued next</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default PlayerPanel
