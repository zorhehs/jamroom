import { useState } from 'react'
import Icon from './Icon.jsx'

const HistoryItem = ({ song, onAddAgain }) => {
  const [state, setState] = useState('')

  const handleAdd = async () => {
    setState('adding')
    try {
      await onAddAgain(`https://youtu.be/${song.youtubeId}`)
      setState('added')
    } catch (err) {
      setState(err.message)
    }
  }

  const isMessage = state && state !== 'adding' && state !== 'added'

  return (
    <li className="history-item">
      <img className="history-thumb" src={song.thumbnail} alt="" loading="lazy" />
      <div className="song-info">
        <p className="history-title" title={song.title}>{song.title}</p>
        <p className={isMessage ? 'song-meta error' : 'song-meta'}>{isMessage ? state : song.addedBy.name}</p>
      </div>
      <button
        className="button button-small"
        onClick={handleAdd}
        disabled={state === 'adding' || state === 'added'}
        aria-label={`Add ${song.title} again`}
      >
        <Icon name={state === 'added' ? 'check' : 'plus'} size={16} />
        {state === 'added' ? 'Added' : 'Again'}
      </button>
    </li>
  )
}

const History = ({ history, onAddAgain }) => {
  if (history.length === 0) {
    return null
  }
  return (
    <section className="card history">
      <div className="section-head">
        <h2>Recently played</h2>
        <span className="count">{history.length}</span>
      </div>
      <ol className="history-list">
        {history.map((song) => (
          <HistoryItem key={song.id} song={song} onAddAgain={onAddAgain} />
        ))}
      </ol>
    </section>
  )
}

export default History
