import { useState } from 'react'
import CreateRoomForm from './CreateRoomForm.jsx'
import JoinRoomForm from './JoinRoomForm.jsx'
import Tabs from './Tabs.jsx'

const modes = [
  { id: 'join', label: 'Join a room' },
  { id: 'host', label: 'Host a room' }
]

const StartCard = () => {
  const [mode, setMode] = useState('join')

  return (
    <div className="start-card glass">
      <Tabs label="Join or host a room" options={modes} value={mode} onChange={setMode} />
      {mode === 'join' ? <JoinRoomForm /> : <CreateRoomForm />}
    </div>
  )
}

export default StartCard
