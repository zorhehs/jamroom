import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import AuthHint from './AuthHint.jsx'
import Icon from './Icon.jsx'
import LoginForm from './LoginForm.jsx'
import RegisterForm from './RegisterForm.jsx'

const modes = [
  { id: 'login', label: 'Log in' },
  { id: 'register', label: 'Create account' }
]

const features = [
  { icon: 'search', text: 'Search songs or paste YouTube and Spotify links' },
  { icon: 'up', text: 'Everyone votes, the queue re-orders live' },
  { icon: 'tv', text: 'The top song plays on the host\'s screen' }
]

const AuthScreen = ({ initialMode }) => {
  const location = useLocation()
  const from = location.state?.from
  const [mode, setMode] = useState(initialMode)

  useEffect(() => {
    setMode(initialMode)
  }, [initialMode])

  return (
    <section className="auth-screen">
      <div className="glow" aria-hidden="true">
        <span className="glow-sun" />
        <span className="beam beam-1" />
        <span className="beam beam-2" />
        <span className="beam beam-3" />
        <span className="beam beam-4" />
        <span className="beam beam-5" />
        <span className="beam beam-6" />
      </div>

      <div className="auth-heading">
        <h1 className="auth-title">JamRoom</h1>
        <p className="auth-tagline">One room. One queue. Everyone votes.</p>
      </div>

      <div className="auth-card">
        <div className="pill-switch" role="tablist" aria-label="Log in or create an account">
          {modes.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              onClick={() => setMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <AuthHint from={from} action={mode === 'login' ? 'Log in' : 'Create an account'} />
        {mode === 'login' ? <LoginForm from={from} /> : <RegisterForm from={from} />}
      </div>

      <ul className="auth-features">
        {features.map((feature) => (
          <li key={feature.text}>
            <Icon name={feature.icon} size={16} />
            {feature.text}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default AuthScreen
