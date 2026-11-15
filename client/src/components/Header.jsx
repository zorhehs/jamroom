import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const Header = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="header">
      <Link to={user ? '/dashboard' : '/'} className="logo">JamRoom</Link>
      {user && (
        <div className="header-user">
          <span className="muted">{user.name}</span>
          <button className="button button-ghost" onClick={handleLogout}>Log out</button>
        </div>
      )}
    </header>
  )
}

export default Header
