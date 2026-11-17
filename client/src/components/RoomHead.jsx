import LiveBadge from './LiveBadge.jsx'

const RoomHead = ({ room, live, subtitle }) => {
  return (
    <div className="room-head">
      <p className="label">{subtitle}</p>
      <h2>{room.name}</h2>
      <p className="muted">
        Hosted by {room.isHost ? 'you' : room.host.name}
        <LiveBadge live={live} />
      </p>
    </div>
  )
}

export default RoomHead
