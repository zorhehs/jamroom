import mongoose from 'mongoose'

const roomSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  currentSong: { type: mongoose.Schema.Types.ObjectId, ref: 'Song', default: null },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  banned: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  locked: { type: Boolean, default: false },
  maxSongsPerGuest: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
})

export default mongoose.model('Room', roomSchema)
