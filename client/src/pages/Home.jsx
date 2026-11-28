import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AuthScreen from '../components/AuthScreen.jsx'
import Loading from '../components/Loading.jsx'

const Home = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return <Loading text="Loading..." />
  }
  if (user) {
    return <Navigate to="/dashboard" replace />
  }
  return <AuthScreen initialMode="register" />
}

export default Home
