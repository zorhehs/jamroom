import { Router } from 'express'
import os from 'os'

const router = Router()

const findWifiAddress = () => {
  const groups = Object.values(os.networkInterfaces())
  for (const addresses of groups) {
    for (const item of addresses) {
      if (item.family === 'IPv4' && !item.internal && !item.address.startsWith('169.254')) {
        return item.address
      }
    }
  }
  return null
}

router.get('/', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.json({ address: null })
  }
  res.json({ address: findWifiAddress() })
})

export default router
