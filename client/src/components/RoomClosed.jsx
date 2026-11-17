import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'

const RoomClosed = () => {
  return (
    <section className="narrow state">
      <Icon name="door" size={36} />
      <h2>This room has been closed</h2>
      <p className="muted">The host ended the session.</p>
      <Link to="/dashboard" className="button">Back to dashboard</Link>
    </section>
  )
}

export default RoomClosed
