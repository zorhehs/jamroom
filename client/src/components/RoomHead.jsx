import LiveBadge from './LiveBadge.jsx'
import People from './People.jsx'

const RoomHead = ({ room, live, people, subtitle }) => {
  return (
    <div className="room-head">
      <p className="label">{subtitle}</p>
      <h2>{room.name}</h2>
      <p className="muted">
        Hosted by {room.isHost ? 'you' : room.host.name}
        <LiveBadge live={live} />
      </p>
      <People people={people} hostId={String(room.host.id)} />
    </div>
  )
}

export default RoomHead
