import { Routes, Route } from 'react-router-dom'
import { SceneProvider } from './context/SceneContext.jsx'
import Scene from './components/Scene.jsx'
import Header from './components/Header.jsx'
import ServerStatus from './components/ServerStatus.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import Register from './pages/Register.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Room from './pages/Room.jsx'
import HostPlayer from './pages/HostPlayer.jsx'
import NotFound from './pages/NotFound.jsx'

const App = () => {
  return (
    <SceneProvider>
      <ScrollToTop />
      <Scene />
      <Header />
      <ServerStatus />
      <main className="page" id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/room/:code" element={<ProtectedRoute><Room /></ProtectedRoute>} />
          <Route path="/room/:code/host" element={<ProtectedRoute><HostPlayer /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </SceneProvider>
  )
}

export default App
