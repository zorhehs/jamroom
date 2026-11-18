import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'

const RoomRemoved = () => {
  return (
    <section className="narrow state">
      <Icon name="userx" size={36} />
      <h2>You were removed from this room</h2>
      <p className="muted">The host removed you, so you can't add songs or vote here.</p>
      <Link to="/dashboard" className="button">Back to dashboard</Link>
    </section>
  )
}

export default RoomRemoved
