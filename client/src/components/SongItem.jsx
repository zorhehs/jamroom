import Icon from './Icon.jsx'

const findMyVote = (song, userId) => {
  const vote = song.votes.find((item) => item.user === userId)
  return vote ? vote.value : 0
}

const SongItem = ({ song, rank, userId, isHost, onVote, onRemove }) => {
  const myVote = findMyVote(song, userId)
  const canRemove = isHost || song.addedBy.id === userId

  return (
    <li className={rank === 1 ? 'song song-top' : 'song'}>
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
          onClick={() => onVote(song.id, 1)}
          aria-label={`Upvote ${song.title}`}
          aria-pressed={myVote === 1}
        >
          <Icon name="up" size={22} />
        </button>
        <span className="score" aria-label="Score">{song.score}</span>
        <button
          className={myVote === -1 ? 'vote vote-down' : 'vote'}
          onClick={() => onVote(song.id, -1)}
          aria-label={`Downvote ${song.title}`}
          aria-pressed={myVote === -1}
        >
          <Icon name="down" size={22} />
        </button>
      </div>
    </li>
  )
}

export default SongItem
