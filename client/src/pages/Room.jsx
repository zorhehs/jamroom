import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useRoom } from '../hooks/useRoom.js'
import AddSongForm from '../components/AddSongForm.jsx'
import History from '../components/History.jsx'
import Icon from '../components/Icon.jsx'
import InviteCard from '../components/InviteCard.jsx'
import Loading from '../components/Loading.jsx'
import NowPlaying from '../components/NowPlaying.jsx'
import QueueSection from '../components/QueueSection.jsx'
import RoomClosed from '../components/RoomClosed.jsx'
import RoomError from '../components/RoomError.jsx'
import RoomHead from '../components/RoomHead.jsx'
import Toasts from '../components/Toasts.jsx'

const Room = () => {
  const { code } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const {
    room,
    queue,
    currentSong,
    history,
    people,
    playback,
    toasts,
    removeToast,
    loading,
    error,
    live,
    closed,
    addSong,
    vote,
    removeSong,
    closeRoom
  } = useRoom(code, user.id)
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
    return <Loading text="Opening room..." />
  }
  if (error) {
    return <RoomError message={error} />
  }

  return (
    <section className="room-layout">
      <Toasts toasts={toasts} onClose={removeToast} />
      <div className="area-head">
        <RoomHead room={room} live={live} people={people} subtitle="Room" />
      </div>

      <div className="area-now">
        <NowPlaying song={currentSong} playback={playback} />
      </div>

      <div className="area-add">
        <AddSongForm onAdd={addSong} sticky />
      </div>

      <div className="area-queue">
        <QueueSection
          queue={queue}
          notice={notice}
          userId={user.id}
          isHost={room.isHost}
          onVote={(songId, value) => runAction(() => vote(songId, value))}
          onRemove={(songId) => runAction(() => removeSong(songId))}
        />
      </div>

      <div className="area-invite">
        <InviteCard room={room} showQr={false} />
      </div>

      <div className="area-history">
        <History history={history} onAddAgain={addSong} />
      </div>

      {room.isHost && (
        <div className="area-actions host-actions">
          <Link to={`/room/${room.code}/host`} className="button button-primary">
            <Icon name="tv" size={18} />
            Open host player
          </Link>
          <button className="button button-danger" onClick={handleClose}>
            <Icon name="door" size={18} />
            Close room
          </button>
        </div>
      )}
    </section>
  )
}

export default Room
