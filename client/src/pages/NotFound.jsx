import { Link } from 'react-router-dom'

const NotFound = () => {
  return (
    <section className="narrow state">
      <h2>Page not found</h2>
      <p className="muted">That link does not lead anywhere.</p>
      <Link to="/" className="button">Back to start</Link>
    </section>
  )
}

export default NotFound
