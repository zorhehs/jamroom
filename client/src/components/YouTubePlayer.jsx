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

const isPlaying = (state) => {
  const states = window.YT.PlayerState
  return state === states.PLAYING || state === states.BUFFERING
}

const readProgress = (player) => {
  return {
    position: player.getCurrentTime(),
    duration: player.getDuration(),
    playing: isPlaying(player.getPlayerState())
  }
}

const YouTubePlayer = ({ videoId, onReady, onEnded, onError, onProgress }) => {
  const holderRef = useRef(null)
  const handlersRef = useRef({ onEnded, onError })
  const [loadFailed, setLoadFailed] = useState(false)

  handlersRef.current = { onReady, onEnded, onError, onProgress }

  useEffect(() => {
    let player = null
    let cancelled = false
    let timer = null

    const reportProgress = () => {
      if (player && player.getCurrentTime && handlersRef.current.onProgress) {
        handlersRef.current.onProgress(readProgress(player))
      }
    }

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
          onReady: (event) => {
            if (handlersRef.current.onReady) {
              handlersRef.current.onReady(event.target)
            }
          },
          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.ENDED) {
              handlersRef.current.onEnded()
            }
          },
          onError: () => handlersRef.current.onError()
        }
      })
      timer = setInterval(reportProgress, 1000)
    }

    loadYouTubeApi().then(createPlayer).catch(() => setLoadFailed(true))

    return () => {
      cancelled = true
      clearInterval(timer)
      if (player) {
        try {
          player.destroy()
        } catch (error) {
          player = null
        }
      }
    }
  }, [videoId])

  if (loadFailed) {
    return <p className="error" role="alert">Could not load the YouTube player. Check your connection and reload.</p>
  }

  return <div className="player" ref={holderRef} />
}

export default YouTubePlayer
