import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { request } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from '../components/Icon.jsx'
import Loading from '../components/Loading.jsx'
import RoomList from '../components/RoomList.jsx'

const JoinForm = () => {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setJoining(true)
    try {
      const data = await request(`/rooms/${code.trim()}`)
      navigate(`/room/${data.room.code}`)
    } catch (err) {
      setError(err.message)
      setJoining(false)
    }
  }

  return (
    <form className="card form action-card" onSubmit={handleSubmit}>
      <span className="action-icon"><Icon name="users" size={22} /></span>
      <h3>Join a room</h3>
      <p className="muted">Type the 6-character code the host shared, or open their invite link.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <input
        className="code-input"
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase())}
        maxLength={6}
        placeholder="ABC234"
        aria-label="Room code"
        autoCapitalize="characters"
        autoComplete="off"
        required
      />
      <button className="button button-primary" disabled={joining}>
        {joining ? 'Joining...' : 'Join room'}
        <Icon name="arrow" size={18} />
      </button>
    </form>
  )
}

const CreateForm = () => {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setCreating(true)
    try {
      const data = await request('/rooms', 'POST', { name })
      navigate(`/room/${data.room.code}/host`)
    } catch (err) {
      setError(err.message)
      setCreating(false)
    }
  }

  return (
    <form className="card form action-card" onSubmit={handleSubmit}>
      <span className="action-icon"><Icon name="plus" size={22} /></span>
      <h3>Host a room</h3>
      <p className="muted">You get a code and a QR code. Your device plays the music.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={40}
        placeholder="Friday night"
        aria-label="Room name"
        required
      />
      <button className="button" disabled={creating}>
        {creating ? 'Creating...' : 'Create room'}
      </button>
    </form>
  )
}

const Dashboard = () => {
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [joinedRooms, setJoinedRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadRooms = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await request('/rooms')
      setRooms(data.rooms)
      setJoinedRooms(data.joinedRooms)
    } catch (err) {
      setLoadError(err.message)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadRooms()
  }, [])

  return (
    <section className="dash">
      <div>
        <p className="label">Dashboard</p>
        <h2 className="page-title">Hi, {user.name}</h2>
      </div>

      <div className="dash-actions">
        <JoinForm />
        <CreateForm />
      </div>

      {loading && <Loading text="Loading your rooms..." />}
      {loadError && (
        <div className="card state">
          <p className="error" role="alert">{loadError}</p>
          <button className="button" onClick={loadRooms}>Try again</button>
        </div>
      )}
      {!loading && !loadError && (
        <div className="dash-lists">
          <RoomList title="Your rooms" rooms={rooms} emptyText="Rooms you host will show up here." />
          <RoomList title="Rooms you've joined" rooms={joinedRooms} emptyText="Rooms you join with a code or link will show up here." />
        </div>
      )}
    </section>
  )
}

export default Dashboard
