import Icon from './Icon.jsx'

const NowPlaying = ({ song }) => {
  if (!song) {
    return (
      <div className="now now-empty">
        <div className="now-art now-art-empty">
          <Icon name="music" size={32} />
        </div>
        <div className="now-text">
          <p className="label">Now playing</p>
          <p className="now-title">Nothing yet</p>
          <p className="now-meta">The music starts when the host presses play.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="now">
      <div className="now-backdrop" style={{ backgroundImage: `url(${song.thumbnail})` }} />
      <img className="now-art" src={song.thumbnail} alt="" />
      <div className="now-text">
        <p className="label">
          <span className="eq" aria-hidden="true"><i /><i /><i /></span>
          Now playing
        </p>
        <p className="now-title">{song.title}</p>
        <p className="now-meta">Added by {song.addedBy.name}</p>
      </div>
    </div>
  )
}

export default NowPlaying
