import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { request } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

const Dashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [roomName, setRoomName] = useState('')
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const [joining, setJoining] = useState(false)

  const loadRooms = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await request('/rooms')
      setRooms(data.rooms)
    } catch (err) {
      setLoadError(err.message)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadRooms()
  }, [])

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreateError('')
    setCreating(true)
    try {
      const data = await request('/rooms', 'POST', { name: roomName })
      navigate(`/room/${data.room.code}`)
    } catch (err) {
      setCreateError(err.message)
      setCreating(false)
    }
  }

  const handleJoin = async (event) => {
    event.preventDefault()
    setJoinError('')
    setJoining(true)
    try {
      const data = await request(`/rooms/${joinCode.trim()}`)
      navigate(`/room/${data.room.code}`)
    } catch (err) {
      setJoinError(err.message)
      setJoining(false)
    }
  }

  return (
    <section className="stack">
      <h2>Hi, {user.name}</h2>

      <form className="card form" onSubmit={handleJoin}>
        <h3>Join a room</h3>
        {joinError && <p className="error" role="alert">{joinError}</p>}
        <label>
          Room code
          <input
            className="code-input"
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
            maxLength={6}
            placeholder="ABC234"
            autoCapitalize="characters"
            autoComplete="off"
            required
          />
        </label>
        <button className="button button-primary" disabled={joining}>
          {joining ? 'Joining...' : 'Join room'}
        </button>
      </form>

      <form className="card form" onSubmit={handleCreate}>
        <h3>Create a room</h3>
        {createError && <p className="error" role="alert">{createError}</p>}
        <label>
          Room name
          <input
            value={roomName}
            onChange={(event) => setRoomName(event.target.value)}
            maxLength={40}
            placeholder="Friday night"
            required
          />
        </label>
        <button className="button" disabled={creating}>
          {creating ? 'Creating...' : 'Create room'}
        </button>
      </form>

      <div className="card">
        <h3>My rooms</h3>
        {loading && <p className="muted">Loading your rooms...</p>}
        {loadError && (
          <div className="stack">
            <p className="error" role="alert">{loadError}</p>
            <button className="button" onClick={loadRooms}>Try again</button>
          </div>
        )}
        {!loading && !loadError && rooms.length === 0 && (
          <p className="muted">You have not created any rooms yet.</p>
        )}
        <ul className="list">
          {rooms.map((room) => (
            <li key={room.code}>
              <Link to={`/room/${room.code}`} className="list-link">
                <span>{room.name}</span>
                <span className="code">{room.code}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default Dashboard
