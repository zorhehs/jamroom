import { useLocation } from 'react-router-dom'

const signInPaths = ['/', '/login', '/register']

const Backdrop = () => {
  const { pathname } = useLocation()
  const strong = signInPaths.includes(pathname)

  if (pathname.startsWith('/room/')) {
    return null
  }

  return (
    <div className={strong ? 'glow' : 'glow glow-soft'} aria-hidden="true">
      <span className="glow-sun" />
      <span className="beam beam-1" />
      <span className="beam beam-2" />
      <span className="beam beam-3" />
      <span className="beam beam-4" />
      <span className="beam beam-5" />
      <span className="beam beam-6" />
    </div>
  )
}

export default Backdrop
