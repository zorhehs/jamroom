const readRoomCode = (from) => {
  if (!from || !from.startsWith('/room/')) {
    return null
  }
  return from.split('/')[2].toUpperCase()
}

const AuthHint = ({ from, action }) => {
  const code = readRoomCode(from)
  if (!code) {
    return null
  }
  return (
    <p className="notice">
      {action} to join room <span className="code">{code}</span>
    </p>
  )
}

export default AuthHint
