import express from 'express'
import cors from 'cors'
import healthRoutes from './routes/health.js'
import authRoutes from './routes/auth.js'
import { notFound, errorHandler } from './middleware/errors.js'

const app = express()

app.use(cors({ origin: process.env.CLIENT_URL }))
app.use(express.json())

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
