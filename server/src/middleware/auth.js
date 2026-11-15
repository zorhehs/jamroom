import User from '../models/User.js'
import { HttpError } from '../utils/HttpError.js'
import { verifyToken } from '../utils/token.js'

const readToken = (req) => {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) {
    return null
  }
  return header.slice(7)
}

export const findUserByToken = async (token) => {
  try {
    const payload = verifyToken(token)
    return await User.findById(payload.userId)
  } catch (error) {
    return null
  }
}

export const requireAuth = async (req, res, next) => {
  const token = readToken(req)
  if (!token) {
    throw new HttpError(401, 'Please log in first')
  }
  const user = await findUserByToken(token)
  if (!user) {
    throw new HttpError(401, 'Your session is invalid or has expired')
  }
  req.user = user
  next()
}
