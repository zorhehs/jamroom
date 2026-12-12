import Room from '../models/Room.js'
import Song from '../models/Song.js'
import { emitToRoom, sendActivity } from '../socket.js'
import { playNextSong, skipVotesNeeded } from './roomState.js'
import { HttpError } from '../utils/HttpError.js'

export const findPlayingSong = async (room) => {
  const song = room.currentSong ? await Song.findById(room.currentSong) : null
  if (!song || song.status !== 'playing') {
    throw new HttpError(400, 'Nothing is playing right now')
  }
  return song
}

export const addSkipVote = async (song, user) => {
  if (song.skipVotes.some((id) => id.equals(user._id))) {
    throw new HttpError(409, 'You already voted to skip this song')
  }
  const updated = await Song.findOneAndUpdate(
    { _id: song._id, status: 'playing' },
    { $addToSet: { skipVotes: user._id } },
    { returnDocument: 'after' }
  )
  if (!updated) {
    throw new HttpError(400, 'Nothing is playing right now')
  }
  return updated.skipVotes.map(String)
}

const claimSkip = (song) => {
  return Song.findOneAndUpdate({ _id: song._id, status: 'playing' }, { status: 'played', playedAt: new Date() })
}

export const skipIfEnoughVotes = async (room, song, votes, user) => {
  const needed = await skipVotesNeeded(room.code)
  emitToRoom(room.code, 'skip-votes', { songId: String(song._id), votes, needed })
  if (votes.length < needed || !(await claimSkip(song))) {
    return { skipped: false, votes, needed }
  }
  sendActivity(room.code, user, `The room voted to skip ${song.title}`, 'skip')
  const state = await playNextSong(room, user, song._id)
  return { skipped: true, votes, needed, ...state }
}

export const recheckSkipVotes = async (code) => {
  const room = await Room.findOne({ code }).populate('host', 'name')
  if (!room || !room.currentSong) {
    return
  }
  const song = await Song.findById(room.currentSong)
  if (!song || song.status !== 'playing' || song.skipVotes.length === 0) {
    return
  }
  await skipIfEnoughVotes(room, song, song.skipVotes.map(String), room.host)
}
