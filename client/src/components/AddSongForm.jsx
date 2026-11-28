import { useState } from 'react'
import { request } from '../api.js'
import { useFeatures } from '../hooks/useFeatures.js'
import Icon from './Icon.jsx'
import SearchResults from './SearchResults.jsx'

const linkPattern = /^(https?:\/\/|www\.|spotify:)|youtube\.com\/|youtu\.be\/|open\.spotify\.com\//i

const looksLikeLink = (text) => linkPattern.test(text.trim())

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
  const { search: canSearch } = useFeatures()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState(null)

  if (locked) {
    return <LockedBar sticky={sticky} />
  }

  const isLink = looksLikeLink(text)
  const willSearch = canSearch && text.trim() !== '' && !isLink

  const addLink = async () => {
    await onAdd(text.trim())
    setText('')
  }

  const runSearch = async () => {
    const query = text.trim()
    const data = await request(`/search?q=${encodeURIComponent(query)}`)
    setSearch({ query, results: data.results })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!isLink && !canSearch) {
      setError('Paste a YouTube or Spotify song link')
      return
    }
    setBusy(true)
    try {
      await (isLink ? addLink() : runSearch())
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setSearch(null)
    }
  }

  return (
    <form className={sticky ? 'add add-sticky' : 'add'} onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
      {search && (
        <SearchResults query={search.query} results={search.results} onAdd={onAdd} onClose={() => setSearch(null)} />
      )}
      {error && <p className="error add-error" role="alert">{error}</p>}
      {!error && hint && <p className="muted small">{hint}</p>}
      <div className="add-row">
        <input
          type="text"
          inputMode={canSearch ? 'search' : 'url'}
          enterKeyHint={willSearch ? 'search' : 'go'}
          autoComplete="off"
          autoCapitalize="none"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={canSearch ? 'Search songs or paste a link' : 'Paste a YouTube or Spotify link'}
          aria-label={canSearch ? 'Search songs or paste a YouTube or Spotify link' : 'YouTube or Spotify link'}
          required
        />
        <button className="button button-primary add-button" disabled={busy} aria-label={willSearch ? 'Search' : 'Add to queue'}>
          {busy ? <span className="spinner" /> : <Icon name={willSearch ? 'search' : 'plus'} size={22} />}
          <span className="add-label">{willSearch ? 'Search' : 'Add'}</span>
        </button>
      </div>
    </form>
  )
}

export default AddSongForm
