import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from './Icon.jsx'

const Header = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="header">
      <Link to={user ? '/dashboard' : '/'} className="logo">
        <span className="logo-mark"><Icon name="music" size={18} /></span>
        JamRoom
      </Link>
      {user && (
        <div className="header-user">
          <span className="avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
          <span className="header-name">{user.name}</span>
          <button className="button button-ghost" onClick={handleLogout} aria-label="Log out">
            <Icon name="logout" size={18} />
            <span className="hide-small">Log out</span>
          </button>
        </div>
      )}
    </header>
  )
}

export default Header
