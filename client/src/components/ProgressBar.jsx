import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../utils/format.js'

const ProgressBar = ({ playback, onSeek }) => {
  const [now, setNow] = useState(Date.now())
  const [dragging, setDragging] = useState(null)
  const trackRef = useRef(null)

  useEffect(() => {
    setNow(Date.now())
    if (!playback.playing) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [playback])

  const secondsSinceUpdate = playback.playing ? (now - playback.receivedAt) / 1000 : 0
  const livePosition = Math.min(playback.position + secondsSinceUpdate, playback.duration)
  const position = dragging === null ? livePosition : dragging * playback.duration
  const percent = playback.duration > 0 ? (position / playback.duration) * 100 : 0

  const fractionAt = (event) => {
    const box = trackRef.current.getBoundingClientRect()
    return Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  }

  const handleDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(fractionAt(event))
  }

  const handleMove = (event) => {
    if (dragging !== null) {
      setDragging(fractionAt(event))
    }
  }

  const handleUp = (event) => {
    if (dragging === null) {
      return
    }
    onSeek(fractionAt(event) * playback.duration)
    setDragging(null)
  }

  const handleKey = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const step = event.key === 'ArrowLeft' ? -5 : 5
      onSeek(Math.min(Math.max(livePosition + step, 0), playback.duration))
    }
  }

  const seekProps = onSeek
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-valuemin': 0,
        'aria-valuemax': Math.round(playback.duration),
        'aria-valuenow': Math.round(position),
        'aria-label': 'Seek',
        onPointerDown: handleDown,
        onPointerMove: handleMove,
        onPointerUp: handleUp,
        onPointerCancel: () => setDragging(null),
        onKeyDown: handleKey
      }
    : {
        role: 'progressbar',
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': Math.round(percent),
        'aria-label': 'Song progress'
      }

  const classes = ['progress', onSeek ? 'progress-seek' : '', dragging !== null ? 'progress-dragging' : ''].join(' ').trim()

  return (
    <div className={classes}>
      <div className="progress-hit" ref={trackRef} {...seekProps}>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>
        {onSeek && <span className="progress-thumb" style={{ left: `${percent}%` }} />}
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
