import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/usePageTitle.js'
import RingSlot from '../components/RingSlot.jsx'

const NotFound = () => {
  usePageTitle('Page not found')
  return (
    <section className="not-found">
      <RingSlot strength={0.7} />
      <div className="state">
        <h1>Page not found</h1>
        <p className="muted">That link does not lead anywhere.</p>
        <Link to="/" className="button">Back to start</Link>
      </div>
    </section>
  )
}

export default NotFound
