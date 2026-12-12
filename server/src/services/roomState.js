import Room from '../models/Room.js'
import Song from '../models/Song.js'
import { withRoomLock } from '../utils/roomLock.js'
import { isHost } from '../middleware/room.js'
import { emitToRoom, sendActivity, clearPlayback, countPeople } from '../socket.js'

const queueOrder = { score: -1, createdAt: 1 }

export const toPublicRoom = (room, user) => {
  return {
    code: room.code,
    name: room.name,
    host: { id: room.host._id, name: room.host.name },
    isHost: isHost(room, user),
    locked: room.locked,
    maxSongsPerGuest: room.maxSongsPerGuest,
    createdAt: room.createdAt
  }
}

export const toPublicSong = (song) => {
  return {
    id: song._id,
    youtubeId: song.youtubeId,
    title: song.title,
    thumbnail: song.thumbnail,
    addedBy: { id: song.addedBy._id, name: song.addedBy.name },
    votes: song.votes
      .filter((vote) => vote.user)
      .map((vote) => ({ user: String(vote.user._id), name: vote.user.name, value: vote.value })),
    skipVotes: song.skipVotes.map(String),
    score: song.score,
    status: song.status
  }
}

const withNames = (query) => {
  return query.populate('addedBy', 'name').populate('votes.user', 'name')
}

export const getQueue = async (roomId) => {
  const songs = await withNames(Song.find({ room: roomId, status: 'queued' }).sort(queueOrder))
  return songs.map(toPublicSong)
}

export const getCurrentSong = async (room) => {
  if (!room.currentSong) {
    return null
  }
  const song = await withNames(Song.findById(room.currentSong))
  return song ? toPublicSong(song) : null
}

export const getHistory = async (roomId) => {
  const songs = await withNames(Song.find({ room: roomId, status: 'played' }).sort({ playedAt: -1 }).limit(10))
  return songs.map(toPublicSong)
}

export const findTopQueuedSong = (roomId) => {
  return Song.findOne({ room: roomId, status: 'queued' }).sort(queueOrder)
}

export const sendQueueUpdate = async (room) => {
  const queue = await getQueue(room._id)
  emitToRoom(room.code, 'queue-updated', { queue })
  return queue
}

export const sendNowPlaying = async (room) => {
  const currentSong = await getCurrentSong(room)
  const history = await getHistory(room._id)
  emitToRoom(room.code, 'now-playing', { currentSong, history })
  return { currentSong, history }
}

export const skipVotesNeeded = async (code) => {
  const people = await countPeople(code)
  return Math.max(1, Math.ceil(people / 2))
}

const sameSong = (a, b) => String(a || '') === String(b || '')

const sendFullState = async (room) => {
  const queue = await sendQueueUpdate(room)
  const { currentSong, history } = await sendNowPlaying(room)
  return { queue, currentSong, history }
}

export const playNextSong = (room, user, expectedSongId) => {
  return withRoomLock(String(room._id), async () => {
    const fresh = await Room.findById(room._id)
    if (!fresh) {
      return { queue: [], currentSong: null, history: [] }
    }
    if (!sameSong(fresh.currentSong, expectedSongId)) {
      return sendFullState(fresh)
    }
    if (fresh.currentSong) {
      await Song.updateOne({ _id: fresh.currentSong }, { status: 'played', playedAt: new Date() })
    }

    const nextSong = await findTopQueuedSong(fresh._id)
    if (nextSong) {
      nextSong.status = 'playing'
      await nextSong.save()
    }
    fresh.currentSong = nextSong ? nextSong._id : null
    await fresh.save()
    clearPlayback(fresh.code)
    if (nextSong) {
      sendActivity(fresh.code, user, `Now playing: ${nextSong.title}`, 'playing')
    }
    return sendFullState(fresh)
  })
}
