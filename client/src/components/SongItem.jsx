const findMyVote = (song, userId) => {
  const vote = song.votes.find((item) => item.user === userId)
  return vote ? vote.value : 0
}

const SongItem = ({ song, userId, isHost, onVote, onRemove }) => {
  const myVote = findMyVote(song, userId)
  const canRemove = isHost || song.addedBy.id === userId

  return (
    <li className="song">
      <img className="song-thumb" src={song.thumbnail} alt="" loading="lazy" />
      <div className="song-info">
        <p className="song-title">{song.title}</p>
        <p className="song-meta">Added by {song.addedBy.name}</p>
        {canRemove && (
          <button className="link-button" onClick={() => onRemove(song.id)}>Remove</button>
        )}
      </div>
      <div className="votes">
        <button
          className={myVote === 1 ? 'vote vote-active' : 'vote'}
          onClick={() => onVote(song.id, 1)}
          aria-label={`Upvote ${song.title}`}
          aria-pressed={myVote === 1}
        >
          ▲
        </button>
        <span className="score" aria-label="Score">{song.score}</span>
        <button
          className={myVote === -1 ? 'vote vote-active-down' : 'vote'}
          onClick={() => onVote(song.id, -1)}
          aria-label={`Downvote ${song.title}`}
          aria-pressed={myVote === -1}
        >
          ▼
        </button>
      </div>
    </li>
  )
}

export default SongItem
