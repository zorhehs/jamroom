import { useAuth } from '../context/AuthContext.jsx'

const Dashboard = () => {
  const { user } = useAuth()

  return (
    <section>
      <h2>Hi, {user.name}</h2>
      <div className="card">
        <p className="muted">You have no rooms yet. Rooms arrive in the next phase.</p>
      </div>
    </section>
  )
}

export default Dashboard
