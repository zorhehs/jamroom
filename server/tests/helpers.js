import mongoose from 'mongoose'
import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import app from '../src/app.js'

let database = null

export const startDatabase = async () => {
  process.env.JWT_SECRET = 'test-secret'
  database = await MongoMemoryServer.create()
  await mongoose.connect(database.getUri())
}

export const stopDatabase = async () => {
  await mongoose.disconnect()
  await database.stop()
}

export const clearDatabase = async () => {
  const collections = await mongoose.connection.db.collections()
  for (const collection of collections) {
    await collection.deleteMany({})
  }
}

export const useFakeYoutube = () => {
  global.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ title: 'Test song', thumbnail_url: 'https://img.test/song.jpg' })
  })
}

export const registerUser = async (name) => {
  const email = `${name.toLowerCase()}@test.com`
  const response = await request(app).post('/api/auth/register').send({ name, email, password: 'secret123' })
  return response.body
}

export const createRoom = async (token) => {
  const response = await request(app).post('/api/rooms').set('Authorization', `Bearer ${token}`).send({ name: 'Test room' })
  return response.body.room
}

export const addSong = async (token, code, videoId) => {
  const url = `https://www.youtube.com/watch?v=${videoId}`
  return request(app).post(`/api/rooms/${code}/songs`).set('Authorization', `Bearer ${token}`).send({ url })
}

export const voteOnSong = async (token, songId, value) => {
  return request(app).post(`/api/songs/${songId}/vote`).set('Authorization', `Bearer ${token}`).send({ value })
}
