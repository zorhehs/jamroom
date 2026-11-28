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
let other
let room

const queueIds = (response) => response.body.queue.map((song) => song.youtubeId)

beforeAll(async () => {
  await startDatabase()
  useFakeYoutube()
})
afterAll(stopDatabase)
beforeEach(async () => {
  await clearDatabase()
  host = await registerUser('Host')
  guest = await registerUser('Guest')
  other = await registerUser('Other')
  room = await createRoom(host.token)
})

describe('adding songs', () => {
  test('adding a song requires login', async () => {
    const response = await request(app)
      .post(`/api/rooms/${room.code}/songs`)
      .send({ url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' })

    expect(response.status).toBe(401)
  })

  test('a logged in guest can add a song', async () => {
    const response = await addSong(guest.token, room.code, 'aaaaaaaaaaa')

    expect(response.status).toBe(201)
    expect(response.body.queue[0]).toMatchObject({ youtubeId: 'aaaaaaaaaaa', title: 'Test song', score: 0, status: 'queued' })
    expect(response.body.queue[0].addedBy.name).toBe('Guest')
  })

  test('short youtu.be links are accepted', async () => {
    const response = await request(app)
      .post(`/api/rooms/${room.code}/songs`)
      .set('Authorization', `Bearer ${guest.token}`)
      .send({ url: 'https://youtu.be/bbbbbbbbbbb' })

    expect(response.status).toBe(201)
    expect(queueIds(response)).toEqual(['bbbbbbbbbbb'])
  })

  test('a link that is not YouTube is rejected', async () => {
    const response = await request(app)
      .post(`/api/rooms/${room.code}/songs`)
      .set('Authorization', `Bearer ${guest.token}`)
      .send({ url: 'https://vimeo.com/123456' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Please paste a YouTube or Spotify song link')
  })

  test('the same song cannot be added twice to one room', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    const response = await addSong(other.token, room.code, 'aaaaaaaaaaa')

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('This song is already in the room')
  })
})

describe('voting rules', () => {
  let songId

  beforeEach(async () => {
    const response = await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    songId = response.body.queue[0].id
  })

  test('voting requires login', async () => {
    const response = await request(app).post(`/api/songs/${songId}/vote`).send({ value: 1 })

    expect(response.status).toBe(401)
  })

  test('an upvote raises the score by one', async () => {
    const response = await voteOnSong(other.token, songId, 1)

    expect(response.status).toBe(200)
    expect(response.body.queue[0].score).toBe(1)
  })

  test('voting twice the same way counts only once', async () => {
    await voteOnSong(other.token, songId, 1)
    const response = await voteOnSong(other.token, songId, 1)

    expect(response.body.queue[0].score).toBe(1)
    expect(response.body.queue[0].votes).toHaveLength(1)
  })

  test('a new vote replaces the previous vote', async () => {
    await voteOnSong(other.token, songId, 1)
    const response = await voteOnSong(other.token, songId, -1)

    expect(response.body.queue[0].score).toBe(-1)
    expect(response.body.queue[0].votes).toHaveLength(1)
  })

  test('votes from different users add up', async () => {
    await voteOnSong(host.token, songId, 1)
    await voteOnSong(guest.token, songId, 1)
    const response = await voteOnSong(other.token, songId, -1)

    expect(response.body.queue[0].score).toBe(1)
  })

  test('a vote other than 1 or -1 is rejected', async () => {
    const response = await voteOnSong(other.token, songId, 5)

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Vote must be 1 or -1')
  })

  test('the queue is ordered by score, then by earliest added', async () => {
    await addSong(guest.token, room.code, 'bbbbbbbbbbb')
    const added = await addSong(guest.token, room.code, 'ccccccccccc')
    const lastSongId = added.body.queue[2].id

    const response = await voteOnSong(other.token, lastSongId, 1)

    expect(queueIds(response)).toEqual(['ccccccccccc', 'aaaaaaaaaaa', 'bbbbbbbbbbb'])
  })
})

describe('removing songs', () => {
  let songId

  beforeEach(async () => {
    const response = await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    songId = response.body.queue[0].id
  })

  test('another guest cannot remove the song', async () => {
    const response = await request(app).delete(`/api/songs/${songId}`).set('Authorization', `Bearer ${other.token}`)

    expect(response.status).toBe(403)
  })

  test('the person who added the song can remove it', async () => {
    const response = await request(app).delete(`/api/songs/${songId}`).set('Authorization', `Bearer ${guest.token}`)

    expect(response.status).toBe(200)
    expect(response.body.queue).toEqual([])
  })

  test('the host can remove any song', async () => {
    const response = await request(app).delete(`/api/songs/${songId}`).set('Authorization', `Bearer ${host.token}`)

    expect(response.status).toBe(200)
    expect(response.body.queue).toEqual([])
  })
})

describe('smarter voting', () => {
  let songId

  const clearVote = (token) => {
    return request(app).delete(`/api/songs/${songId}/vote`).set('Authorization', `Bearer ${token}`)
  }

  beforeEach(async () => {
    const response = await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    songId = response.body.queue[0].id
  })

  test('a vote can be cleared', async () => {
    await voteOnSong(other.token, songId, 1)
    const response = await clearVote(other.token)

    expect(response.status).toBe(200)
    expect(response.body.queue[0].score).toBe(0)
    expect(response.body.queue[0].votes).toEqual([])
  })

  test('clearing only removes your own vote', async () => {
    await voteOnSong(other.token, songId, 1)
    await voteOnSong(host.token, songId, 1)
    const response = await clearVote(other.token)

    expect(response.body.queue[0].score).toBe(1)
    expect(response.body.queue[0].votes.map((vote) => vote.name)).toEqual(['Host'])
  })

  test('clearing when you have not voted changes nothing', async () => {
    const response = await clearVote(other.token)

    expect(response.status).toBe(200)
    expect(response.body.queue[0].score).toBe(0)
  })

  test('clearing a vote needs login', async () => {
    const response = await request(app).delete(`/api/songs/${songId}/vote`)

    expect(response.status).toBe(401)
  })

  test('each vote shows who cast it', async () => {
    await voteOnSong(other.token, songId, 1)
    const response = await voteOnSong(host.token, songId, -1)

    expect(response.body.queue[0].votes).toEqual(
      expect.arrayContaining([
        { user: other.user.id, name: 'Other', value: 1 },
        { user: host.user.id, name: 'Host', value: -1 }
      ])
    )
  })

  test('votes sent at the same moment are all counted', async () => {
    const people = await Promise.all(['Ann', 'Ben', 'Cal', 'Dee'].map(registerUser))
    await Promise.all(people.map((person) => voteOnSong(person.token, songId, 1)))
    const response = await request(app).get(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${host.token}`)

    expect(response.body.queue[0].score).toBe(4)
    expect(response.body.queue[0].votes).toHaveLength(4)
  })

  test('one person tapping twice at the same moment still counts once', async () => {
    await Promise.all([voteOnSong(other.token, songId, 1), voteOnSong(other.token, songId, 1)])
    const response = await request(app).get(`/api/rooms/${room.code}`).set('Authorization', `Bearer ${host.token}`)

    expect(response.body.queue[0].votes).toHaveLength(1)
    expect(response.body.queue[0].score).toBe(1)
  })
})

describe('vote to skip', () => {
  const skipVote = (token) => {
    return request(app).post(`/api/rooms/${room.code}/skip-vote`).set('Authorization', `Bearer ${token}`)
  }

  test('voting to skip needs something playing', async () => {
    const response = await skipVote(guest.token)

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Nothing is playing right now')
  })

  test('voting to skip needs login', async () => {
    const response = await request(app).post(`/api/rooms/${room.code}/skip-vote`)

    expect(response.status).toBe(401)
  })

  test('with enough votes the next song starts', async () => {
    await addSong(guest.token, room.code, 'aaaaaaaaaaa')
    await addSong(guest.token, room.code, 'bbbbbbbbbbb')
    await request(app).post(`/api/rooms/${room.code}/next`).set('Authorization', `Bearer ${host.token}`)
    const response = await skipVote(other.token)

    expect(response.status).toBe(200)
    expect(response.body.skipped).toBe(true)
    expect(response.body.currentSong.youtubeId).toBe('bbbbbbbbbbb')
    expect(response.body.history[0].youtubeId).toBe('aaaaaaaaaaa')
  })
})
