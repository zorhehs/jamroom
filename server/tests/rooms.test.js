import request from 'supertest'
import app from '../src/app.js'
import {
  startDatabase,
  stopDatabase,
  clearDatabase,
  useFakeYoutube,
  registerUser,
  createRoom,
  addSong
} from './helpers.js'

let host
let guest
let room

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

describe('rooms', () => {
  test('creating a room requires login', async () => {
    const response = await request(app).post('/api/rooms').send({ name: 'No login' })

    expect(response.status).toBe(401)
  })

  test('a new room gets a 6 character code without confusing characters', async () => {
    expect(room.code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/)
    expect(room.isHost).toBe(true)
  })

  test('a guest can open a room by its code in any letter case', async () => {
    const response = await request(app)
      .get(`/api/rooms/${room.code.toLowerCase()}`)
      .set('Authorization', `Bearer ${guest.token}`)

    expect(response.status).toBe(200)
    expect(response.body.room.isHost).toBe(false)
    expect(response.body.queue).toEqual([])
    expect(response.body.currentSong).toBeNull()
  })

  test('an unknown code returns 404', async () => {
    const response = await request(app).get('/api/rooms/ZZZZZZ').set('Authorization', `Bearer ${guest.token}`)

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('No room found with that code')
  })
})

describe('host-only protection', () => {
  test('a guest cannot close the room', async () => {
    const response = await request(app).delete(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${guest.token}`)

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('Only the host can do this')
  })

  test('the host can close the room', async () => {
    const closeResponse = await request(app).delete(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${host.token}`)
    const openResponse = await request(app).get(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${host.token}`)

    expect(closeResponse.status).toBe(200)
    expect(openResponse.status).toBe(404)
  })

  test('a guest cannot skip to the next song', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    const response = await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${guest.token}`)

    expect(response.status).toBe(403)
  })

  test('the host can play the top song and it leaves the queue', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    const response = await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)

    expect(response.status).toBe(200)
    expect(response.body.currentSong.youtubeId).toBe('aaaaaaaaaaa')
    expect(response.body.currentSong.status).toBe('playing')
    expect(response.body.queue).toEqual([])
  })

  test('next with an empty queue clears the current song', async () => {
    const response = await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)

    expect(response.status).toBe(200)
    expect(response.body.currentSong).toBeNull()
  })
})

describe('joining and invites', () => {
  test('joining a room returns the room, queue and current song', async () => {
    const response = await request(app).post(`/api/rooms/${room.code}/join`).set('Authorization', `Bearer ${guest.token}`)

    expect(response.status).toBe(200)
    expect(response.body.room.code).toBe(room.code)
    expect(response.body.queue).toEqual([])
  })

  test('a joined room appears in the guest dashboard list', async () => {
    await request(app).post(`/api/rooms/${room.code}/join`).set('Authorization', `Bearer ${guest.token}`)
    const response = await request(app).get('/api/rooms').set('Authorization', `Bearer ${guest.token}`)

    expect(response.body.rooms).toEqual([])
    expect(response.body.joinedRooms.map((item) => item.code)).toEqual([room.code])
  })

  test('joining twice lists the room only once', async () => {
    await request(app).post(`/api/rooms/${room.code}/join`).set('Authorization', `Bearer ${guest.token}`)
    await request(app).post(`/api/rooms/${room.code}/join`).set('Authorization', `Bearer ${guest.token}`)
    const response = await request(app).get('/api/rooms').set('Authorization', `Bearer ${guest.token}`)

    expect(response.body.joinedRooms).toHaveLength(1)
  })

  test('the host is not listed as a member of their own room', async () => {
    await request(app).post(`/api/rooms/${room.code}/join`).set('Authorization', `Bearer ${host.token}`)
    const response = await request(app).get('/api/rooms').set('Authorization', `Bearer ${host.token}`)

    expect(response.body.rooms.map((item) => item.code)).toEqual([room.code])
    expect(response.body.joinedRooms).toEqual([])
  })

  test('joining an unknown code returns 404', async () => {
    const response = await request(app).post('/api/rooms/ZZZZZZ/join').set('Authorization', `Bearer ${guest.token}`)

    expect(response.status).toBe(404)
  })

  test('the network endpoint answers without login', async () => {
    const response = await request(app).get('/api/network')

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('address')
  })
})

describe('played history', () => {
  test('songs that finished playing appear in the history, newest first', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    await addSong(guest.token, room.code, 'bbbbbbbbbbb')
    const next = () => request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)
    await next()
    await next()
    const response = await next()

    expect(response.body.currentSong).toBeNull()
    expect(response.body.history.map((song) => song.youtubeId)).toEqual(['bbbbbbbbbbb', 'aaaaaaaaaaa'])
  })

  test('opening a room includes its history', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)
    await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)
    const response = await request(app).get(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${guest.token}`)

    expect(response.body.history).toHaveLength(1)
    expect(response.body.history[0].status).toBe('played')
  })

  test('a played song can be added again', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)
    await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)
    const response = await addSong(guest.token, room.code, 'aaaaaaaaaaa')

    expect(response.status).toBe(201)
  })
})
