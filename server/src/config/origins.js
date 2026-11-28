export const allowedOrigins = () => {
  const list = process.env.CLIENT_URL || ''
  return list.split(',').map((origin) => origin.trim()).filter(Boolean)
}
