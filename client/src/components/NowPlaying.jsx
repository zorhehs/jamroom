import Icon from './Icon.jsx'
import ProgressBar from './ProgressBar.jsx'
import SkipVote from './SkipVote.jsx'

const NowPlaying = ({ song, playback, skip }) => {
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

  const showProgress = playback && playback.songId === song.id && playback.duration > 0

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
        {showProgress && <ProgressBar playback={playback} />}
        {skip && <SkipVote song={song} needed={skip.needed} userId={skip.userId} onVoteSkip={skip.onVoteSkip} />}
      </div>
    </div>
  )
}

export default NowPlaying
