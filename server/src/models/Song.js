import mongoose from 'mongoose'

const voteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    value: { type: Number, enum: [1, -1], required: true }
  },
  { _id: false }
)

const songSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  youtubeId: { type: String, required: true },
  title: { type: String, required: true },
  thumbnail: { type: String, required: true },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  votes: [voteSchema],
  skipVotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  score: { type: Number, default: 0 },
  status: { type: String, enum: ['queued', 'playing', 'played'], default: 'queued' },
  playedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
})

export default mongoose.model('Song', songSchema)
