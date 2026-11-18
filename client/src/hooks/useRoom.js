import { useEffect, useRef, useState } from 'react'
import { request } from '../api.js'
import { createSocket } from '../socket.js'
import { useToasts } from './useToasts.js'

export const useRoom = (code, userId) => {
  const [room, setRoom] = useState(null)
  const [queue, setQueue] = useState([])
  const [currentSong, setCurrentSong] = useState(null)
  const [history, setHistory] = useState([])
  const [people, setPeople] = useState([])
  const [playback, setPlayback] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [live, setLive] = useState(false)
  const [closed, setClosed] = useState(false)
  const [removed, setRemoved] = useState(false)
  const socketRef = useRef(null)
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

  const loadRoom = async (path, method) => {
    try {
      applyState(await request(path, method))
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

  const handlePlayback = (data) => {
    setPlayback({ ...data, receivedAt: Date.now() })
  }

  useEffect(() => {
    setLoading(true)
    joinRoom()
  }, [code])

  useEffect(() => {
    const socket = createSocket()
    socketRef.current = socket
    socket.on('connect', () => {
      socket.emit('join-room', code)
      setLive(true)
    })
    socket.on('disconnect', () => setLive(false))
    socket.on('connect_error', () => setLive(false))
    socket.on('queue-updated', applyState)
    socket.on('now-playing', applyState)
    socket.on('presence', (data) => setPeople(data.people))
    socket.on('activity', handleActivity)
    socket.on('playback', handlePlayback)
    socket.on('room-settings', handleSettings)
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

  const addSong = async (url) => {
    applyState(await request(`/rooms/${code}/songs`, 'POST', { url }))
  }

  const vote = async (songId, value) => {
    applyState(await request(`/songs/${songId}/vote`, 'POST', { value }))
  }

  const removeSong = async (songId) => {
    applyState(await request(`/songs/${songId}`, 'DELETE'))
  }

  const playNext = async () => {
    applyState(await request(`/rooms/${code}/next`, 'POST'))
  }

  const updateSettings = async (changes) => {
    applyState(await request(`/rooms/${code}`, 'PATCH', changes))
  }

  const removePerson = async (userId) => {
    applyState(await request(`/rooms/${code}/members/${userId}`, 'DELETE'))
  }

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
    toasts,
    removeToast,
    loading,
    error,
    live,
    closed,
    removed,
    addSong,
    vote,
    removeSong,
    playNext,
    closeRoom,
    updateSettings,
    removePerson,
    sendPlayback
  }
}
