const baseUrl = import.meta.env.VITE_API_URL || ''

export const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}/api${path}`, options)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Request failed')
  }
  return data
}
