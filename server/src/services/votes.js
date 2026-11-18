import Song from '../models/Song.js'

const votesFromOthers = (userId) => {
  return { $filter: { input: '$votes', cond: { $ne: ['$$this.user', userId] } } }
}

export const setVote = async (songId, userId, value) => {
  const myVote = value === 0 ? [] : [{ user: userId, value }]
  await Song.updateOne(
    { _id: songId },
    [
      { $set: { votes: { $concatArrays: [votesFromOthers(userId), myVote] } } },
      { $set: { score: { $sum: '$votes.value' } } }
    ],
    { updatePipeline: true }
  )
}
