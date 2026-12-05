const { app } = require('../server/index.js')
const { connectDB } = require('../server/db.js')

// Routes under /api/ need the database; docs (/api-docs, /openapi.json) do not.
const needsDatabase = (url = '') => url.startsWith('/api/')

module.exports = async (req, res) => {
  if (needsDatabase(req.url)) {
    try {
      await connectDB(process.env.MONGO_URI)
    } catch (err) {
      console.error('MongoDB connection error:', err)
      res.statusCode = 503
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Retry-After', '5')
      return res.end(JSON.stringify({ error: 'Database unavailable' }))
    }
  }
  return app(req, res)
}
