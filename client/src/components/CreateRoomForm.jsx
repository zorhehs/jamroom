import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { request } from '../api.js'

const CreateRoomForm = () => {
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
    <form className="form" onSubmit={handleSubmit}>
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
      <button className="button button-primary form-submit" disabled={creating}>
        {creating ? 'Creating...' : 'Create & open room →'}
      </button>
    </form>
  )
}

export default CreateRoomForm
