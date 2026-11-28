import http from 'http'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { io as connect } from 'socket.io-client'
import app from '../src/app.js'
import { setupSocket, closeSocket } from '../src/socket.js'

const roomSizes = [1, 5, 10, 25, 50]
const trials = 100

const fakeYoutube = () => {
  global.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ title: 'Bench song', thumbnail_url: 'https://img.test/song.jpg' })
  })
}

const call = async (baseUrl, method, path, token, body) => {
  const response = await originalFetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  })
  return response.json()
}

const originalFetch = global.fetch

const register = (baseUrl, index) => {
  const email = `bench${index}-${Date.now()}@test.com`
  return call(baseUrl, 'POST', '/auth/register', null, { name: `User ${index}`, email, password: 'secret123' })
}

const joinSocket = (baseUrl, token, code) => {
  return new Promise((resolve, reject) => {
    const socket = connect(baseUrl, { auth: { token }, transports: ['websocket'], reconnection: false })
    socket.on('connect_error', reject)
    socket.on('connect', () => {
      socket.once('presence', () => resolve(socket))
      socket.emit('join-room', code)
    })
  })
}

const percentile = (values, p) => {
  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)
  return sorted[index]
}

const settle = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

const measureRoom = async (baseUrl, size) => {
  const host = await register(baseUrl, 0)
  const { room } = await call(baseUrl, 'POST', '/rooms', host.token, { name: 'Bench room' })
  const guests = []
  for (let i = 1; i <= size; i++) {
    guests.push(await register(baseUrl, i))
  }
  const sockets = []
  for (const guest of guests) {
    await call(baseUrl, 'POST', `/rooms/${room.code}/join`, guest.token)
    sockets.push(await joinSocket(baseUrl, guest.token, room.code))
  }
  await settle(300)
  await call(baseUrl, 'POST', `/rooms/${room.code}/songs`, host.token, { url: 'https://youtu.be/aaaaaaaaaaa' })
  const added = await call(baseUrl, 'POST', `/rooms/${room.code}/songs`, host.token, { url: 'https://youtu.be/bbbbbbbbbbb' })
  const songId = added.queue[0].id
  await settle(300)

  const restTimes = []
  const fanOutTimes = []
  for (let t = 0; t < trials; t++) {
    const voter = guests[t % guests.length]
    const arrivals = sockets.map((socket) => new Promise((resolve) => socket.once('queue-updated', () => resolve(performance.now()))))
    const start = performance.now()
    const value = t % 2 === 0 ? 1 : -1
    await call(baseUrl, 'POST', `/songs/${songId}/vote`, voter.token, { value })
    restTimes.push(performance.now() - start)
    const times = await Promise.all(arrivals)
    fanOutTimes.push(Math.max(...times) - start)
  }
  sockets.forEach((socket) => socket.disconnect())
  await settle(300)
  return {
    size,
    restMedian: percentile(restTimes, 50),
    restP95: percentile(restTimes, 95),
    fanOutMedian: percentile(fanOutTimes, 50),
    fanOutP95: percentile(fanOutTimes, 95)
  }
}

const run = async () => {
  process.env.JWT_SECRET = 'bench-secret'
  const database = await MongoMemoryServer.create()
  await mongoose.connect(database.getUri())
  fakeYoutube()
  const server = http.createServer(app)
  setupSocket(server)
  await new Promise((resolve) => server.listen(0, resolve))
  const baseUrl = `http://localhost:${server.address().port}`

  const results = []
  for (const size of roomSizes) {
    results.push(await measureRoom(baseUrl, size))
  }
  console.log('guests,rest_median_ms,rest_p95_ms,fanout_median_ms,fanout_p95_ms')
  for (const row of results) {
    const cells = [row.restMedian, row.restP95, row.fanOutMedian, row.fanOutP95].map((value) => value.toFixed(1))
    console.log([row.size, ...cells].join(','))
  }

  await closeSocket()
  server.close()
  await mongoose.disconnect()
  await database.stop()
}

run()
