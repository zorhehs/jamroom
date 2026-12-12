import request from 'supertest'
import app from '../src/app.js'
import {
  startDatabase,
  stopDatabase,
  clearDatabase,
  useFakeYoutube,
  registerUser,
  createRoom,
  addSong,
  voteOnSong
} from './helpers.js'

let host
let guest
let room

const changeSettings = (token, settings) => {
  return request(app).patch(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${token}`).send(settings)
}

const removePerson = (token, userId) => {
  return request(app).delete(`/api/rooms/${room.code}/members/${userId}`).set('Authorization', `Bearer ${token}`)
}

const playNext = () => {
  return request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)
}

beforeAll(async () => {
  await startDatabase()
  useFakeYoutube()
})
afterAll(stopDatabase)
beforeEach(async () => {
  await clearDatabase()
  host = await registerUser('Host')
  guest = await registerUser('Guest')
  room = await createRoom(host.token)
})

describe('room settings', () => {
  test('a new room is unlocked with no song limit', () => {
    expect(room.locked).toBe(false)
    expect(room.maxSongsPerGuest).toBe(0)
  })

  test('the host can change the settings', async () => {
    const response = await changeSettings(host.token, { locked: true, maxSongsPerGuest: 3 })

    expect(response.status).toBe(200)
    expect(response.body.room).toMatchObject({ locked: true, maxSongsPerGuest: 3 })
  })

  test('a guest cannot change the settings', async () => {
    const response = await changeSettings(guest.token, { locked: true })

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('Only the host can do this')
  })

  test('invalid settings are rejected', async () => {
    expect((await changeSettings(host.token, { locked: 'yes' })).status).toBe(400)
    expect((await changeSettings(host.token, { maxSongsPerGuest: -1 })).status).toBe(400)
    expect((await changeSettings(host.token, { maxSongsPerGuest: 1.5 })).status).toBe(400)
    expect((await changeSettings(host.token, { maxSongsPerGuest: 50 })).status).toBe(400)
    expect((await changeSettings(host.token, {})).status).toBe(400)
  })
})

describe('locking the queue', () => {
  test('a guest cannot add songs while the queue is locked', async () => {
    await changeSettings(host.token, { locked: true })
    const response = await addSong(guest.token, room.code, 'aaaaaaaaaaa')

    expect(response.status).toBe(403)
    expect(response.body.error).toMatch(/locked the queue/)
  })

  test('the host can still add songs while the queue is locked', async () => {
    await changeSettings(host.token, { locked: true })
    const response = await addSong(host.token, room.code, 'aaaaaaaaaaa')

    expect(response.status).toBe(201)
  })

  test('guests can vote while the queue is locked', async () => {
    const added = await addSong(host.token, room.code, 'aaaaaaaaaaa')
    await changeSettings(host.token, { locked: true })
    const response = await voteOnSong(guest.token, added.body.queue[0].id, 1)

    expect(response.status).toBe(200)
  })

  test('guests can add songs again after unlocking', async () => {
    await changeSettings(host.token, { locked: true })
    await changeSettings(host.token, { locked: false })
    const response = await addSong(guest.token, room.code, 'aaaaaaaaaaa')

    expect(response.status).toBe(201)
  })
})

describe('songs per guest', () => {
  test('a guest cannot go over the limit', async () => {
    await changeSettings(host.token, { maxSongsPerGuest: 2 })
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    await addSong(guest.token, room.code, 'bbbbbbbbbbb')
    const response = await addSong(guest.token, room.code, 'ccccccccccc')

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('You can have at most 2 songs in the queue at once. Wait for one of yours to play')
  })

  test('a guest can add again once one of their songs has played', async () => {
    await changeSettings(host.token, { maxSongsPerGuest: 1 })
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    await playNext()
    const response = await addSong(guest.token, room.code, 'bbbbbbbbbbb')

    expect(response.status).toBe(201)
  })

  test('the host is not limited', async () => {
    await changeSettings(host.token, { maxSongsPerGuest: 1 })
    await addSong(host.token, room.code, 'aaaaaaaaaaa')
    const response = await addSong(host.token, room.code, 'bbbbbbbbbbb')

    expect(response.status).toBe(201)
  })
})

describe('removing a guest', () => {
  test('the host can remove a guest and their queued songs go too', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    await addSong(host.token, room.code, 'bbbbbbbbbbb')
    const response = await removePerson(host.token, guest.user.id)

    expect(response.status).toBe(200)
    expect(response.body.queue.map((song) => song.youtubeId)).toEqual(['bbbbbbbbbbb'])
  })

  test('a removed guest cannot open, add to or vote in the room', async () => {
    const added = await addSong(host.token, room.code, 'aaaaaaaaaaa')
    await removePerson(host.token, guest.user.id)

    const open = await request(app).get(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${guest.token}`)
    const add = await addSong(guest.token, room.code, 'bbbbbbbbbbb')
    const vote = await voteOnSong(guest.token, added.body.queue[0].id, 1)

    expect(open.status).toBe(403)
    expect(open.body.error).toBe('The host removed you from this room')
    expect(add.status).toBe(403)
    expect(vote.status).toBe(403)
  })

  test('a removed guest no longer sees the room on their dashboard', async () => {
    await request(app).post(`/api/rooms/${room.code}/join`).set('Authorization', `Bearer ${guest.token}`)
    await removePerson(host.token, guest.user.id)
    const response = await request(app).get('/api/rooms').set('Authorization', `Bearer ${guest.token}`)

    expect(response.body.joinedRooms).toEqual([])
  })

  test('a guest cannot remove anyone', async () => {
    const other = await registerUser('Other')
    const response = await removePerson(guest.token, other.user.id)

    expect(response.status).toBe(403)
  })

  test('the host cannot remove themselves', async () => {
    const response = await removePerson(host.token, host.user.id)

    expect(response.status).toBe(400)
  })

  test('removing someone who does not exist returns 404', async () => {
    const response = await removePerson(host.token, '6af95bdb465ea19d190b7377')

    expect(response.status).toBe(404)
  })
})

