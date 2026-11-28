import Icon from './Icon.jsx'
import SongItem from './SongItem.jsx'

const SongList = ({ queue, userId, isHost, onVote, onClearVote, onRemove }) => {
  if (queue.length === 0) {
    return (
      <div className="empty">
        <Icon name="music" size={28} />
        <p>The queue is empty</p>
        <p className="muted">Search for a song or paste a YouTube or Spotify link to add the first one.</p>
      </div>
    )
  }

  return (
    <ol className="songs">
      {queue.map((song, index) => (
        <SongItem
          key={song.id}
          song={song}
          rank={index + 1}
          userId={userId}
          isHost={isHost}
          onVote={onVote}
          onClearVote={onClearVote}
          onRemove={onRemove}
        />
      ))}
    </ol>
  )
}

export default SongList
