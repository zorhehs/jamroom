import request from 'supertest'
import app from '../src/app.js'
import User from '../src/models/User.js'
import { startDatabase, stopDatabase, clearDatabase, registerUser } from './helpers.js'

beforeAll(startDatabase)
afterAll(stopDatabase)
beforeEach(clearDatabase)

const validUser = { name: 'Ayesha', email: 'ayesha@test.com', password: 'secret123' }

describe('registration', () => {
  test('creates an account and returns a token', async () => {
    const response = await request(app).post('/api/auth/register').send(validUser)

    expect(response.status).toBe(201)
    expect(response.body.token).toBeDefined()
    expect(response.body.user).toEqual({ id: expect.any(String), name: 'Ayesha', email: 'ayesha@test.com' })
  })

  test('stores a bcrypt hash instead of the password', async () => {
    await request(app).post('/api/auth/register').send(validUser)
    const user = await User.findOne({ email: 'ayesha@test.com' })

    expect(user.passwordHash).not.toBe('secret123')
    expect(user.passwordHash.startsWith('$2')).toBe(true)
  })

  test('rejects an email that is already registered', async () => {
    await request(app).post('/api/auth/register').send(validUser)
    const response = await request(app).post('/api/auth/register').send(validUser)

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('An account with this email already exists')
  })

  test('rejects an invalid email', async () => {
    const response = await request(app).post('/api/auth/register').send({ ...validUser, email: 'not-an-email' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Please enter a valid email address')
  })

  test('rejects a short password', async () => {
    const response = await request(app).post('/api/auth/register').send({ ...validUser, password: '123' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Password must be at least 6 characters')
  })

  test('rejects a missing name', async () => {
    const response = await request(app).post('/api/auth/register').send({ ...validUser, name: '' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Name must be 2 to 40 characters')
  })
})

describe('login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validUser)
  })

  test('returns a token for the correct password', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: validUser.email, password: validUser.password })

    expect(response.status).toBe(200)
    expect(response.body.token).toBeDefined()
    expect(response.body.user.name).toBe('Ayesha')
  })

  test('rejects a wrong password', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: validUser.email, password: 'wrong-password' })

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('Wrong email or password')
  })

  test('rejects an unknown email', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: 'nobody@test.com', password: 'secret123' })

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('Wrong email or password')
  })

  test('rejects missing fields', async () => {
    const response = await request(app).post('/api/auth/login').send({})

    expect(response.status).toBe(400)
  })
})

describe('current user', () => {
  test('returns the user for a valid token', async () => {
    const { token } = await registerUser('Bilal')
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.user.name).toBe('Bilal')
  })

  test('rejects a request without a token', async () => {
    const response = await request(app).get('/api/auth/me')

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('Please log in first')
  })

  test('rejects a made-up token', async () => {
    const response = await request(app).get('/api/auth/me').set('Authorization', 'Bearer made-up-token')

    expect(response.status).toBe(401)
  })
})
