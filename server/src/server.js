import 'dotenv/config'
import http from 'http'
import app from './app.js'
import { connectDatabase } from './config/db.js'
import { setupSocket } from './socket.js'

const port = process.env.PORT || 4000
const server = http.createServer(app)

setupSocket(server)

const start = async () => {
  try {
    await connectDatabase()
    server.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`)
    })
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}

start()
