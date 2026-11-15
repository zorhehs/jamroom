import { useEffect, useRef, useState } from 'react'

let apiPromise = null

const loadYouTubeApi = () => {
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = resolve
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.onerror = reject
      document.head.appendChild(script)
    })
  }
  return apiPromise
}

const YouTubePlayer = ({ videoId, onEnded, onError }) => {
  const holderRef = useRef(null)
  const handlersRef = useRef({ onEnded, onError })
  const [loadFailed, setLoadFailed] = useState(false)

  handlersRef.current = { onEnded, onError }

  useEffect(() => {
    let player = null
    let cancelled = false

    const createPlayer = () => {
      if (cancelled) {
        return
      }
      const target = document.createElement('div')
      holderRef.current.appendChild(target)
      player = new window.YT.Player(target, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: 1, playsinline: 1 },
        events: {
          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.ENDED) {
              handlersRef.current.onEnded()
            }
          },
          onError: () => handlersRef.current.onError()
        }
      })
    }

    loadYouTubeApi().then(createPlayer).catch(() => setLoadFailed(true))

    return () => {
      cancelled = true
      if (player) {
        player.destroy()
      }
    }
  }, [videoId])

  if (loadFailed) {
    return <p className="error" role="alert">Could not load the YouTube player. Check your connection and reload.</p>
  }

  return <div className="player" ref={holderRef} />
}

export default YouTubePlayer
