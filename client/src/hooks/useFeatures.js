import { useEffect, useState } from 'react'
import { request } from '../api.js'

let healthPromise = null

export const loadHealth = () => {
  if (!healthPromise) {
    healthPromise = request('/health').catch(() => ({ search: false }))
  }
  return healthPromise
}

export const useFeatures = () => {
  const [features, setFeatures] = useState({ search: false })

  useEffect(() => {
    loadHealth().then((data) => setFeatures({ search: Boolean(data.search) }))
  }, [])

  return features
}
