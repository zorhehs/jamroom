import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import ProgressBar from './ProgressBar.jsx'
import SkipVote from './SkipVote.jsx'
import StatusBadge from './StatusBadge.jsx'

const useFraction = (playback, songId) => {
  const [now, setNow] = useState(Date.now())
  const active = playback && playback.songId === songId && playback.duration > 0

  useEffect(() => {
    setNow(Date.now())
    if (!active || !playback.playing) {
      return undefined
    }
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [playback, active])

  if (!active) {
    return 0
  }
  const passed = playback.playing ? (now - playback.receivedAt) / 1000 : 0
  return Math.min(playback.position + passed, playback.duration) / playback.duration
}

const NowPlaying = ({ song, playback, skip, waiting, action, listen }) => {
  const fraction = useFraction(playback, song ? song.id : null)

  if (!song) {
    return (
      <div className="now now-empty">
        <div className="now-text">
          <p className="label">Now playing</p>
          <p className="now-title">Nothing yet</p>
          <p className="now-meta">Add a song and it starts here.</p>
        </div>
      </div>
    )
  }

  const showProgress = !waiting && playback && playback.songId === song.id && playback.duration > 0
  const paused = showProgress && !playback.playing
  const badgeState = waiting ? 'waiting' : paused ? 'paused' : 'playing'

  return (
    <div className={waiting ? 'now now-waiting' : 'now'}>
      <div className="now-backdrop" style={{ backgroundImage: `url(${song.thumbnail})` }} />
      <img className="now-art" src={song.thumbnail} alt="" />
      <div className="now-text">
        <StatusBadge state={badgeState} progress={fraction} size="sm" />
        <p className="now-title">{song.title}</p>
        {!waiting && <p className="now-meta">Added by {song.addedBy.name}</p>}
        {showProgress && <ProgressBar playback={playback} />}
        {!waiting && skip && <SkipVote song={song} needed={skip.needed} userId={skip.userId} onVoteSkip={skip.onVoteSkip} />}
        {!waiting && listen && (
          <button
            type="button"
            className={listen.on ? 'button button-small listen-button listen-on' : 'button button-small listen-button'}
            onClick={listen.onToggle}
            aria-pressed={listen.on}
          >
            <Icon name="headphones" size={16} />
            {listen.on ? 'Listening on this phone' : 'Listen on this phone'}
          </button>
        )}
        {!waiting && listen && !listen.on && <p className="listen-hint">The music plays on the host's device. Tap to hear it on yours too.</p>}
        {waiting && action}
      </div>
    </div>
  )
}

export default NowPlaying
