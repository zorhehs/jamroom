import { useState } from 'react'

export const useToasts = () => {
  const [toasts, setToasts] = useState([])

  const removeToast = (id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }

  const showToast = (toast) => {
    setToasts((current) => [...current.slice(-2), toast])
    setTimeout(() => removeToast(toast.id), 4000)
  }

  return { toasts, showToast, removeToast }
}
