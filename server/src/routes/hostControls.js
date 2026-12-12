import { Router } from 'express'
import Room from '../models/Room.js'
import Song from '../models/Song.js'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { loadRoom, requireHost, isHost } from '../middleware/room.js'
import { toPublicRoom, sendQueueUpdate } from '../services/roomState.js'
import { emitToRoom, sendActivity, removeFromRoom } from '../socket.js'
import { HttpError } from '../utils/HttpError.js'

const router = Router()

router.use(requireAuth)

const readLocked = (value) => {
  if (typeof value !== 'boolean') {
    throw new HttpError(400, 'Locked must be true or false')
  }
  return value
}

const readSongLimit = (value) => {
  if (!Number.isInteger(value) || value < 0 || value > 20) {
    throw new HttpError(400, 'Songs per guest must be a whole number from 0 to 20')
  }
  return value
}

const readSettings = (body) => {
  const changes = {}
  if (body.locked !== undefined) {
    changes.locked = readLocked(body.locked)
  }
  if (body.maxSongsPerGuest !== undefined) {
    changes.maxSongsPerGuest = readSongLimit(body.maxSongsPerGuest)
  }
  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, 'Send locked or maxSongsPerGuest to change')
  }
  return changes
}

const describeLimit = (limit) => {
  if (limit === 0) {
    return 'The host removed the song limit'
  }
  return `The host set a limit of ${limit} ${limit === 1 ? 'song' : 'songs'} per guest`
}

const announceChanges = (room, user, changes) => {
  if (changes.locked !== undefined) {
    const text = changes.locked ? 'The host locked the queue' : 'The host unlocked the queue'
    sendActivity(room.code, user, text, 'settings')
  }
  if (changes.maxSongsPerGuest !== undefined) {
    sendActivity(room.code, user, describeLimit(changes.maxSongsPerGuest), 'settings')
  }
}

router.patch('/:code', loadRoom, requireHost, async (req, res) => {
  const changes = readSettings(req.body || {})
  await Room.updateOne({ _id: req.room._id }, { $set: changes })
  const room = await Room.findById(req.room._id).populate('host', 'name')

  emitToRoom(room.code, 'room-settings', {
    locked: room.locked,
    maxSongsPerGuest: room.maxSongsPerGuest
  })
  announceChanges(room, req.user, changes)
  res.json({ room: toPublicRoom(room, req.user) })
})

router.delete('/:code/members/:userId', loadRoom, requireHost, async (req, res) => {
  const person = await User.findById(req.params.userId)
  if (!person) {
    throw new HttpError(404, 'That person was not found')
  }
  if (isHost(req.room, person)) {
    throw new HttpError(400, 'You cannot remove yourself from your own room')
  }

  await Room.updateOne(
    { _id: req.room._id },
    { $addToSet: { banned: person._id }, $pull: { members: person._id } }
  )
  await Song.deleteMany({ room: req.room._id, addedBy: person._id, status: 'queued' })
  await Song.updateMany(
    { room: req.room._id, status: { $in: ['queued', 'playing'] } },
    [
      { $set: { votes: { $filter: { input: '$votes', cond: { $ne: ['$$this.user', person._id] } } } } },
      { $set: { skipVotes: { $filter: { input: '$skipVotes', cond: { $ne: ['$$this', person._id] } } } } },
      { $set: { score: { $sum: '$votes.value' } } }
    ],
    { updatePipeline: true }
  )
  await removeFromRoom(req.room.code, String(person._id))

  sendActivity(req.room.code, req.user, `The host removed ${person.name} from the room`, 'removed')
  res.json({ queue: await sendQueueUpdate(req.room) })
})

export default router
