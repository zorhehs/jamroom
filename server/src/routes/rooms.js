import { Router } from 'express'
import Room from '../models/Room.js'
import { requireAuth } from '../middleware/auth.js'
import { loadRoom, requireHost, isHost } from '../middleware/room.js'
import { HttpError } from '../utils/HttpError.js'
import { createRoomCode } from '../utils/roomCode.js'

const router = Router()

router.use(requireAuth)

const toPublicRoom = (room, user) => {
  return {
    code: room.code,
    name: room.name,
    host: { id: room.host._id, name: room.host.name },
    isHost: isHost(room, user),
    createdAt: room.createdAt
  }
}

const createUniqueCode = async () => {
  let code = createRoomCode()
  while (await Room.exists({ code })) {
    code = createRoomCode()
  }
  return code
}

router.get('/', async (req, res) => {
  const rooms = await Room.find({ host: req.user._id }).sort({ createdAt: -1 }).populate('host', 'name')
  res.json({ rooms: rooms.map((room) => toPublicRoom(room, req.user)) })
})

router.post('/', async (req, res) => {
  const body = req.body || {}
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (name.length < 2 || name.length > 40) {
    throw new HttpError(400, 'Room name must be 2 to 40 characters')
  }

  const code = await createUniqueCode()
  const room = await Room.create({ code, name, host: req.user._id })
  await room.populate('host', 'name')
  res.status(201).json({ room: toPublicRoom(room, req.user) })
})

router.get('/:code', loadRoom, (req, res) => {
  res.json({ room: toPublicRoom(req.room, req.user) })
})

router.delete('/:code', loadRoom, requireHost, async (req, res) => {
  await req.room.deleteOne()
  res.json({ message: 'Room closed' })
})

export default router
