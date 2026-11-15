import { io } from 'socket.io-client'
import { getToken } from './api.js'

export const createSocket = () => {
  const serverUrl = import.meta.env.VITE_API_URL || undefined
  return io(serverUrl, { auth: { token: getToken() } })
}
