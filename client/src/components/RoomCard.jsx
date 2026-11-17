import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'

const RoomCard = ({ room }) => {
  return (
    <li>
      <Link to={`/room/${room.code}`} className="room-card">
        <span className="room-card-icon">
          <Icon name="music" size={20} />
        </span>
        <span className="room-card-text">
          <span className="room-card-name">{room.name}</span>
          <span className="muted small">{room.isHost ? 'You are the host' : `Hosted by ${room.host.name}`}</span>
        </span>
        <span className="code">{room.code}</span>
        <Icon name="arrow" size={18} />
      </Link>
    </li>
  )
}

export default RoomCard
