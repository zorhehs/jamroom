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
    <form className="auth-form" onSubmit={handleSubmit}>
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
      <button className="button button-primary auth-submit" disabled={joining}>
        {joining ? 'Joining...' : 'Join room →'}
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
    <form className="auth-form" onSubmit={handleSubmit}>
      <p className="muted">You get a code and a QR code. Your device plays the music.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Room name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={40}
          placeholder="e.g. Friday night"
          required
        />
      </label>
      <button className="button button-primary auth-submit" disabled={creating}>
        {creating ? 'Creating...' : 'Create & open room →'}
      </button>
    </form>
  )
}

const modes = [
  { id: 'join', label: 'Join a room' },
  { id: 'host', label: 'Host a room' }
]

const StartCard = () => {
  const [mode, setMode] = useState('join')

  return (
    <div className="auth-card">
      <div className="pill-switch" role="tablist" aria-label="Join or host a room">
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={mode === item.id}
            onClick={() => setMode(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {mode === 'join' ? <JoinForm /> : <CreateForm />}
    </div>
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
      <div className="dash-hero">
        <h1 className="dash-title">Hi, {user.name.split(' ')[0]}</h1>
        <p className="auth-tagline">Join a friend's room or start your own.</p>
        <StartCard />
      </div>

      {loading && <Loading text="Loading your rooms..." />}
      {loadError && (
        <div className="card state">
          <p className="error" role="alert">{loadError}</p>
          <button className="button" onClick={loadRooms}>
            <Icon name="arrow" size={16} />
            Try again
          </button>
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
