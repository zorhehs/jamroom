import SongList from './SongList.jsx'

const QueueSection = ({ queue, notice, userId, isHost, onVote, onClearVote, onRemove }) => {
  return (
    <section className="queue">
      <div className="section-head">
        <h3>Up next</h3>
        <span className="count">{queue.length} {queue.length === 1 ? 'song' : 'songs'}</span>
      </div>
      {notice && <p className="error" role="alert">{notice}</p>}
      <p className="muted small queue-tip">Tap your vote again to take it back. Tap a score to see who voted.</p>
      <SongList
        queue={queue}
        userId={userId}
        isHost={isHost}
        onVote={onVote}
        onClearVote={onClearVote}
        onRemove={onRemove}
      />
    </section>
  )
}

export default QueueSection
