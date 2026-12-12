import { useEffect, useState } from 'react'
import { loadHealth } from '../hooks/useFeatures.js'

const ServerStatus = () => {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    let answered = false
    const timer = setTimeout(() => {
      if (!answered) {
        setSlow(true)
      }
    }, 2500)
    loadHealth().then(() => {
      answered = true
      clearTimeout(timer)
      setSlow(false)
    })
    return () => clearTimeout(timer)
  }, [])

  if (!slow) {
    return null
  }
  return (
    <div className="server-banner glass" role="status">
      <span className="spinner" />
      Waking up the server. Free hosting sleeps when nobody is using it, so this can take up to a minute.
    </div>
  )
}

export default ServerStatus
