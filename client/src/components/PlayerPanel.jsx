import { useRef, useState } from 'react'
import Icon from './Icon.jsx'
import ProgressBar from './ProgressBar.jsx'
import YouTubePlayer from './YouTubePlayer.jsx'

const PlayerPanel = ({ song, skipping, onSkip, onEnded, onError, onProgress, skipNeeded }) => {
  const playerRef = useRef(null)
  const [playing, setPlaying] = useState(true)
  const [volume, setVolume] = useState(80)
  const [muted, setMuted] = useState(false)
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

  return (
    <div className="player-wrap">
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
            <p className="label">
              <span className="eq" aria-hidden="true"><i /><i /><i /></span>
              Now playing
            </p>
            <p className="now-title">{song.title}</p>
            <p className="song-meta">Added by {song.addedBy.name}</p>
          </div>
          {song.skipVotes.length > 0 && (
            <span className="skip-badge" role="status">
              {song.skipVotes.length} of {skipNeeded} want to skip
            </span>
          )}
        </div>
        {progress && progress.songId === song.id && progress.duration > 0 && <ProgressBar playback={progress} />}
        <div className="controls">
          <button className="control control-main" onClick={togglePlaying} aria-label={playing ? 'Pause' : 'Play'}>
            <Icon name={playing ? 'pause' : 'play'} size={24} />
          </button>
          <button className="control" onClick={onSkip} disabled={skipping} aria-label="Skip to the next song">
            <Icon name="next" size={22} />
          </button>
          <div className="volume">
            <button className="control control-small" onClick={toggleMuted} aria-label={muted ? 'Unmute' : 'Mute'}>
              <Icon name={muted || volume === 0 ? 'mute' : 'volume'} size={20} />
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={muted ? 0 : volume}
              onChange={changeVolume}
              aria-label="Volume"
              style={{ '--level': `${muted ? 0 : volume}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default PlayerPanel
