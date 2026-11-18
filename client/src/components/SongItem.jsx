import { useState } from 'react'
import Icon from './Icon.jsx'
import Voters from './Voters.jsx'

const findMyVote = (song, userId) => {
  const vote = song.votes.find((item) => item.user === userId)
  return vote ? vote.value : 0
}

const SongItem = ({ song, rank, userId, isHost, onVote, onClearVote, onRemove }) => {
  const [showVoters, setShowVoters] = useState(false)
  const myVote = findMyVote(song, userId)
  const canRemove = isHost || song.addedBy.id === userId

  const handleVote = (value) => {
    if (myVote === value) {
      onClearVote(song.id)
    } else {
      onVote(song.id, value)
    }
  }

  return (
    <li className={rank === 1 ? 'song song-top' : 'song'}>
      <div className="song-row">
        <span className="rank">{rank}</span>
        <img className="song-thumb" src={song.thumbnail} alt="" loading="lazy" />
        <div className="song-info">
          <p className="song-title">{song.title}</p>
          <p className="song-meta">
            {song.addedBy.name}
            {canRemove && (
              <button className="link-button" onClick={() => onRemove(song.id)} aria-label={`Remove ${song.title}`}>
                <Icon name="trash" size={14} />
                Remove
              </button>
            )}
          </p>
        </div>
        <div className="votes">
          <button
            className={myVote === 1 ? 'vote vote-up' : 'vote'}
            onClick={() => handleVote(1)}
            aria-label={myVote === 1 ? `Clear your upvote on ${song.title}` : `Upvote ${song.title}`}
            aria-pressed={myVote === 1}
          >
            <Icon name="up" size={22} />
          </button>
          <button
            className="score"
            onClick={() => setShowVoters(!showVoters)}
            aria-expanded={showVoters}
            aria-label={`Score ${song.score}. Show who voted`}
          >
            {song.score}
          </button>
          <button
            className={myVote === -1 ? 'vote vote-down' : 'vote'}
            onClick={() => handleVote(-1)}
            aria-label={myVote === -1 ? `Clear your downvote on ${song.title}` : `Downvote ${song.title}`}
            aria-pressed={myVote === -1}
          >
            <Icon name="down" size={22} />
          </button>
        </div>
      </div>
      {showVoters && <Voters song={song} />}
    </li>
  )
}

export default SongItem
