require('dotenv').config()
const { timingSafeEqual } = require('node:crypto')
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const swaggerUi = require('swagger-ui-express')
const { buildOpenApiSpec } = require('./openapi')
const rateLimit = require('express-rate-limit')
const {
  CreateColorSchema,
  UpdateColorSchema,
  STRICT_NAME_REGEX,
  STRICT_NAME_MSG,
  normalizeColorName
} = require('@color-app/shared')

const app = express()
app.disable('x-powered-by')
// Behind Vercel's proxy: trust the first hop so req.ip (and the rate limiter) see the real client IP.
app.set('trust proxy', 1)
const createColorLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: Number.parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  // Vercel sends both Forwarded and X-Forwarded-For; with trust proxy set, req.ip
  // comes from X-Forwarded-For, so the Forwarded-header warning is just noise.
  validate: { forwardedHeader: false }
})

// Validation schemas imported from @color-app/shared (single source of truth).
// CreateColorSchema validates POST bodies; UpdateColorSchema validates PUT bodies.
// STRICT_NAME_REGEX / STRICT_NAME_MSG are also used for path-param validation below.

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors()) // Enable CORS for all origins
app.use(express.json()) // Parse incoming JSON request bodies

// Middleware to catch body-parser errors and return JSON instead of HTML
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large' })
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON', details: err.message })
  }
  next(err)
})

// ---------------------------------------------------------------------------
// Swagger / OpenAPI configuration
// ---------------------------------------------------------------------------

// Built from the shared Zod schemas; see ./openapi.js
const swaggerSpec = buildOpenApiSpec()

/**
 * Returns middleware that answers 405 Method Not Allowed (with an Allow header)
 * for any method not listed, instead of letting the request fall through to 404.
 */
const allowMethods = (path, methods) => (req, res, next) => {
  if (methods.includes(req.method)) return next()
  res.setHeader('Allow', methods.join(', '))
  return res.status(405).json({ error: `Method ${req.method} not allowed on ${path}` })
}

// Serve Swagger UI at /api-docs (with 405 handler)
app.all('/api-docs', allowMethods('/api-docs', ['GET']))
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec))

// Serve OpenAPI spec as JSON at /openapi.json (with 405 handler)
app.all('/openapi.json', allowMethods('/openapi.json', ['GET']))
app.get('/openapi.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json')
  res.send(swaggerSpec)
})

// ---------------------------------------------------------------------------
// MongoDB connection
// ---------------------------------------------------------------------------

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/colorsdb'

// Define Color Schema
const colorSchema = new mongoose.Schema({
  name: { type: String, unique: true },
  hex: String
})

const Color = mongoose.model('Color', colorSchema)

// ---------------------------------------------------------------------------
// Seed initial data
// ---------------------------------------------------------------------------

/**
 * Populates the database with a default set of colors.
 * Runs on every server startup to ensure a clean, predictable state.
 */
const seedDatabase = async () => {
  const defaultColors = [
    { name: 'Turquoise', hex: '#1abc9c' },
    { name: 'Red', hex: '#e74c3c' },
    { name: 'Yellow', hex: '#f1c40f' }
  ]

  try {
    // Clear and re-seed the DB on startup
    await Color.deleteMany({})
    await Color.insertMany(defaultColors)
    console.log('Database seeded with default colors')
  } catch (error) {
    // Stryker disable next-line all: error logging only
    console.error('Error seeding database:', error)
    throw error
  }
}

// Stryker disable all: infrastructure-only code, not testable in unit tests
// Connect to MongoDB (only when run directly, not when imported by tests)
/* istanbul ignore next */
if (require.main === module) {
  mongoose
    .connect(MONGO_URI)
    .then(async () => {
      console.log(`Connected to MongoDB at ${MONGO_URI}`)
      await seedDatabase()
    })
    .catch((err) => console.error('Could not connect to MongoDB:', err))
}
// Stryker restore all

// ===========================================================================
// API Endpoints
// ===========================================================================

