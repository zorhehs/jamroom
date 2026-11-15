import { Link } from 'react-router-dom'

const RoomClosed = () => {
  return (
    <section className="stack center">
      <h2>This room has been closed</h2>
      <p className="muted">The host ended the session.</p>
      <Link to="/dashboard" className="button">Back to dashboard</Link>
    </section>
  )
}

export default RoomClosed
