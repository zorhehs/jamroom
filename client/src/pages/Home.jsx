import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const Home = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return <p className="muted center">Loading...</p>
  }
  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <section className="hero">
      <h1>One room. One queue. Everyone votes.</h1>
      <p className="muted">
        Create a room, share the code, and let your friends add and vote on YouTube songs from their phones.
      </p>
      <div className="hero-actions">
        <Link to="/register" className="button button-primary">Create an account</Link>
        <Link to="/login" className="button">Log in</Link>
      </div>
    </section>
  )
}

export default Home
