import { Router } from 'express'
import Room from '../models/Room.js'
import Song from '../models/Song.js'
import { requireAuth } from '../middleware/auth.js'
import { loadRoom, requireHost, isHost } from '../middleware/room.js'
import {
  toPublicRoom,
  getQueue,
  getCurrentSong,
  getHistory,
  findTopQueuedSong,
  sendQueueUpdate,
  sendNowPlaying
} from '../services/roomState.js'
import { emitToRoom, sendActivity, clearPlayback } from '../socket.js'
import { HttpError } from '../utils/HttpError.js'
import { createRoomCode } from '../utils/roomCode.js'
import { parseYoutubeId, fetchVideoInfo } from '../utils/youtube.js'

const router = Router()

router.use(requireAuth)

const createUniqueCode = async () => {
  let code = createRoomCode()
  while (await Room.exists({ code })) {
    code = createRoomCode()
  }
  return code
}

const sendRoomState = async (req, res) => {
  res.json({
    room: toPublicRoom(req.room, req.user),
    queue: await getQueue(req.room._id),
    currentSong: await getCurrentSong(req.room),
    history: await getHistory(req.room._id)
  })
}

router.get('/', async (req, res) => {
  const hosted = await Room.find({ host: req.user._id }).sort({ createdAt: -1 }).populate('host', 'name')
  const joined = await Room.find({ members: req.user._id }).sort({ createdAt: -1 }).limit(10).populate('host', 'name')
  res.json({
    rooms: hosted.map((room) => toPublicRoom(room, req.user)),
    joinedRooms: joined.map((room) => toPublicRoom(room, req.user))
  })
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

router.get('/:code', loadRoom, sendRoomState)

const recordMember = async (req, res, next) => {
  if (!isHost(req.room, req.user)) {
    await Room.updateOne({ _id: req.room._id }, { $addToSet: { members: req.user._id } })
  }
  next()
}

router.post('/:code/join', loadRoom, recordMember, sendRoomState)

router.delete('/:code', loadRoom, requireHost, async (req, res) => {
  await Song.deleteMany({ room: req.room._id })
  await req.room.deleteOne()
  clearPlayback(req.room.code)
  emitToRoom(req.room.code, 'room-closed', {})
  res.json({ message: 'Room closed' })
})

const songWord = (count) => (count === 1 ? 'song' : 'songs')

const checkCanAdd = async (room, user) => {
  if (isHost(room, user)) {
    return
  }
  if (room.locked) {
    throw new HttpError(403, 'The host has locked the queue, so new songs can\'t be added right now')
  }
  const limit = room.maxSongsPerGuest
  if (limit > 0) {
    const count = await Song.countDocuments({ room: room._id, addedBy: user._id, status: 'queued' })
    if (count >= limit) {
      throw new HttpError(403, `You can have at most ${limit} ${songWord(limit)} in the queue at once. Wait for one of yours to play`)
    }
  }
}

router.post('/:code/songs', loadRoom, async (req, res) => {
  const body = req.body || {}
  const youtubeId = parseYoutubeId(body.url)
  if (!youtubeId) {
    throw new HttpError(400, 'Please paste a valid YouTube link')
  }
  await checkCanAdd(req.room, req.user)

  const duplicate = await Song.exists({
    room: req.room._id,
    youtubeId,
    status: { $in: ['queued', 'playing'] }
  })
  if (duplicate) {
    throw new HttpError(409, 'This song is already in the room')
  }

  const info = await fetchVideoInfo(youtubeId)
  await Song.create({
    room: req.room._id,
    youtubeId,
    title: info.title,
    thumbnail: info.thumbnail,
    addedBy: req.user._id
  })
  sendActivity(req.room.code, req.user, `${req.user.name} added ${info.title}`, 'added')
  res.status(201).json({ queue: await sendQueueUpdate(req.room) })
})

router.post('/:code/next', loadRoom, requireHost, async (req, res) => {
  const room = req.room
  if (room.currentSong) {
    await Song.updateOne({ _id: room.currentSong }, { status: 'played', playedAt: new Date() })
  }

  const nextSong = await findTopQueuedSong(room._id)
  if (nextSong) {
    nextSong.status = 'playing'
    await nextSong.save()
  }
  room.currentSong = nextSong ? nextSong._id : null
  await room.save()
  clearPlayback(room.code)
  if (nextSong) {
    sendActivity(room.code, req.user, `Now playing: ${nextSong.title}`, 'playing')
  }

  const queue = await sendQueueUpdate(room)
  const { currentSong, history } = await sendNowPlaying(room)
  res.json({ queue, currentSong, history })
})

export default router
