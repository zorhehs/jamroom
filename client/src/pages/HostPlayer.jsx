import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useRoom } from '../hooks/useRoom.js'
import AddSongForm from '../components/AddSongForm.jsx'
import SongList from '../components/SongList.jsx'
import LiveBadge from '../components/LiveBadge.jsx'
import RoomClosed from '../components/RoomClosed.jsx'
import YouTubePlayer from '../components/YouTubePlayer.jsx'

const HostPlayer = () => {
  const { code } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { room, queue, currentSong, loading, error, live, closed, addSong, vote, removeSong, playNext, closeRoom } = useRoom(code)
  const [started, setStarted] = useState(false)
  const [notice, setNotice] = useState('')
  const [skipping, setSkipping] = useState(false)
  const busyRef = useRef(false)

  const advance = async (message) => {
    if (busyRef.current) {
      return
    }
    busyRef.current = true
    setSkipping(true)
    setNotice(message)
    try {
      await playNext()
    } catch (err) {
      setNotice(err.message)
    }
    busyRef.current = false
    setSkipping(false)
  }

  useEffect(() => {
    if (started && !currentSong && queue.length > 0) {
      advance('')
    }
  }, [started, currentSong, queue.length])

  const runAction = async (action) => {
    setNotice('')
    try {
      await action()
    } catch (err) {
      setNotice(err.message)
    }
  }

  const handleClose = async () => {
    if (!window.confirm('Close this room for everyone?')) {
      return
    }
    await runAction(async () => {
      await closeRoom()
      navigate('/dashboard')
    })
  }

  if (closed) {
    return <RoomClosed />
  }

  if (loading) {
    return <p className="muted center">Loading player...</p>
  }

  if (error) {
    return (
      <section className="stack center">
        <p className="error" role="alert">{error}</p>
        <Link to="/dashboard" className="button">Back to dashboard</Link>
      </section>
    )
  }

  if (!room.isHost) {
    return <Navigate to={`/room/${room.code}`} replace />
  }

  return (
    <section className="host-layout">
      <div className="stack">
        <div className="room-head">
          <div>
            <h2>{room.name}</h2>
            <p className="muted">Host player <LiveBadge live={live} /></p>
          </div>
          <div className="code code-large" aria-label="Room code">{room.code}</div>
        </div>

        {!started && (
          <div className="card empty stack">
            <p>Browsers block sound until you click, so start the music here.</p>
            <button className="button button-primary" onClick={() => setStarted(true)}>
              Start the music
            </button>
          </div>
        )}

        {started && currentSong && (
          <div className="stack">
            <YouTubePlayer
              videoId={currentSong.youtubeId}
              onEnded={() => advance('')}
              onError={() => advance(`Skipped "${currentSong.title}" because it cannot be played here.`)}
            />
            <div className="player-bar">
              <div className="song-info">
                <p className="label">Now playing</p>
                <p className="song-title">{currentSong.title}</p>
                <p className="song-meta">Added by {currentSong.addedBy.name}</p>
              </div>
              <button className="button" onClick={() => advance('')} disabled={skipping}>
                {skipping ? 'Skipping...' : 'Skip'}
              </button>
            </div>
          </div>
        )}

        {started && !currentSong && (
          <div className="card empty">
            <p>Nothing to play.</p>
            <p className="muted">The music starts as soon as someone adds a song.</p>
          </div>
        )}

        {notice && <p className="notice" role="status">{notice}</p>}
      </div>

      <div className="stack">
        <AddSongForm onAdd={addSong} />

        <h3>Up next {queue.length > 0 && <span className="muted">({queue.length})</span>}</h3>
        <SongList
          queue={queue}
          userId={user.id}
          isHost={true}
          onVote={(songId, value) => runAction(() => vote(songId, value))}
          onRemove={(songId) => runAction(() => removeSong(songId))}
        />

        <div className="row">
          <Link to={`/room/${room.code}`} className="button">Phone view</Link>
          <button className="button button-danger" onClick={handleClose}>Close room</button>
        </div>
      </div>
    </section>
  )
}

export default HostPlayer
