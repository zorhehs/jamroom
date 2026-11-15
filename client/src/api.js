const baseUrl = import.meta.env.VITE_API_URL || ''

export const getToken = () => localStorage.getItem('token')

export const saveToken = (token) => localStorage.setItem('token', token)

export const clearToken = () => localStorage.removeItem('token')

export const request = async (path, method = 'GET', body) => {
  const headers = {}
  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  if (body) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    })
  } catch (error) {
    throw new Error('Cannot reach the server. Check your connection.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed')
    error.status = response.status
    throw error
  }
  return data
}
