import { useEffect, useState } from 'react'
import { request } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from '../components/Icon.jsx'
import Loading from '../components/Loading.jsx'
import RingSlot from '../components/RingSlot.jsx'
import RoomList from '../components/RoomList.jsx'
import StartCard from '../components/StartCard.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'

const Dashboard = () => {
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [joinedRooms, setJoinedRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  usePageTitle('Your rooms')

  const loadRooms = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await request('/rooms')
      setRooms(data.rooms)
      setJoinedRooms(data.joinedRooms)
    } catch (err) {
      setLoadError(err.message)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadRooms()
  }, [])

  return (
    <section className="dash">
      <div className="dash-intro">
        <div className="dash-hello">
          <h1 className="dash-title">Hi, {user.name.split(' ')[0]}</h1>
          <p className="dash-sub">Join a friend's room or start your own.</p>
        </div>
        <RingSlot strength={0.6} />
        <StartCard />
      </div>

      <div className="dash-rooms">
        {loading && <Loading text="Loading rooms" />}
        {loadError && (
          <div className="glass state">
            <p className="error" role="alert">{loadError}</p>
            <button className="button" onClick={loadRooms}>
              <Icon name="arrow" size={16} />
              Try again
            </button>
          </div>
        )}
        {!loading && !loadError && (
          <>
            <RoomList title="Your rooms" rooms={rooms} emptyText="Rooms you host will show up here." />
            <RoomList title="Rooms you've joined" rooms={joinedRooms} emptyText="Rooms you join with a code or link will show up here." />
          </>
        )}
      </div>
    </section>
  )
}

export default Dashboard