describe('changing settings one at a time', () => {
  test('changing one setting keeps the other', async () => {
    await changeSettings(host.token, { locked: true })
    const response = await changeSettings(host.token, { maxSongsPerGuest: 2 })

    expect(response.body.room).toMatchObject({ locked: true, maxSongsPerGuest: 2 })
  })

  test('two changes sent at the same time both stick', async () => {
    await Promise.all([
      changeSettings(host.token, { locked: true }),
      changeSettings(host.token, { maxSongsPerGuest: 3 })
    ])
    const response = await request(app).get(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${host.token}`)

    expect(response.body.room).toMatchObject({ locked: true, maxSongsPerGuest: 3 })
  })
})

describe('requests that arrive at the same moment', () => {
  test('pressing next twice at once moves on only one song', async () => {
    await addSong(host.token, room.code, 'aaaaaaaaaaa')
    await addSong(host.token, room.code, 'bbbbbbbbbbb')
    await addSong(host.token, room.code, 'ccccccccccc')
    await playNext()
    await Promise.all([playNext(), playNext(), playNext()])

    const state = await request(app).get(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${host.token}`)
    expect(state.body.currentSong.youtubeId).toBe('bbbbbbbbbbb')
    expect(state.body.queue.map((song) => song.youtubeId)).toEqual(['ccccccccccc'])
    expect(state.body.history.map((song) => song.youtubeId)).toEqual(['aaaaaaaaaaa'])
  })

  test('adding songs quickly cannot get past the song limit', async () => {
    await changeSettings(host.token, { maxSongsPerGuest: 1 })
    const results = await Promise.all(
      ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc', 'ddddddddddd'].map((id) => addSong(guest.token, room.code, id))
    )

    expect(results.filter((result) => result.status === 201)).toHaveLength(1)
  })

  test('the same song added twice at once is only queued once', async () => {
    const results = await Promise.all([1, 2, 3].map(() => addSong(guest.token, room.code, 'aaaaaaaaaaa')))

    expect(results.filter((result) => result.status === 201)).toHaveLength(1)
  })
})

describe('votes from a removed guest', () => {
  test('their votes stop counting', async () => {
    const added = await addSong(host.token, room.code, 'aaaaaaaaaaa')
    const songId = added.body.queue[0].id
    await voteOnSong(guest.token, songId, 1)
    const response = await removePerson(host.token, guest.user.id)

    expect(response.body.queue[0].score).toBe(0)
    expect(response.body.queue[0].votes).toEqual([])
  })
})
