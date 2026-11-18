const namesFor = (song, value) => {
  return song.votes.filter((vote) => vote.value === value).map((vote) => vote.name)
}

const Voters = ({ song }) => {
  if (song.votes.length === 0) {
    return <p className="voters muted small">No votes yet</p>
  }
  const up = namesFor(song, 1)
  const down = namesFor(song, -1)
  return (
    <div className="voters small">
      {up.length > 0 && (
        <p>
          <span className="voters-up">▲ {up.length}</span> {up.join(', ')}
        </p>
      )}
      {down.length > 0 && (
        <p>
          <span className="voters-down">▼ {down.length}</span> {down.join(', ')}
        </p>
      )}
    </div>
  )
}

export default Voters
