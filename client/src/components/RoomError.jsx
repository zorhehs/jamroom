import { Link } from 'react-router-dom'

const RoomError = ({ message }) => {
  return (
    <section className="narrow state">
      <h2>Can't open this room</h2>
      <p className="error" role="alert">{message}</p>
      <Link to="/dashboard" className="button">Back to dashboard</Link>
    </section>
  )
}

export default RoomError
