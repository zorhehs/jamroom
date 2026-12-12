import { useState } from 'react'

const PasswordInput = (props) => {
  const [shown, setShown] = useState(false)

  return (
    <span className="password-field">
      <input {...props} type={shown ? 'text' : 'password'} aria-label="Password" />
      <button type="button" className="password-toggle" aria-pressed={shown} onClick={() => setShown(!shown)}>
        {shown ? 'Hide' : 'Show'}
      </button>
    </span>
  )
}

export default PasswordInput
