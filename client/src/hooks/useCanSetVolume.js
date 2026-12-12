import { useEffect, useState } from 'react'

const useCanSetVolume = () => {
  const [canSetVolume, setCanSetVolume] = useState(true)

  useEffect(() => {
    const probe = document.createElement('audio')
    probe.volume = 0.5
    const timer = setTimeout(() => setCanSetVolume(probe.volume === 0.5), 300)
    return () => clearTimeout(timer)
  }, [])

  return canSetVolume
}

export default useCanSetVolume
