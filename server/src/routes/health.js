import { Router } from 'express'
import { getDatabaseStatus } from '../config/db.js'
import { isSearchReady } from '../utils/youtubeSearch.js'

const router = Router()

router.get('/', (req, res) => {
  res.json({ status: 'ok', database: getDatabaseStatus(), search: isSearchReady() })
})

export default router
