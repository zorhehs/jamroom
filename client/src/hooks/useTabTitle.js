import { useEffect } from 'react'

export const useTabTitle = (song, roomName) => {
  useEffect(() => {
    const before = document.title
    if (song) {
      document.title = `♫ ${song.title} · JamRoom`
    } else if (roomName) {
      document.title = `${roomName} · JamRoom`
    }
    return () => {
      document.title = before
    }
  }, [song ? song.id : null, roomName])
}
