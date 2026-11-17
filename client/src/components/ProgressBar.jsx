import { useEffect, useState } from 'react'
import { formatTime } from '../utils/format.js'

const ProgressBar = ({ playback }) => {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    setNow(Date.now())
    if (!playback.playing) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [playback])

  const secondsSinceUpdate = playback.playing ? (now - playback.receivedAt) / 1000 : 0
  const position = Math.min(playback.position + secondsSinceUpdate, playback.duration)
  const percent = playback.duration > 0 ? (position / playback.duration) * 100 : 0

  return (
    <div className="progress">
      <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} aria-label="Song progress">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <div className="progress-times">
        <span>{formatTime(position)}</span>
        {!playback.playing && <span className="progress-paused">Paused</span>}
        <span>{formatTime(playback.duration)}</span>
      </div>
    </div>
  )
}

export default ProgressBar
