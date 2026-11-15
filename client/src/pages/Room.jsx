import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useRoom } from '../hooks/useRoom.js'
import AddSongForm from '../components/AddSongForm.jsx'
import NowPlaying from '../components/NowPlaying.jsx'
import SongList from '../components/SongList.jsx'
import LiveBadge from '../components/LiveBadge.jsx'
import RoomClosed from '../components/RoomClosed.jsx'

const Room = () => {
  const { code } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { room, queue, currentSong, loading, error, live, closed, addSong, vote, removeSong, closeRoom } = useRoom(code)
  const [notice, setNotice] = useState('')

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
    return <p className="muted center">Loading room...</p>
  }

  if (error) {
    return (
      <section className="stack center">
        <p className="error" role="alert">{error}</p>
        <Link to="/dashboard" className="button">Back to dashboard</Link>
      </section>
    )
  }

  return (
    <section className="stack">
      <div className="room-head">
        <div>
          <h2>{room.name}</h2>
          <p className="muted">Hosted by {room.isHost ? 'you' : room.host.name} <LiveBadge live={live} /></p>
        </div>
        <div className="code code-large" aria-label="Room code">{room.code}</div>
      </div>

      <NowPlaying song={currentSong} />
      <AddSongForm onAdd={addSong} />

      <h3>Up next {queue.length > 0 && <span className="muted">({queue.length})</span>}</h3>
      {notice && <p className="error" role="alert">{notice}</p>}
      <SongList
        queue={queue}
        userId={user.id}
        isHost={room.isHost}
        onVote={(songId, value) => runAction(() => vote(songId, value))}
        onRemove={(songId) => runAction(() => removeSong(songId))}
      />

      {room.isHost && (
        <div className="row">
          <Link to={`/room/${room.code}/host`} className="button button-primary">Open host player</Link>
          <button className="button button-danger" onClick={handleClose}>Close room</button>
        </div>
      )}
    </section>
  )
}

export default Room
