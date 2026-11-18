import http from 'http'
import request from 'supertest'
import { io as connect } from 'socket.io-client'
import app from '../src/app.js'
import { setupSocket, closeSocket } from '../src/socket.js'
import {
  startDatabase,
  stopDatabase,
  clearDatabase,
  useFakeYoutube,
  registerUser,
  createRoom,
  addSong
} from './helpers.js'

let server
let baseUrl
let host
let guest
let room
let openSockets = []

const connectAs = (token) => {
  return new Promise((resolve, reject) => {
    const socket = connect(baseUrl, { auth: { token }, transports: ['websocket'], reconnection: false })
    openSockets.push(socket)
    socket.on('connect', () => resolve(socket))
    socket.on('connect_error', reject)
  })
}

const waitFor = (socket, event) => {
  return new Promise((resolve) => socket.once(event, resolve))
}

const waitForPresenceCount = (socket, count) => {
  return new Promise((resolve) => {
    const check = (data) => {
      if (data.people.length === count) {
        socket.off('presence', check)
        resolve(data)
      }
    }
    socket.on('presence', check)
  })
}

const joinAs = async (token) => {
  const socket = await connectAs(token)
  const joined = waitFor(socket, 'presence')
  socket.emit('join-room', room.code)
  await joined
  return socket
}

const nothingWithin = (socket, event, milliseconds) => {
  return new Promise((resolve) => {
    const fail = () => resolve(false)
    socket.once(event, fail)
    setTimeout(() => {
      socket.off(event, fail)
      resolve(true)
    }, milliseconds)
  })
}

beforeAll(async () => {
  await startDatabase()
  useFakeYoutube()
  server = http.createServer(app)
  setupSocket(server)
  await new Promise((resolve) => server.listen(0, resolve))
  baseUrl = `http://localhost:${server.address().port}`
})

afterAll(async () => {
  await closeSocket()
  await stopDatabase()
})

beforeEach(async () => {
  await clearDatabase()
  host = await registerUser('Host')
  guest = await registerUser('Guest')
  room = await createRoom(host.token)
})

afterEach(() => {
  openSockets.forEach((socket) => socket.disconnect())
  openSockets = []
})

describe('socket connection', () => {
  test('a socket without a valid token is refused', async () => {
    await expect(connectAs('made-up-token')).rejects.toThrow('Please log in first')
  })
})

describe('who is in the room', () => {
  test('everyone in the room receives the list of people', async () => {
    const hostSocket = await joinAs(host.token)
    const update = waitForPresenceCount(hostSocket, 2)
    await joinAs(guest.token)

    const data = await update
    expect(data.people.map((person) => person.name).sort()).toEqual(['Guest', 'Host'])
  })

  test('the list shrinks when someone leaves', async () => {
    const hostSocket = await joinAs(host.token)
    const guestSocket = await joinAs(guest.token)
    const update = waitForPresenceCount(hostSocket, 1)
    guestSocket.disconnect()

    const data = await update
    expect(data.people.map((person) => person.name)).toEqual(['Host'])
  })
})

describe('activity notices', () => {
  test('the room hears when a guest joins', async () => {
    const hostSocket = await joinAs(host.token)
    const notice = waitFor(hostSocket, 'activity')
    await joinAs(guest.token)

    expect((await notice).text).toBe('Guest joined')
  })

  test('the room hears when a guest adds a song', async () => {
    const hostSocket = await joinAs(host.token)
    await joinAs(guest.token)
    const notice = waitFor(hostSocket, 'activity')
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')

    const data = await notice
    expect(data.text).toBe('Guest added Test song')
    expect(data.type).toBe('added')
  })

  test('the room hears which song starts playing', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    const guestSocket = await joinAs(guest.token)
    const notice = waitFor(guestSocket, 'activity')
    await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)

    expect((await notice).text).toBe('Now playing: Test song')
  })
})

describe('removing a guest live', () => {
  const removeGuest = () => {
    return request(app)
      .delete(`/api/rooms/${room.code}/members/${guest.user.id}`)
      .set('Authorization', `Bearer ${host.token}`)
  }

  test('the removed guest is told and disappears from the list', async () => {
    const hostSocket = await joinAs(host.token)
    const guestSocket = await joinAs(guest.token)
    const told = waitFor(guestSocket, 'removed')
    const update = waitForPresenceCount(hostSocket, 1)
    await removeGuest()

    await told
    const data = await update
    expect(data.people.map((person) => person.name)).toEqual(['Host'])
  })

  test('a removed guest who tries to join again is turned away', async () => {
    await removeGuest()
    const socket = await connectAs(guest.token)
    const told = waitFor(socket, 'removed')
    socket.emit('join-room', room.code)

    await expect(told).resolves.toEqual({})
  })

  test('everyone hears when the host locks the queue', async () => {
    const guestSocket = await joinAs(guest.token)
    const settings = waitFor(guestSocket, 'room-settings')
    await request(app).patch(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${host.token}`).send({ locked: true })

    expect(await settings).toEqual({ locked: true, maxSongsPerGuest: 0 })
  })
})

describe('playback progress', () => {
  const progress = { songId: 'song-1', position: 42, duration: 200, playing: true }

  test('the host playback position reaches the guests', async () => {
    const hostSocket = await joinAs(host.token)
    const guestSocket = await joinAs(guest.token)
    const received = waitFor(guestSocket, 'playback')
    hostSocket.emit('playback', progress)

    const data = await received
    expect(data).toMatchObject(progress)
  })

  test('playback sent by a guest is ignored', async () => {
    const hostSocket = await joinAs(host.token)
    const guestSocket = await joinAs(guest.token)
    const quiet = nothingWithin(hostSocket, 'playback', 300)
    guestSocket.emit('playback', progress)

    expect(await quiet).toBe(true)
  })

  test('someone who joins later gets the current position', async () => {
    const hostSocket = await joinAs(host.token)
    hostSocket.emit('playback', progress)
    await new Promise((resolve) => setTimeout(resolve, 100))

    const lateSocket = await connectAs(guest.token)
    const received = waitFor(lateSocket, 'playback')
    lateSocket.emit('join-room', room.code)

    const data = await received
    expect(data.songId).toBe('song-1')
    expect(data.position).toBeGreaterThanOrEqual(42)
  })
})
