import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from '../components/Icon.jsx'
import Loading from '../components/Loading.jsx'

const sampleQueue = [
  { title: 'Blinding Lights', who: 'Sara', score: 4 },
  { title: 'Levitating', who: 'Ali', score: 2 },
  { title: 'Bohemian Rhapsody', who: 'Hina', score: 1 }
]

const steps = [
  { icon: 'plus', title: 'Host a room', text: 'Get a 6-character code and a QR code in one click.' },
  { icon: 'link', title: 'Friends join', text: 'They scan, sign in and paste YouTube links from their phones.' },
  { icon: 'up', title: 'Everyone votes', text: 'The queue re-orders live and the top song plays next.' }
]

const PhonePreview = () => {
  return (
    <div className="preview" aria-hidden="true">
      <div className="preview-now">
        <div className="preview-art" />
        <div>
          <p className="label">
            <span className="eq"><i /><i /><i /></span>
            Now playing
          </p>
          <p className="preview-title">Dancing Queen</p>
          <p className="muted small">Added by Bilal</p>
        </div>
      </div>
      <ol className="preview-queue">
        {sampleQueue.map((song, index) => (
          <li key={song.title}>
            <span className="rank">{index + 1}</span>
            <span className="preview-thumb" />
            <span className="preview-song">
              <span>{song.title}</span>
              <span className="muted small">{song.who}</span>
            </span>
            <span className="preview-score">
              <Icon name="up" size={16} />
              {song.score}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

const Home = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return <Loading text="Loading..." />
  }
  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <section className="home">
      <div className="home-hero">
        <div className="home-copy">
          <p className="label">Collaborative music rooms</p>
          <h1>One room. One queue. <span className="accent">Everyone votes.</span></h1>
          <p className="lead">
            Friends add YouTube songs from their phones, vote them up or down, and the best song plays next on the host's screen.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="button button-primary button-large">
              Get started
              <Icon name="arrow" size={18} />
            </Link>
            <Link to="/login" className="button button-large">Log in</Link>
          </div>
        </div>
        <PhonePreview />
      </div>

      <ol className="steps">
        {steps.map((step) => (
          <li key={step.title} className="card step">
            <span className="action-icon"><Icon name={step.icon} size={22} /></span>
            <h3>{step.title}</h3>
            <p className="muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default Home