// Constant-time comparison: response time does not leak how much of the token
// matched. timingSafeEqual requires equal lengths, so check that first (only the
// length can leak, which is standard for this pattern).
const tokensMatch = (provided, expected) => {
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

// Validates the Bearer token in the Authorization header against RESEED_API_TOKEN env var.
const authenticateApiToken = (req, res, next) => {
  const expected = process.env.RESEED_API_TOKEN
  const authHeader = req.headers.authorization
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (!token || !expected || !tokensMatch(token, expected)) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  next()
}

// Strict method validation, placed BEFORE the routes so unsupported methods
// get 405 Method Not Allowed instead of 404 Not Found.
app.all('/api/colors', allowMethods('/api/colors', ['GET', 'POST']))
app.all('/api/colors/:name', allowMethods('/api/colors/:name', ['GET', 'PUT', 'DELETE']))
app.all('/api/reseed', allowMethods('/api/reseed', ['POST']))

// ---------------------------------------------------------------------------
// GET /api/colors – List all colors
// ---------------------------------------------------------------------------

app.get('/api/colors', async (req, res) => {
  try {
    // Return all colors sorted alphabetically by name, hiding internal MongoDB __v and _id
    const colors = await Color.find({}, { _id: 0, __v: 0 }).sort({ name: 1 })
    res.json(colors)
  } catch {
    res.status(500).json({ error: 'Error fetching colors' })
  }
})

// ---------------------------------------------------------------------------
// GET /api/colors/:name – Get a single color by name
// ---------------------------------------------------------------------------
app.get('/api/colors/:name', async (req, res) => {
  try {
    const name = normalizeColorName(req.params.name.replaceAll('+', ' '))
    if (!STRICT_NAME_REGEX.test(name)) {
      return res.status(400).json({ error: STRICT_NAME_MSG })
    }
    const color = await Color.findOne({ name: String(name) }, { _id: 0, __v: 0 })
    if (!color) {
      return res.status(404).json({ error: 'Color not found' })
    }
    res.json(color)
  } catch {
    res.status(500).json({ error: 'Failed to fetch color' })
  }
})

// ---------------------------------------------------------------------------
// POST /api/colors – Create a new color
// ---------------------------------------------------------------------------

app.post('/api/colors', createColorLimiter, async (req, res) => {
  try {
    const parseResult = CreateColorSchema.safeParse(req.body)
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.issues[0].message })
    }
    const name = normalizeColorName(parseResult.data.name)
    const { hex } = parseResult.data

    // Prevent duplicate color names
    const existing = await Color.findOne({ name: String(name) })
    if (existing) {
      return res.status(409).json({ error: `Color "${name}" already exists` })
    }

    // Create and persist the new color
    const color = await Color.create({ name: String(name), hex: String(hex) })

    // Return the created color without internal fields
    res.status(201).json({ name: color.name, hex: color.hex })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: `Color "${req.body.name}" already exists` })
    }
    // Stryker disable next-line all: error logging only
    console.error('POST /api/colors error:', error)
    res.status(500).json({ error: 'Failed to create color' })
  }
})

// ---------------------------------------------------------------------------
// PUT /api/colors/:name – Update an existing color
// ---------------------------------------------------------------------------

app.put('/api/colors/:name', async (req, res) => {
  try {
    const currentName = normalizeColorName(req.params.name.replaceAll('+', ' '))
    if (!STRICT_NAME_REGEX.test(currentName)) {
      return res.status(400).json({ error: STRICT_NAME_MSG })
    }
    const parseResult = UpdateColorSchema.safeParse(req.body)
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.issues[0].message })
    }
    const name = parseResult.data.name !== undefined ? normalizeColorName(parseResult.data.name) : undefined
    const { hex } = parseResult.data

    // Find the existing color by its current name
    const color = await Color.findOne({ name: String(currentName) })
    if (!color) {
      return res.status(404).json({ error: 'Color not found' })
    }

    // Apply updates
    if (typeof name === 'string') color.name = name
    if (typeof hex === 'string') color.hex = hex

    // Save and return protected document
    await color.save()
    const result = { name: color.name, hex: color.hex }
    res.json(result)
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: `Color "${req.body.name}" already exists` })
    }
    // Stryker disable next-line all: error logging only
    console.error('PUT /api/colors/:name error:', error)
    res.status(500).json({ error: 'Failed to update color' })
  }
})

// ---------------------------------------------------------------------------
// DELETE /api/colors/:name – Delete a color
// ---------------------------------------------------------------------------

app.delete('/api/colors/:name', async (req, res) => {
  try {
    const name = normalizeColorName(req.params.name.replaceAll('+', ' '))
    if (!STRICT_NAME_REGEX.test(name)) {
      return res.status(400).json({ error: STRICT_NAME_MSG })
    }
    const color = await Color.findOneAndDelete({ name: String(name) })

    if (!color) {
      return res.status(404).json({ error: 'Color not found' })
    }

    res.json({ message: `Color "${name}" deleted successfully` })
  } catch {
    res.status(500).json({ error: 'Failed to delete color' })
  }
})

// ---------------------------------------------------------------------------
// POST /api/reseed – Reset database to default seed state (test utility)
// ---------------------------------------------------------------------------

app.post('/api/reseed', authenticateApiToken, async (req, res) => {
  try {
    await seedDatabase()
    res.json({ message: 'Database reseeded successfully' })
  } catch {
    res.status(500).json({ error: 'Failed to reseed database' })
  }
})

// ---------------------------------------------------------------------------
// Start the server
// ---------------------------------------------------------------------------

// Stryker disable all: infrastructure-only code, not testable in unit tests
const PORT = process.env.PORT || 5001
/* istanbul ignore next */
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`)
    console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`)
  })
}
// Stryker restore all

module.exports = { app, seedDatabase, authenticateApiToken, Color, mongoose, MONGO_URI, swaggerSpec }
