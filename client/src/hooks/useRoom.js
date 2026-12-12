import { useEffect, useRef, useState } from 'react'
import { request } from '../api.js'
import { createSocket } from '../socket.js'
import { useToasts } from './useToasts.js'

const cacheKey = (code, userId) => `jamroom-room-${String(code).toUpperCase()}-${userId}`

const readCache = (code, userId) => {
  try {
    return JSON.parse(sessionStorage.getItem(cacheKey(code, userId)))
  } catch (error) {
    return null
  }
}

const writeCache = (code, userId, state) => {
  try {
    sessionStorage.setItem(cacheKey(code, userId), JSON.stringify(state))
  } catch (error) {
    return
  }
}

const byScore = (songs) => [...songs].sort((a, b) => b.score - a.score)

export const useRoom = (code, userId) => {
  const [room, setRoom] = useState(null)
  const [queue, setQueue] = useState([])
  const [currentSong, setCurrentSong] = useState(null)
  const [history, setHistory] = useState([])
  const [people, setPeople] = useState([])
  const [playback, setPlayback] = useState(null)
  const [playerLive, setPlayerLive] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [live, setLive] = useState(false)
  const [closed, setClosed] = useState(false)
  const [removed, setRemoved] = useState(false)
  const socketRef = useRef(null)
  const liveUpdatesRef = useRef(0)
  const currentSongIdRef = useRef(null)
  currentSongIdRef.current = currentSong ? currentSong.id : null
  const { toasts, showToast, removeToast } = useToasts()

  const applyState = (data) => {
    if (data.room) {
      setRoom(data.room)
    }
    if (data.queue) {
      setQueue(data.queue)
    }
    if (data.history) {
      setHistory(data.history)
    }
    if (data.currentSong !== undefined) {
      setCurrentSong(data.currentSong)
    }
  }

  const applyLiveUpdate = (handler) => (data) => {
    liveUpdatesRef.current += 1
    handler(data)
  }

  const sendAndApply = async (path, method, body) => {
    const updatesBefore = liveUpdatesRef.current
    const data = await request(path, method, body)
    if (liveUpdatesRef.current === updatesBefore) {
      applyState(data)
    }
    return data
  }

  const loadRoom = async (path, method) => {
    try {
      const updatesBefore = liveUpdatesRef.current
      const data = await request(path, method)
      if (liveUpdatesRef.current !== updatesBefore) {
        return loadRoom(`/rooms/${code}`, 'GET')
      }
      applyState(data)
      setError('')
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const joinRoom = () => loadRoom(`/rooms/${code}/join`, 'POST')

  const refreshRoom = () => loadRoom(`/rooms/${code}`, 'GET')

  const handleActivity = (activity) => {
    const isMine = activity.actorId === userId
    if (!isMine || activity.type === 'playing') {
      showToast(activity)
    }
  }

  const handleSettings = (settings) => {
    setRoom((current) => (current ? { ...current, ...settings } : current))
  }

  const handleSkipVotes = (data) => {
    const update = { skipVotes: data.votes, skipNeeded: data.needed }
    setCurrentSong((song) => (song && song.id === data.songId ? { ...song, ...update } : song))
  }

  const handlePlayback = (data) => {
    setPlayerLive(true)
    setPlayback({ ...data, receivedAt: Date.now() })
  }

  useEffect(() => {
    const cached = readCache(code, userId)
    if (cached && cached.room) {
      applyState(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }
    joinRoom()
  }, [code])

  useEffect(() => {
    if (room) {
      writeCache(code, userId, { room, queue, currentSong, history })
    }
  }, [code, userId, room, queue, currentSong, history])

  useEffect(() => {
    const socket = createSocket()
    socketRef.current = socket
    socket.on('connect', () => {
      socket.emit('join-room', code)
      setLive(true)
    })
    socket.on('disconnect', () => setLive(false))
    socket.on('connect_error', () => setLive(false))
    socket.on('queue-updated', applyLiveUpdate(applyState))
    socket.on('now-playing', applyLiveUpdate(applyState))
    socket.on('presence', (data) => setPeople(data.people))
    socket.on('activity', handleActivity)
    socket.on('playback', handlePlayback)
    socket.on('player-status', (data) => setPlayerLive(data.live))
    socket.on('skip-votes', applyLiveUpdate(handleSkipVotes))
    socket.on('room-settings', applyLiveUpdate(handleSettings))
    socket.on('room-closed', () => setClosed(true))
    socket.on('removed', () => setRemoved(true))
    socket.io.on('reconnect', refreshRoom)
    return () => socket.disconnect()
  }, [code])

  const sendPlayback = (data) => {
    if (socketRef.current) {
      socketRef.current.emit('playback', data)
    }
  }

  const addSong = (url) => sendAndApply(`/rooms/${code}/songs`, 'POST', { url })

  const showMyVote = (songId, value) => {
    setQueue((current) => byScore(current.map((song) => {
      if (song.id !== songId) {
        return song
      }
      const others = song.votes.filter((item) => item.user !== userId)
      const votes = value === 0 ? others : [...others, { user: userId, name: 'You', value }]
      return { ...song, votes, score: votes.reduce((sum, item) => sum + item.value, 0) }
    })))
  }

  const sendOrUndo = async (path, method, body) => {
    try {
      return await sendAndApply(path, method, body)
    } catch (err) {
      refreshRoom()
      throw err
    }
  }

  const vote = (songId, value) => {
    showMyVote(songId, value)
    return sendOrUndo(`/songs/${songId}/vote`, 'POST', { value })
  }

  const clearVote = (songId) => {
    showMyVote(songId, 0)
    return sendOrUndo(`/songs/${songId}/vote`, 'DELETE')
  }

  const voteToSkip = async () => {
    const songId = currentSongIdRef.current
    const data = await sendAndApply(`/rooms/${code}/skip-vote`, 'POST')
    if (!data.skipped) {
      handleSkipVotes({ songId, votes: data.votes, needed: data.needed })
    }
  }

  const removeSong = (songId) => sendAndApply(`/songs/${songId}`, 'DELETE')

  const playNext = () => sendAndApply(`/rooms/${code}/next`, 'POST')

  const updateSettings = (changes) => {
    setRoom((current) => (current ? { ...current, ...changes } : current))
    return sendOrUndo(`/rooms/${code}`, 'PATCH', changes)
  }

  const removePerson = (userId) => sendAndApply(`/rooms/${code}/members/${userId}`, 'DELETE')

  const closeRoom = async () => {
    await request(`/rooms/${code}`, 'DELETE')
  }

  return {
    room,
    queue,
    currentSong,
    history,
    people,
    playback,
    playerLive,
    toasts,
    removeToast,
    loading,
    error,
    live,
    closed,
    removed,
    addSong,
    vote,
    clearVote,
    voteToSkip,
    removeSong,
    playNext,
    closeRoom,
    updateSettings,
    removePerson,
    sendPlayback
  }
}
