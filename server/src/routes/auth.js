import { Router } from 'express'
import bcrypt from 'bcrypt'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { HttpError } from '../utils/HttpError.js'
import { createToken } from '../utils/token.js'

const router = Router()
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const toPublicUser = (user) => {
  return { id: user._id, name: user.name, email: user.email }
}

const readText = (value) => {
  return typeof value === 'string' ? value.trim() : ''
}

const validateRegistration = (name, email, password) => {
  if (name.length < 2 || name.length > 40) {
    throw new HttpError(400, 'Name must be 2 to 40 characters')
  }
  if (!emailPattern.test(email)) {
    throw new HttpError(400, 'Please enter a valid email address')
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new HttpError(400, 'Password must be at least 6 characters')
  }
}

router.post('/register', async (req, res) => {
  const body = req.body || {}
  const name = readText(body.name)
  const email = readText(body.email).toLowerCase()
  validateRegistration(name, email, body.password)

  const existingUser = await User.findOne({ email })
  if (existingUser) {
    throw new HttpError(409, 'An account with this email already exists')
  }

  const passwordHash = await bcrypt.hash(body.password, 10)
  const user = await User.create({ name, email, passwordHash })
  res.status(201).json({ token: createToken(user._id), user: toPublicUser(user) })
})

router.post('/login', async (req, res) => {
  const body = req.body || {}
  const email = readText(body.email).toLowerCase()
  if (!email || typeof body.password !== 'string' || !body.password) {
    throw new HttpError(400, 'Email and password are required')
  }

  const user = await User.findOne({ email })
  if (!user) {
    throw new HttpError(401, 'Wrong email or password')
  }
  const passwordMatches = await bcrypt.compare(body.password, user.passwordHash)
  if (!passwordMatches) {
    throw new HttpError(401, 'Wrong email or password')
  }

  res.json({ token: createToken(user._id), user: toPublicUser(user) })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) })
})

export default router
