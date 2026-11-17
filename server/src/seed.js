import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import { connectDatabase } from './config/db.js'
import User from './models/User.js'
import Room from './models/Room.js'
import Song from './models/Song.js'

const demoPassword = 'demo1234'
const demoRoomCode = 'JAMMER'

const demoUsers = [
  { name: 'Demo Host', email: 'host@jamroom.demo' },
  { name: 'Demo Sara', email: 'sara@jamroom.demo' },
  { name: 'Demo Ali', email: 'ali@jamroom.demo' }
]

const demoSongs = [
  { youtubeId: 'dQw4w9WgXcQ', title: 'Rick Astley - Never Gonna Give You Up', addedBy: 1, upvoters: [0, 1, 2], downvoters: [] },
  { youtubeId: '9bZkp7q19f0', title: 'PSY - GANGNAM STYLE', addedBy: 2, upvoters: [0, 2], downvoters: [] },
  { youtubeId: 'kJQP7kiw5Fk', title: 'Luis Fonsi - Despacito ft. Daddy Yankee', addedBy: 1, upvoters: [1], downvoters: [] },
  { youtubeId: 'JGwWNGJdvx8', title: 'Ed Sheeran - Shape of You', addedBy: 0, upvoters: [], downvoters: [] },
  { youtubeId: 'fJ9rUzIMcZQ', title: 'Queen - Bohemian Rhapsody', addedBy: 2, upvoters: [], downvoters: [1] }
]

const removeOldDemoData = async () => {
  const emails = demoUsers.map((user) => user.email)
  const oldUsers = await User.find({ email: { $in: emails } })
  const oldUserIds = oldUsers.map((user) => user._id)
  const oldRooms = await Room.find({ $or: [{ host: { $in: oldUserIds } }, { code: demoRoomCode }] })
  const oldRoomIds = oldRooms.map((room) => room._id)

  await Song.deleteMany({ room: { $in: oldRoomIds } })
  await Room.deleteMany({ _id: { $in: oldRoomIds } })
  await User.deleteMany({ _id: { $in: oldUserIds } })
}

const createUsers = async () => {
  const passwordHash = await bcrypt.hash(demoPassword, 10)
  return User.create(demoUsers.map((user) => ({ ...user, passwordHash })))
}

const buildVotes = (song, users) => {
  const upvotes = song.upvoters.map((index) => ({ user: users[index]._id, value: 1 }))
  const downvotes = song.downvoters.map((index) => ({ user: users[index]._id, value: -1 }))
  return [...upvotes, ...downvotes]
}

const createSongs = async (room, users) => {
  const startTime = Date.now()
  for (let i = 0; i < demoSongs.length; i++) {
    const song = demoSongs[i]
    await Song.create({
      room: room._id,
      youtubeId: song.youtubeId,
      title: song.title,
      thumbnail: `https://i.ytimg.com/vi/${song.youtubeId}/hqdefault.jpg`,
      addedBy: users[song.addedBy]._id,
      votes: buildVotes(song, users),
      score: song.upvoters.length - song.downvoters.length,
      createdAt: new Date(startTime + i * 1000)
    })
  }
}

const seed = async () => {
  await connectDatabase()
  await removeOldDemoData()
  const users = await createUsers()
  const room = await Room.create({ code: demoRoomCode, name: 'Demo Party', host: users[0]._id })
  await createSongs(room, users)
  await mongoose.disconnect()

  console.log('Demo data created')
  console.log(`Room code: ${demoRoomCode}`)
  console.log(`Password for every demo account: ${demoPassword}`)
  demoUsers.forEach((user) => console.log(`  ${user.name}: ${user.email}`))
}

seed().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
