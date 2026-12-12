import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import PasswordInput from './PasswordInput.jsx'

const RegisterForm = ({ from }) => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register(name, email, password)
      navigate(from || '/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Your name
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Sara" autoComplete="name" required />
      </label>
      <label>
        Email
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required />
      </label>
      <label>
        Password
        <PasswordInput
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={6}
          required
          aria-describedby="password-hint"
          aria-invalid={Boolean(error)}
        />
        <small id="password-hint" className="field-hint">At least 6 characters</small>
      </label>
      <button className="button button-primary form-submit" disabled={submitting}>
        {submitting ? 'Creating account...' : 'Create account →'}
      </button>
    </form>
  )
}

export default RegisterForm
