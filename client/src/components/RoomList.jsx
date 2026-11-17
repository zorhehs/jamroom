import RoomCard from './RoomCard.jsx'

const RoomList = ({ title, rooms, emptyText }) => {
  return (
    <section className="card">
      <div className="section-head">
        <h3>{title}</h3>
        <span className="count">{rooms.length}</span>
      </div>
      {rooms.length === 0 && <p className="muted">{emptyText}</p>}
      <ul className="room-list">
        {rooms.map((room) => (
          <RoomCard key={room.code} room={room} />
        ))}
      </ul>
    </section>
  )
}

export default RoomList
