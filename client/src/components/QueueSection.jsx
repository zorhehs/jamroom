import SongList from './SongList.jsx'

const QueueSection = ({ queue, notice, userId, isHost, onVote, onRemove }) => {
  return (
    <section className="queue">
      <div className="section-head">
        <h3>Up next</h3>
        <span className="count">{queue.length} {queue.length === 1 ? 'song' : 'songs'}</span>
      </div>
      {notice && <p className="error" role="alert">{notice}</p>}
      <SongList queue={queue} userId={userId} isHost={isHost} onVote={onVote} onRemove={onRemove} />
    </section>
  )
}

export default QueueSection
