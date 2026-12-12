import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from './Icon.jsx'

const authPaths = ['/', '/login', '/register']

const Header = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const lastYRef = useRef(0)

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY
      setScrolled(y > 4)
      if (Math.abs(y - lastYRef.current) < 6) {
        return
      }
      setHidden(y > lastYRef.current && y > 80)
      lastYRef.current = y
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const classes = ['header', scrolled ? 'header-scrolled' : '', hidden ? 'header-away' : ''].join(' ').trim()
  const quiet = !user && authPaths.includes(pathname)

  return (
    <header className={classes}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Link to={user ? '/dashboard' : '/'} className="logo">
        <span className="logo-mark"><Icon name="music" size={18} /></span>
        <span className={quiet ? 'visually-hidden' : undefined}>JamRoom</span>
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
