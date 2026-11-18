import Song from '../models/Song.js'
import { isHost } from '../middleware/room.js'
import { emitToRoom } from '../socket.js'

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
    votes: song.votes.map((vote) => ({ user: vote.user, value: vote.value })),
    score: song.score,
    status: song.status
  }
}

export const getQueue = async (roomId) => {
  const songs = await Song.find({ room: roomId, status: 'queued' }).sort(queueOrder).populate('addedBy', 'name')
  return songs.map(toPublicSong)
}

export const getCurrentSong = async (room) => {
  if (!room.currentSong) {
    return null
  }
  const song = await Song.findById(room.currentSong).populate('addedBy', 'name')
  return song ? toPublicSong(song) : null
}

export const getHistory = async (roomId) => {
  const songs = await Song.find({ room: roomId, status: 'played' }).sort({ playedAt: -1 }).limit(10).populate('addedBy', 'name')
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
