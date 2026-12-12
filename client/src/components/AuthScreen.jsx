import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import AuthHint from './AuthHint.jsx'
import LoginForm from './LoginForm.jsx'
import RegisterForm from './RegisterForm.jsx'
import RingSlot from './RingSlot.jsx'
import Tabs from './Tabs.jsx'

const modes = [
  { id: 'login', label: 'Log in' },
  { id: 'register', label: 'Create account' }
]

const AuthScreen = ({ initialMode }) => {
  const { user, loading } = useAuth()
  const location = useLocation()
  const from = location.state?.from
  const [mode, setMode] = useState(initialMode)
  usePageTitle(mode === 'login' ? 'Log in' : 'Create account')

  useEffect(() => {
    setMode(initialMode)
  }, [initialMode])

  if (user) {
    return <Navigate to={from || '/dashboard'} replace />
  }

  return (
    <section className="auth-screen">
      <RingSlot>
        <h1 className="ring-title">JamRoom</h1>
      </RingSlot>
      {!loading && (
        <>
          <div className="auth-card glass">
            <Tabs label="Log in or create an account" options={modes} value={mode} onChange={setMode} />
            <h2 className="auth-heading">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
            <AuthHint from={from} action={mode === 'login' ? 'Log in' : 'Create an account'} />
            {mode === 'login' ? <LoginForm from={from} /> : <RegisterForm from={from} />}
          </div>
          <p className="auth-tagline">One room. One queue. Everyone votes.</p>
        </>
      )}
    </section>
  )
}

export default AuthScreen
