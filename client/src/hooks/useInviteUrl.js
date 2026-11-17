import { useEffect, useState } from 'react'
import { getInviteUrl } from '../utils/invite.js'

export const useInviteUrl = (code) => {
  const [url, setUrl] = useState('')

  useEffect(() => {
    if (code) {
      getInviteUrl(code).then(setUrl)
    }
  }, [code])

  return url
}
