import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { request } from '../api.js'

const Room = () => {
  const { code } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [closeError, setCloseError] = useState('')
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const loadRoom = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await request(`/rooms/${code}`)
        setRoom(data.room)
      } catch (err) {
        setError(err.message)
      }
      setLoading(false)
    }
    loadRoom()
  }, [code])

  const handleClose = async () => {
    if (!window.confirm('Close this room for everyone?')) {
      return
    }
    setCloseError('')
    setClosing(true)
    try {
      await request(`/rooms/${room.code}`, 'DELETE')
      navigate('/dashboard')
    } catch (err) {
      setCloseError(err.message)
      setClosing(false)
    }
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
          <p className="muted">Hosted by {room.isHost ? 'you' : room.host.name}</p>
        </div>
        <div className="code code-large" aria-label="Room code">{room.code}</div>
      </div>

      <div className="card">
        <p className="muted">The queue is empty. Adding songs arrives in the next phase.</p>
      </div>

      {room.isHost && (
        <div className="stack">
          {closeError && <p className="error" role="alert">{closeError}</p>}
          <button className="button button-danger" onClick={handleClose} disabled={closing}>
            {closing ? 'Closing...' : 'Close room'}
          </button>
        </div>
      )}
    </section>
  )
}

export default Room
