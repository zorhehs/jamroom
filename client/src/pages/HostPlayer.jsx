import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useTintScene } from '../context/SceneContext.jsx'
import { useRoom } from '../hooks/useRoom.js'
import Ambient from '../components/Ambient.jsx'
import AddSongForm from '../components/AddSongForm.jsx'
import History from '../components/History.jsx'
import Icon from '../components/Icon.jsx'
import InviteCard from '../components/InviteCard.jsx'
import Loading from '../components/Loading.jsx'
import PlayerPanel from '../components/PlayerPanel.jsx'
import QueueSection from '../components/QueueSection.jsx'
import RoomClosed from '../components/RoomClosed.jsx'
import RoomControls from '../components/RoomControls.jsx'
import RoomError from '../components/RoomError.jsx'
import RoomHead from '../components/RoomHead.jsx'
import Toasts from '../components/Toasts.jsx'
import { skipVotesNeeded } from '../utils/skip.js'
import { useTabTitle } from '../hooks/useTabTitle.js'

const StartPanel = ({ nextSong, onStart }) => {
  return (
    <div className="start">
      {nextSong && <div className="now-backdrop" style={{ backgroundImage: `url(${nextSong.thumbnail})` }} />}
      <button className="start-button" onClick={onStart} aria-label="Start the music">
        <Icon name="play" size={40} />
      </button>
      <p className="start-title">Start the music</p>
      {nextSong && (
        <p className="start-song">
          <img src={nextSong.thumbnail} alt="" />
          <span>{nextSong.title}</span>
        </p>
      )}
    </div>
  )
}

const NothingPlaying = () => {
  return (
    <div className="start">
      <Icon name="music" size={36} />
      <p className="start-title">Nothing to play</p>
    </div>
  )
}

const HostPlayer = () => {
  const { code } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const roomState = useRoom(code, user.id)
  const { room, queue, currentSong, history, people, toasts, removeToast } = roomState
  const { loading, error, live, closed, addSong, vote, clearVote, removeSong, playNext, closeRoom } = roomState
  const { updateSettings, removePerson, sendPlayback } = roomState
  const [started, setStarted] = useState(false)
  const [notice, setNotice] = useState('')
  const [skipping, setSkipping] = useState(false)
  const busyRef = useRef(false)
  const lastSentRef = useRef({ time: 0, playing: null })
  useTabTitle(currentSong, room ? room.name : null)
  useTintScene((currentSong || queue[0] || {}).thumbnail)

  const handleProgress = (progress) => {
    const now = Date.now()
    const playingChanged = progress.playing !== lastSentRef.current.playing
    if (progress.seeked || playingChanged || now - lastSentRef.current.time > 3000) {
      sendPlayback({ songId: currentSong.id, position: progress.position, duration: progress.duration, playing: progress.playing })
      lastSentRef.current = { time: now, playing: progress.playing }
    }
  }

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

  const handleRemovePerson = (person) => {
    const question = `Remove ${person.name} from the room? Their queued songs will be removed and they cannot come back in.`
    if (window.confirm(question)) {
      runAction(() => removePerson(person.id))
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
    return <Loading text="Loading" />
  }
  if (error) {
    return <RoomError message={error} />
  }
  if (!room.isHost) {
    return <Navigate to={`/room/${room.code}`} replace />
  }

  return (
    <section className="host-layout">
      <Ambient image={(currentSong || queue[0] || {}).thumbnail} />
      <Toasts toasts={toasts} onClose={removeToast} />

      <div className="host-main">
        <div className="host-col host-col-left">
          <div className="area-head">
            <RoomHead room={room} live={live} people={people} subtitle="Host player" onRemovePerson={handleRemovePerson} />
          </div>

          <div className="area-invite">
            <InviteCard room={room} showQr />
          </div>

          <div className="area-settings">
            <RoomControls room={room} people={people} onUpdate={updateSettings} onRemovePerson={removePerson} />
          </div>

          <div className="area-actions host-actions">
            <Link to={`/room/${room.code}`} className="button phone-view-link">
              <Icon name="users" size={18} />
              Phone view
            </Link>
            <button className="button button-danger" onClick={handleClose}>
              <Icon name="door" size={18} />
              Close room
            </button>
          </div>
        </div>

        <div className="host-col host-col-mid">
          <div className="area-player">
            {!started && <StartPanel nextSong={currentSong || queue[0]} onStart={() => setStarted(true)} />}
            {started && currentSong && (
              <PlayerPanel
                song={currentSong}
                nextSong={queue[0]}
                skipping={skipping}
                onSkip={() => advance('')}
                onEnded={() => advance('')}
                onError={() => advance(`Skipped "${currentSong.title}" because it cannot be played here.`)}
                onProgress={handleProgress}
                skipNeeded={skipVotesNeeded(currentSong, people)}
              />
            )}
            {started && !currentSong && <NothingPlaying />}
            {notice && <p className="notice" role="status">{notice}</p>}
          </div>

          <div className="area-history">
            <History history={history} onAddAgain={addSong} />
          </div>
        </div>
      </div>

      <div className="host-col area-side">
        <AddSongForm onAdd={addSong} />
        <QueueSection
          queue={queue}
          userId={user.id}
          isHost={true}
          onVote={(songId, value) => runAction(() => vote(songId, value))}
          onClearVote={(songId) => runAction(() => clearVote(songId))}
          onRemove={(songId) => runAction(() => removeSong(songId))}
        />
      </div>
    </section>
  )
}

export default HostPlayer
