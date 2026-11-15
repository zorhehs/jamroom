import { createContext, useContext, useEffect, useState } from 'react'
import { request, getToken, saveToken, clearToken } from '../api.js'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadUser = async () => {
      if (!getToken()) {
        setLoading(false)
        return
      }
      try {
        const data = await request('/auth/me')
        setUser(data.user)
      } catch (error) {
        if (error.status === 401) {
          clearToken()
        }
      }
      setLoading(false)
    }
    loadUser()
  }, [])

  const startSession = (data) => {
    saveToken(data.token)
    setUser(data.user)
  }

  const register = async (name, email, password) => {
    startSession(await request('/auth/register', 'POST', { name, email, password }))
  }

  const login = async (email, password) => {
    startSession(await request('/auth/login', 'POST', { email, password }))
  }

  const logout = () => {
    clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
