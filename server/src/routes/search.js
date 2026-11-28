import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { HttpError } from '../utils/HttpError.js'
import { searchYoutube } from '../utils/youtubeSearch.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  if (query.length < 2 || query.length > 100) {
    throw new HttpError(400, 'Type 2 to 100 characters to search')
  }
  res.json({ results: await searchYoutube(query) })
})

export default router
