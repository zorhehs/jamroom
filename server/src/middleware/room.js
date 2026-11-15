import Room from '../models/Room.js'
import { HttpError } from '../utils/HttpError.js'

export const loadRoom = async (req, res, next) => {
  const code = String(req.params.code).toUpperCase()
  const room = await Room.findOne({ code }).populate('host', 'name')
  if (!room) {
    throw new HttpError(404, 'No room found with that code')
  }
  req.room = room
  next()
}

export const isHost = (room, user) => {
  const hostId = room.host._id || room.host
  return hostId.equals(user._id)
}

export const requireHost = (req, res, next) => {
  if (!isHost(req.room, req.user)) {
    throw new HttpError(403, 'Only the host can do this')
  }
  next()
}
