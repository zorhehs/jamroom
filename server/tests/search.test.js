import request from 'supertest'
import app from '../src/app.js'
import {
  startDatabase,
  stopDatabase,
  clearDatabase,
  useFakeYoutube,
  registerUser,
  createRoom,
  fakeRequests
} from './helpers.js'

let host
let guest
let room

const search = (token, query) => {
  return request(app).get('/api/search').query({ q: query }).set('Authorization', `Bearer ${token}`)
}

const addLink = (token, url) => {
  return request(app).post(`/api/rooms/${room.code}/songs`).set('Authorization', `Bearer ${token}`).send({ url })
}

beforeAll(async () => {
  await startDatabase()
  useFakeYoutube()
})
afterAll(stopDatabase)
beforeEach(async () => {
  process.env.YOUTUBE_API_KEY = 'test-key'
  fakeRequests.length = 0
  await clearDatabase()
  host = await registerUser('Host')
  guest = await registerUser('Guest')
  room = await createRoom(host.token)
})
afterEach(() => {
  delete process.env.YOUTUBE_API_KEY
})

describe('searching for songs by name', () => {
  test('returns YouTube results with readable titles', async () => {
    const response = await search(guest.token, 'yellow coldplay')

    expect(response.status).toBe(200)
    expect(response.body.results[0]).toEqual({
      youtubeId: 'sssssssssss',
      title: 'Coldplay - Yellow & more',
      channel: 'Test channel',
      thumbnail: 'https://img.test/sssssssssss.jpg'
    })
  })

  test('asks YouTube only for videos that can be embedded', async () => {
    await search(guest.token, 'only embeddable please')
    const searchUrl = fakeRequests.find((url) => url.includes('/search?'))

    expect(searchUrl).toContain('videoEmbeddable=true')
    expect(searchUrl).toContain('type=video')
  })

  test('the same search twice is answered from memory', async () => {
    await search(guest.token, 'cached song')
    await search(guest.token, 'Cached Song')
    const calls = fakeRequests.filter((url) => url.includes('/search?'))

    expect(calls).toHaveLength(1)
  })

  test('searching needs login', async () => {
    const response = await request(app).get('/api/search').query({ q: 'yellow' })

    expect(response.status).toBe(401)
  })

  test('a one-letter search is rejected', async () => {
    const response = await search(guest.token, 'y')

    expect(response.status).toBe(400)
  })

  test('without an API key search explains it is not set up', async () => {
    delete process.env.YOUTUBE_API_KEY
    const response = await search(guest.token, 'no key here')

    expect(response.status).toBe(503)
    expect(response.body.error).toMatch(/not set up/)
  })

  test('the health check says whether search is ready', async () => {
    const ready = await request(app).get('/api/health')
    delete process.env.YOUTUBE_API_KEY
    const notReady = await request(app).get('/api/health')

    expect(ready.body.search).toBe(true)
    expect(notReady.body.search).toBe(false)
  })
})

describe('adding Spotify links', () => {
  test('a Spotify track link adds the matching YouTube song', async () => {
    const response = await addLink(guest.token, 'https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg?si=abc')
    const searchUrl = fakeRequests.find((url) => url.includes('/search?'))

    expect(response.status).toBe(201)
    expect(response.body.queue[0].youtubeId).toBe('sssssssssss')
    expect(searchUrl).toContain('q=Coldplay+Yellow')
  })

  test('Spotify app links with a country part also work', async () => {
    const response = await addLink(guest.token, 'https://open.spotify.com/intl-de/track/3AJwUDP919kvQ9QcozQPxg')

    expect(response.status).toBe(201)
  })

  test('Spotify links explain that search must be set up first', async () => {
    delete process.env.YOUTUBE_API_KEY
    const response = await addLink(guest.token, 'https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg')

    expect(response.status).toBe(503)
    expect(response.body.error).toMatch(/Spotify links need song search/)
  })

  test('Spotify album links are rejected', async () => {
    const response = await addLink(guest.token, 'https://open.spotify.com/album/1ATL5GLyefJaxhQzSPVrLX')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Please paste a YouTube or Spotify song link')
  })

  test('a locked queue refuses Spotify links before searching', async () => {
    await request(app).patch(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${host.token}`).send({ locked: true })
    const response = await addLink(guest.token, 'https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg')

    expect(response.status).toBe(403)
    expect(fakeRequests.some((url) => url.includes('/search?'))).toBe(false)
  })
})
