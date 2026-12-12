import LiveBadge from './LiveBadge.jsx'
import People from './People.jsx'

const RoomHead = ({ room, live, people, subtitle, onRemovePerson }) => {
  return (
    <div className="room-head">
      {subtitle && <p className="label">{subtitle}</p>}
      <h1>{room.name}</h1>
      <div className="room-meta">
        <span>Hosted by {room.isHost ? 'you' : room.host.name}</span>
        {!live && <LiveBadge live={live} />}
        <People people={people} hostId={String(room.host.id)} onRemove={room.isHost ? onRemovePerson : null} />
      </div>
    </div>
  )
}

export default RoomHead
