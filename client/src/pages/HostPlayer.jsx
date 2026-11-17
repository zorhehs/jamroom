import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useRoom } from '../hooks/useRoom.js'
import AddSongForm from '../components/AddSongForm.jsx'
import History from '../components/History.jsx'
import Icon from '../components/Icon.jsx'
import InviteCard from '../components/InviteCard.jsx'
import Loading from '../components/Loading.jsx'
import QueueSection from '../components/QueueSection.jsx'
import RoomClosed from '../components/RoomClosed.jsx'
import RoomError from '../components/RoomError.jsx'
import RoomHead from '../components/RoomHead.jsx'
import Toasts from '../components/Toasts.jsx'
import YouTubePlayer from '../components/YouTubePlayer.jsx'

const StartPanel = ({ nextSong, onStart }) => {
  return (
    <div className="start">
      {nextSong && <div className="now-backdrop" style={{ backgroundImage: `url(${nextSong.thumbnail})` }} />}
      <button className="start-button" onClick={onStart} aria-label="Start the music">
        <Icon name="play" size={40} />
      </button>
      <p className="start-title">Start the music</p>
      <p className="muted">Browsers block sound until you click, so the party starts here.</p>
    </div>
  )
}

const NothingPlaying = () => {
  return (
    <div className="start">
      <Icon name="music" size={36} />
      <p className="start-title">Nothing to play</p>
      <p className="muted">The music starts by itself as soon as someone adds a song.</p>
    </div>
  )
}

const HostPlayer = () => {
  const { code } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const {
    room,
    queue,
    currentSong,
    history,
    people,
    toasts,
    removeToast,
    loading,
    error,
    live,
    closed,
    addSong,
    vote,
    removeSong,
    playNext,
    closeRoom,
    sendPlayback
  } = useRoom(code, user.id)
  const [started, setStarted] = useState(false)
  const [notice, setNotice] = useState('')
  const [skipping, setSkipping] = useState(false)
  const busyRef = useRef(false)
  const lastSentRef = useRef({ time: 0, playing: null })

  const handleProgress = (progress) => {
    const now = Date.now()
    const playingChanged = progress.playing !== lastSentRef.current.playing
    if (playingChanged || now - lastSentRef.current.time > 3000) {
      sendPlayback({ songId: currentSong.id, ...progress })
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
    return <Loading text="Loading player..." />
  }
  if (error) {
    return <RoomError message={error} />
  }
  if (!room.isHost) {
    return <Navigate to={`/room/${room.code}`} replace />
  }

  return (
    <section className="host-layout">
      <Toasts toasts={toasts} onClose={removeToast} />
      <div className="area-head">
        <RoomHead room={room} live={live} people={people} subtitle="Host player" />
      </div>

      <div className="area-player">
        {!started && <StartPanel nextSong={currentSong || queue[0]} onStart={() => setStarted(true)} />}

        {started && currentSong && (
          <div className="player-wrap">
            <YouTubePlayer
              videoId={currentSong.youtubeId}
              onEnded={() => advance('')}
              onProgress={handleProgress}
              onError={() => advance(`Skipped "${currentSong.title}" because it cannot be played here.`)}
            />
            <div className="player-bar">
              <img className="player-art" src={currentSong.thumbnail} alt="" />
              <div className="song-info">
                <p className="label">
                  <span className="eq" aria-hidden="true"><i /><i /><i /></span>
                  Now playing
                </p>
                <p className="now-title">{currentSong.title}</p>
                <p className="song-meta">Added by {currentSong.addedBy.name}</p>
              </div>
              <button className="button" onClick={() => advance('')} disabled={skipping}>
                <Icon name="next" size={18} />
                {skipping ? 'Skipping' : 'Skip'}
              </button>
            </div>
          </div>
        )}

        {started && !currentSong && <NothingPlaying />}

        {notice && <p className="notice" role="status">{notice}</p>}
      </div>

      <div className="area-invite">
        <InviteCard room={room} showQr />
      </div>

      <div className="area-actions host-actions">
        <Link to={`/room/${room.code}`} className="button">
          <Icon name="users" size={18} />
          Phone view
        </Link>
        <button className="button button-danger" onClick={handleClose}>
          <Icon name="door" size={18} />
          Close room
        </button>
      </div>

      <div className="area-history">
        <History history={history} onAddAgain={addSong} />
      </div>

      <div className="area-add">
        <AddSongForm onAdd={addSong} />
      </div>

      <div className="area-queue">
        <QueueSection
          queue={queue}
          userId={user.id}
          isHost={true}
          onVote={(songId, value) => runAction(() => vote(songId, value))}
          onRemove={(songId) => runAction(() => removeSong(songId))}
        />
      </div>
    </section>
  )
}

export default HostPlayer
