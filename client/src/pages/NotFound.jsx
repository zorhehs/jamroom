import { Link } from 'react-router-dom'

const NotFound = () => {
  return (
    <section className="center">
      <h2>Page not found</h2>
      <Link to="/" className="button">Back to start</Link>
    </section>
  )
}

export default NotFound
