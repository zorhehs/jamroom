import { Server } from 'socket.io'
import Room from './models/Room.js'
import { findUserByToken } from './middleware/auth.js'
import { allowedOrigins } from './config/origins.js'

let io = null
const lastPlayback = new Map()
const hostPlayers = new Map()
let peopleChangedHandler = null

export const onPeopleChanged = (handler) => {
  peopleChangedHandler = handler
}

const peopleChanged = async (code) => {
  await sendPresence(code)
  if (peopleChangedHandler) {
    await peopleChangedHandler(code)
  }
}

export const emitToRoom = (code, event, data) => {
  if (io) {
    io.to(code).emit(event, data)
  }
}

export const sendActivity = (code, user, text, type = 'info') => {
  emitToRoom(code, 'activity', {
    id: `${Date.now()}-${Math.random()}`,
    actorId: String(user.id),
    type,
    text
  })
}

export const clearPlayback = (code) => {
  lastPlayback.delete(code)
}

export const closeRoomSockets = (code) => {
  emitToRoom(code, 'room-closed', {})
  lastPlayback.delete(code)
  hostPlayers.delete(code)
  if (io) {
    io.in(code).socketsLeave(code)
  }
}

const checkToken = async (socket, next) => {
  const user = await findUserByToken(socket.handshake.auth.token)
  if (!user) {
    return next(new Error('Please log in first'))
  }
  socket.data.user = { id: String(user._id), name: user.name }
  next()
}

const listPeople = async (code) => {
  const sockets = await io.in(code).fetchSockets()
  const people = new Map()
  for (const item of sockets) {
    people.set(item.data.user.id, item.data.user)
  }
  return [...people.values()]
}

export const countPeople = async (code) => {
  if (!io) {
    return 0
  }
  const people = await listPeople(code)
  return people.length
}

const sendPresence = async (code) => {
  emitToRoom(code, 'presence', { people: await listPeople(code) })
}

const playbackNow = (playback) => {
  if (!playback.playing) {
    return playback
  }
  const secondsPassed = (Date.now() - playback.savedAt) / 1000
  return { ...playback, position: Math.min(playback.position + secondsPassed, playback.duration) }
}

const joinRoom = async (socket, code) => {
  const roomCode = String(code).toUpperCase()
  const room = await Room.findOne({ code: roomCode })
  if (!room) {
    return
  }
  const user = socket.data.user
  if (room.banned.some((id) => id.equals(user.id))) {
    socket.emit('removed', {})
    return
  }
  const people = await listPeople(roomCode)
  const alreadyHere = people.some((person) => person.id === user.id)

  socket.join(roomCode)
  socket.data.roomCode = roomCode
  socket.data.isHost = room.host.equals(user.id)
  socket.emit('player-status', { live: hostPlayers.has(roomCode) })

  if (!alreadyHere) {
    sendActivity(roomCode, user, `${user.name} joined`, 'joined')
  }
  await peopleChanged(roomCode)
  if (lastPlayback.has(roomCode)) {
    socket.emit('playback', playbackNow(lastPlayback.get(roomCode)))
  }
}

const isPositiveNumber = (value) => {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

const relayPlayback = (socket, data) => {
  const code = socket.data.roomCode
  if (!code || !socket.data.isHost || !data) {
    return
  }
  if (!isPositiveNumber(data.position) || !isPositiveNumber(data.duration) || typeof data.songId !== 'string') {
    return
  }
  const playback = {
    songId: data.songId,
    position: data.position,
    duration: data.duration,
    playing: data.playing === true,
    savedAt: Date.now()
  }
  lastPlayback.set(code, playback)
  if (hostPlayers.get(code) !== socket.id) {
    hostPlayers.set(code, socket.id)
    emitToRoom(code, 'player-status', { live: true })
  }
  socket.to(code).emit('playback', playback)
}

const stopHostPlayer = (socket) => {
  const code = socket.data.roomCode
  if (code && hostPlayers.get(code) === socket.id) {
    hostPlayers.delete(code)
    lastPlayback.delete(code)
    emitToRoom(code, 'player-status', { live: false })
  }
}

const leaveRoom = async (socket) => {
  stopHostPlayer(socket)
  if (socket.data.roomCode) {
    await peopleChanged(socket.data.roomCode)
  }
}

const safely = (task) => {
  return (...args) => {
    task(...args).catch((error) => console.error('Socket error:', error.message))
  }
}

export const setupSocket = (server) => {
  io = new Server(server, { cors: { origin: allowedOrigins() } })
  io.use(checkToken)
  io.on('connection', (socket) => {
    socket.on('join-room', safely((code) => joinRoom(socket, code)))
    socket.on('playback', (data) => relayPlayback(socket, data))
    socket.on('disconnect', safely(() => leaveRoom(socket)))
  })
}

export const removeFromRoom = async (code, userId) => {
  if (!io) {
    return
  }
  const sockets = await io.in(code).fetchSockets()
  for (const item of sockets) {
    if (item.data.user.id === userId) {
      item.emit('removed', {})
      item.leave(code)
    }
  }
  await peopleChanged(code)
}

export const closeSocket = () => {
  return new Promise((resolve) => io.close(resolve))
}
