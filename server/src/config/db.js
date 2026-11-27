import mongoose from 'mongoose'
import { withRetries } from '../utils/retry.js'

const attempts = 5
const secondsBetween = 3

const connectOnce = () => {
  return mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
}

const reportRetry = (attempt, error) => {
  console.log(`Could not reach MongoDB (attempt ${attempt} of ${attempts}): ${error.message}`)
  console.log(`Trying again in ${secondsBetween} seconds...`)
}

export const connectDatabase = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing. Add it to server/.env')
  }
  try {
    await withRetries(connectOnce, { attempts, waitMs: secondsBetween * 1000, onRetry: reportRetry })
  } catch (error) {
    throw new Error(
      `Could not connect to MongoDB after ${attempts} attempts (${error.message}). ` +
        'Check MONGO_URI, your internet connection and Network Access in Atlas.'
    )
  }
  console.log('MongoDB connected')
}

export const getDatabaseStatus = () => {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
}
