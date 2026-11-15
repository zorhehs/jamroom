export const notFound = (req, res) => {
  res.status(404).json({ error: 'Route not found' })
}

export const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' })
  }
  if (err.name === 'CastError') {
    return res.status(404).json({ error: 'Not found' })
  }
  if (err.status) {
    return res.status(err.status).json({ error: err.message })
  }
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server' })
}
