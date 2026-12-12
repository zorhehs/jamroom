import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

const ResultItem = ({ result, onAdd }) => {
  const [state, setState] = useState('')

  const handleAdd = async () => {
    setState('adding')
    try {
      await onAdd(`https://youtu.be/${result.youtubeId}`)
      setState('added')
    } catch (err) {
      setState(err.message)
    }
  }

  const isMessage = state && state !== 'adding' && state !== 'added'

  return (
    <li className="result">
      <img className="result-thumb" src={result.thumbnail} alt="" loading="lazy" />
      <div className="song-info">
        <p className="result-title">{result.title}</p>
        <p className={isMessage ? 'song-meta error' : 'song-meta'}>{isMessage ? state : result.channel}</p>
      </div>
      <button
        type="button"
        className={state === 'added' ? 'button button-small' : 'button button-small button-primary'}
        onClick={handleAdd}
        disabled={state === 'adding' || state === 'added'}
        aria-label={`Add ${result.title}`}
      >
        <Icon name={state === 'added' ? 'check' : 'plus'} size={16} />
        {state === 'added' ? 'Added' : 'Add'}
      </button>
    </li>
  )
}

const SearchResults = ({ query, results, onAdd, onClose }) => {
  const boxRef = useRef(null)

  useEffect(() => {
    const closeOutside = (event) => {
      const form = boxRef.current && boxRef.current.parentElement
      if (form && !form.contains(event.target)) {
        onClose()
      }
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])

  return (
    <div className="results pop" role="region" aria-label="Search results" ref={boxRef}>
      <div className="results-head">
        <p className="small muted">Results for "{query}"</p>
        <button type="button" className="toast-close" onClick={onClose} aria-label="Close search results">
          <Icon name="close" size={16} />
        </button>
      </div>
      {results.length === 0 && <p className="muted small results-empty">No songs found. Try other words.</p>}
      <ol className="results-list">
        {results.map((result) => (
          <ResultItem key={result.youtubeId} result={result} onAdd={onAdd} />
        ))}
      </ol>
    </div>
  )
}

export default SearchResults
