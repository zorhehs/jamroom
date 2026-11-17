import { useEffect, useState } from 'react'
import { request } from '../api.js'
import { createSocket } from '../socket.js'

export const useRoom = (code) => {
  const [room, setRoom] = useState(null)
  const [queue, setQueue] = useState([])
  const [currentSong, setCurrentSong] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [live, setLive] = useState(false)
  const [closed, setClosed] = useState(false)

  const applyState = (data) => {
    if (data.room) {
      setRoom(data.room)
    }
    if (data.queue) {
      setQueue(data.queue)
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

  useEffect(() => {
    setLoading(true)
    joinRoom()
  }, [code])

  useEffect(() => {
    const socket = createSocket()
    socket.on('connect', () => {
      socket.emit('join-room', code)
      setLive(true)
    })
    socket.on('disconnect', () => setLive(false))
    socket.on('connect_error', () => setLive(false))
    socket.on('queue-updated', applyState)
    socket.on('now-playing', applyState)
    socket.on('room-closed', () => setClosed(true))
    socket.io.on('reconnect', refreshRoom)
    return () => socket.disconnect()
  }, [code])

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

  const closeRoom = async () => {
    await request(`/rooms/${code}`, 'DELETE')
  }

  return {
    room,
    queue,
    currentSong,
    loading,
    error,
    live,
    closed,
    addSong,
    vote,
    removeSong,
    playNext,
    closeRoom
  }
}
