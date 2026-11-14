import { useEffect, useState } from 'react'
import { request } from './api.js'

const App = () => {
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadHealth = async () => {
      try {
        setHealth(await request('/health'))
      } catch (err) {
        setError('Cannot reach the server')
      }
    }
    loadHealth()
  }, [])

  return (
    <main className="page">
      <h1 className="logo">JamRoom</h1>
      <p className="muted">One room. One queue. Everyone votes.</p>
      {!health && !error && <p className="muted">Checking server...</p>}
      {error && <p className="error">{error}</p>}
      {health && (
        <div className="card">
          <p>Server: {health.status}</p>
          <p>Database: {health.database}</p>
        </div>
      )}
    </main>
  )
}

export default App
