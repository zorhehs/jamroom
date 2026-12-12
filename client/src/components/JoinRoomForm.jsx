import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { request } from '../api.js'

const JoinRoomForm = () => {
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
    <form className="form" onSubmit={handleSubmit}>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Room code
        <input
          className="code-input"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          maxLength={6}
          placeholder="ABC234"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          required
        />
      </label>
      <button className="button button-primary form-submit" disabled={joining}>
        {joining ? 'Joining...' : 'Join room →'}
      </button>
    </form>
  )
}

export default JoinRoomForm
