import SongItem from './SongItem.jsx'

const SongList = ({ queue, userId, isHost, onVote, onRemove }) => {
  if (queue.length === 0) {
    return (
      <div className="card empty">
        <p>The queue is empty.</p>
        <p className="muted">Paste a YouTube link above to add the first song.</p>
      </div>
    )
  }

  return (
    <ul className="songs">
      {queue.map((song) => (
        <SongItem
          key={song.id}
          song={song}
          userId={userId}
          isHost={isHost}
          onVote={onVote}
          onRemove={onRemove}
        />
      ))}
    </ul>
  )
}

export default SongList
