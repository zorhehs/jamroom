import { useEffect, useState } from 'react'
import { request } from '../api.js'

export const useRoom = (code) => {
  const [room, setRoom] = useState(null)
  const [queue, setQueue] = useState([])
  const [currentSong, setCurrentSong] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  const loadRoom = async () => {
    try {
      applyState(await request(`/rooms/${code}`))
      setError('')
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  useEffect(() => {
    setLoading(true)
    loadRoom()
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

  return { room, queue, currentSong, loading, error, addSong, vote, removeSong, playNext, closeRoom }
}
