import { Server } from 'socket.io'
import Room from './models/Room.js'
import { findUserByToken } from './middleware/auth.js'

let io = null

const checkToken = async (socket, next) => {
  const user = await findUserByToken(socket.handshake.auth.token)
  if (!user) {
    return next(new Error('Please log in first'))
  }
  socket.user = user
  next()
}

const joinRoom = async (socket, code) => {
  const roomCode = String(code).toUpperCase()
  const roomExists = await Room.exists({ code: roomCode })
  if (roomExists) {
    socket.join(roomCode)
  }
}

export const setupSocket = (server) => {
  io = new Server(server, { cors: { origin: process.env.CLIENT_URL } })
  io.use(checkToken)
  io.on('connection', (socket) => {
    socket.on('join-room', (code) => joinRoom(socket, code))
  })
}

export const emitToRoom = (code, event, data) => {
  if (io) {
    io.to(code).emit(event, data)
  }
}
