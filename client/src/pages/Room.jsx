import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useRoom } from '../hooks/useRoom.js'
import { songLimitHint } from '../utils/songLimit.js'
import { skipVotesNeeded } from '../utils/skip.js'
import Ambient from '../components/Ambient.jsx'
import AddSongForm from '../components/AddSongForm.jsx'
import History from '../components/History.jsx'
import Icon from '../components/Icon.jsx'
import InviteCard from '../components/InviteCard.jsx'
import Loading from '../components/Loading.jsx'
import NowPlaying from '../components/NowPlaying.jsx'
import QueueSection from '../components/QueueSection.jsx'
import RoomClosed from '../components/RoomClosed.jsx'
import RoomControls from '../components/RoomControls.jsx'
import RoomError from '../components/RoomError.jsx'
import RoomHead from '../components/RoomHead.jsx'
import RoomRemoved from '../components/RoomRemoved.jsx'
import Toasts from '../components/Toasts.jsx'

const Room = () => {
  const { code } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const roomState = useRoom(code, user.id)
  const { room, queue, currentSong, history, people, playback, playerLive, toasts, removeToast } = roomState
  const { loading, error, live, closed, removed, addSong, vote, clearVote, voteToSkip, removeSong, closeRoom } = roomState
  const { updateSettings, removePerson } = roomState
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
  if (removed) {
    return <RoomRemoved />
  }
  if (loading) {
    return <Loading text="Opening room..." />
  }
  if (error) {
    return <RoomError message={error} />
  }

  const lockedForMe = room.locked && !room.isHost
  const skip = room.isHost ? null : { needed: skipVotesNeeded(currentSong, people), userId: user.id, onVoteSkip: voteToSkip }

  return (
    <section className="room-layout">
      <Ambient image={currentSong ? currentSong.thumbnail : null} />
      <Toasts toasts={toasts} onClose={removeToast} />

      <div className="area-head">
        <RoomHead room={room} live={live} people={people} subtitle="Room" />
      </div>

      <div className="area-now">
        <NowPlaying
          song={currentSong}
          playback={playback}
          skip={skip}
          waiting={playerLive === false}
          action={
            room.isHost && (
              <Link to={`/room/${room.code}/host`} className="button button-primary button-small now-action">
                <Icon name="tv" size={16} />
                Open host player
              </Link>
            )
          }
        />
      </div>

      <div className="area-add">
        <AddSongForm onAdd={addSong} sticky locked={lockedForMe} hint={songLimitHint(room, queue, user.id)} />
      </div>

      <div className="area-queue">
        <QueueSection
          queue={queue}
          notice={notice}
          userId={user.id}
          isHost={room.isHost}
          onVote={(songId, value) => runAction(() => vote(songId, value))}
          onClearVote={(songId) => runAction(() => clearVote(songId))}
          onRemove={(songId) => runAction(() => removeSong(songId))}
        />
      </div>

      <div className="area-invite">
        <InviteCard room={room} showQr={false} />
      </div>

      {room.isHost && (
        <div className="area-settings">
          <RoomControls room={room} people={people} onUpdate={updateSettings} onRemovePerson={removePerson} />
        </div>
      )}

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
