import SongList from './SongList.jsx'

const QueueSection = ({ queue, notice, userId, isHost, onVote, onClearVote, onRemove }) => {
  return (
    <section className="card queue">
      <div className="section-head">
        <h2>Up next</h2>
        <span className="count">{queue.length} {queue.length === 1 ? 'song' : 'songs'}</span>
      </div>
      {notice && <p className="error" role="alert">{notice}</p>}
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
