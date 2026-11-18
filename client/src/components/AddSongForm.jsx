import { useState } from 'react'
import Icon from './Icon.jsx'

const LockedBar = ({ sticky }) => {
  return (
    <div className={sticky ? 'add add-sticky' : 'add'}>
      <p className="locked" role="status">
        <Icon name="lock" size={18} />
        The host has locked the queue. You can still vote.
      </p>
    </div>
  )
}

const AddSongForm = ({ onAdd, sticky, locked, hint }) => {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)

  if (locked) {
    return <LockedBar sticky={sticky} />
  }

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
    <form className={sticky ? 'add add-sticky' : 'add'} onSubmit={handleSubmit}>
      {error && <p className="error add-error" role="alert">{error}</p>}
      {!error && hint && <p className="muted small">{hint}</p>}
      <div className="add-row">
        <input
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="Paste a YouTube link"
          aria-label="YouTube link"
          required
        />
        <button className="button button-primary add-button" disabled={adding} aria-label="Add to queue">
          {adding ? <span className="spinner" /> : <Icon name="plus" size={22} />}
          <span className="add-label">{adding ? 'Adding' : 'Add'}</span>
        </button>
      </div>
    </form>
  )
}

export default AddSongForm
