import { useState } from 'react'

const AddSongForm = ({ onAdd }) => {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setAdding(true)
    try {
      await onAdd(url)
      setUrl('')
    } catch (err) {
      setError(err.message)
    }
    setAdding(false)
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <label>
        Add a song
        <input
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="Paste a YouTube link"
          required
        />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button button-primary" disabled={adding}>
        {adding ? 'Adding...' : 'Add to queue'}
      </button>
    </form>
  )
}

export default AddSongForm
