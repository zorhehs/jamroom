import { Router } from 'express'
import { getDatabaseStatus } from '../config/db.js'

const router = Router()

router.get('/', (req, res) => {
  res.json({ status: 'ok', database: getDatabaseStatus() })
})

export default router
