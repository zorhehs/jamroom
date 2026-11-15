const NowPlaying = ({ song }) => {
  if (!song) {
    return (
      <div className="card now-playing">
        <div>
          <p className="label">Now playing</p>
          <p className="muted">Nothing yet. The host starts the music.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="card now-playing now-playing-active">
      <img className="song-thumb" src={song.thumbnail} alt="" />
      <div className="song-info">
        <p className="label">Now playing</p>
        <p className="song-title">{song.title}</p>
        <p className="song-meta">Added by {song.addedBy.name}</p>
      </div>
    </div>
  )
}

export default NowPlaying
