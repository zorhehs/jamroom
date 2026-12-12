import { useLayoutEffect, useRef } from 'react'
import SongItem from './SongItem.jsx'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const useReorderMotion = (queue) => {
  const itemsRef = useRef(new Map())
  const placesRef = useRef(new Map())

  useLayoutEffect(() => {
    const places = new Map()
    itemsRef.current.forEach((element, id) => {
      if (element) {
        places.set(id, element.offsetTop)
      }
    })
    if (!calm()) {
      places.forEach((top, id) => {
        const element = itemsRef.current.get(id)
        const before = placesRef.current.get(id)
        if (before === undefined) {
          if (placesRef.current.size > 0) {
            element.animate(
              [{ opacity: 0, transform: 'translateY(16px) scale(0.97)' }, { opacity: 1, transform: 'none' }],
              { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
            )
          }
        } else if (before !== top) {
          element.animate(
            [{ transform: `translateY(${before - top}px)` }, { transform: 'none' }],
            { duration: 520, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
          )
        }
      })
    }
    placesRef.current = places
  }, [queue])

  return (id) => (element) => {
    if (element) {
      itemsRef.current.set(id, element)
    } else {
      itemsRef.current.delete(id)
    }
  }
}

const SongList = ({ queue, userId, isHost, onVote, onClearVote, onRemove }) => {
  const itemRef = useReorderMotion(queue)

  if (queue.length === 0) {
    return (
      <div className="empty">
        <p>Nothing queued</p>
        <p>Search above, or paste a YouTube or Spotify link.</p>
      </div>
    )
  }

  return (
    <ol className="songs">
      {queue.map((song, index) => (
        <SongItem
          key={song.id}
          itemRef={itemRef(song.id)}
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
