import { Router } from 'express'
import Room from '../models/Room.js'
import Song from '../models/Song.js'
import { requireAuth } from '../middleware/auth.js'
import { isHost, checkNotBanned } from '../middleware/room.js'
import { sendQueueUpdate } from '../services/roomState.js'
import { sendActivity } from '../socket.js'
import { setVote } from '../services/votes.js'
import { HttpError } from '../utils/HttpError.js'

const router = Router()

router.use(requireAuth)

const loadSong = async (req, res, next) => {
  const song = await Song.findById(req.params.id)
  if (!song) {
    throw new HttpError(404, 'Song not found')
  }
  req.song = song
  req.room = await Room.findById(song.room)
  checkNotBanned(req.room, req.user)
  next()
}

const checkQueued = (song) => {
  if (song.status !== 'queued') {
    throw new HttpError(400, 'You can only vote on songs in the queue')
  }
}

router.post('/:id/vote', loadSong, async (req, res) => {
  const body = req.body || {}
  const song = req.song
  if (body.value !== 1 && body.value !== -1) {
    throw new HttpError(400, 'Vote must be 1 or -1')
  }
  checkQueued(song)

  const previousVote = song.votes.find((vote) => vote.user.equals(req.user._id))
  await setVote(song._id, req.user._id, body.value)

  const isNewUpvote = body.value === 1 && (!previousVote || previousVote.value !== 1)
  if (isNewUpvote) {
    sendActivity(req.room.code, req.user, `${req.user.name} upvoted ${song.title}`, 'upvoted')
  }
  res.json({ queue: await sendQueueUpdate(req.room) })
})

router.delete('/:id/vote', loadSong, async (req, res) => {
  checkQueued(req.song)
  await setVote(req.song._id, req.user._id, 0)
  res.json({ queue: await sendQueueUpdate(req.room) })
})

router.delete('/:id', loadSong, async (req, res) => {
  const song = req.song
  const addedByUser = song.addedBy.equals(req.user._id)
  if (!addedByUser && !isHost(req.room, req.user)) {
    throw new HttpError(403, 'Only the host or the person who added this song can remove it')
  }
  if (song.status !== 'queued') {
    throw new HttpError(400, 'Only songs in the queue can be removed')
  }

  await song.deleteOne()
  if (!addedByUser) {
    sendActivity(req.room.code, req.user, `${req.user.name} removed ${song.title}`, 'removed')
  }
  res.json({ queue: await sendQueueUpdate(req.room) })
})

export default router
