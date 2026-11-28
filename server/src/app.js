import express from 'express'
import cors from 'cors'
import healthRoutes from './routes/health.js'
import authRoutes from './routes/auth.js'
import roomRoutes from './routes/rooms.js'
import hostControlRoutes from './routes/hostControls.js'
import songRoutes from './routes/songs.js'
import networkRoutes from './routes/network.js'
import searchRoutes from './routes/search.js'
import { notFound, errorHandler } from './middleware/errors.js'
import { onPeopleChanged } from './socket.js'
import { allowedOrigins } from './config/origins.js'
import { recheckSkipVotes } from './services/skipVotes.js'

const app = express()

onPeopleChanged(recheckSkipVotes)

app.use(cors({ origin: allowedOrigins() }))
app.use(express.json())

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/rooms', hostControlRoutes)
app.use('/api/songs', songRoutes)
app.use('/api/network', networkRoutes)
app.use('/api/search', searchRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
