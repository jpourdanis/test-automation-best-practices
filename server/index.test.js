/* global describe, it, expect, jest, beforeAll, beforeEach, afterAll, afterEach */
const request = require('supertest')
const { MongoMemoryServer } = require('mongodb-memory-server')
const mongoose = require('mongoose')
// mongodb driver >=7.6 loads `os` with a dynamic import('os'), which fails
// silently under Jest and leaves the handshake metadata empty; the server then
// rejects the connection ("Missing required sub-document 'driver'"). Pass the
// adapter explicitly until NODE-7832 ships.
const mongooseOptions = { runtimeAdapters: { os: require('node:os') } }

let app, seedDatabase, Color, mongoServer

describe('Server Unit Tests', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create()
    const uri = mongoServer.getUri()
    await mongoose.connect(uri, mongooseOptions)

    // Import after mongoose is connected so the app uses our in-memory DB
    const server = require('./index')
    app = server.app
    seedDatabase = server.seedDatabase
    Color = server.Color
  })

  beforeEach(async () => {
    await seedDatabase()
  })

  afterAll(async () => {
    await mongoose.disconnect()
    await mongoServer.stop()
  })

  // =========================================================================
  // GET /api/colors
  // =========================================================================
  describe('GET /api/colors', () => {
    it('returns all seeded colors with correct names and hex values', async () => {
      const res = await request(app).get('/api/colors')
      expect(res.status).toBe(200)
      expect(res.body).toHaveLength(3)

      const names = res.body.map((c) => c.name)
      const hexes = res.body.map((c) => c.hex)
      expect(names).toContain('Turquoise')
      expect(names).toContain('Red')
      expect(names).toContain('Yellow')
      expect(hexes).toContain('#1abc9c')
      expect(hexes).toContain('#e74c3c')
      expect(hexes).toContain('#f1c40f')
    })

    it('does not expose _id or __v fields', async () => {
      const res = await request(app).get('/api/colors')
      expect(res.status).toBe(200)
      res.body.forEach((color) => {
        expect(color).not.toHaveProperty('_id')
        expect(color).not.toHaveProperty('__v')
        expect(color).toHaveProperty('name')
        expect(color).toHaveProperty('hex')
      })
    })

    it('returns an empty array when no colors exist', async () => {
      await Color.deleteMany({})
      const res = await request(app).get('/api/colors')
      expect(res.status).toBe(200)
      expect(res.body).toEqual([])
    })

    it('returns JSON content type', async () => {
      const res = await request(app).get('/api/colors')
      expect(res.headers['content-type']).toMatch(/json/)
    })

    it('returns colors sorted alphabetically by name', async () => {
      const res = await request(app).get('/api/colors')
      expect(res.status).toBe(200)
      const names = res.body.map((c) => c.name)
      expect(names).toEqual(['Red', 'Turquoise', 'Yellow'])
    })
  })

  // =========================================================================
  // GET /api/colors/:name
  // =========================================================================
  describe('GET /api/colors/:name', () => {
    it('returns a single color by name with correct fields', async () => {
      const res = await request(app).get('/api/colors/Red')
      expect(res.status).toBe(200)
      expect(res.body.name).toBe('Red')
      expect(res.body.hex).toBe('#e74c3c')
      expect(res.body).not.toHaveProperty('_id')
      expect(res.body).not.toHaveProperty('__v')
    })

    it('returns Turquoise color correctly', async () => {
      const res = await request(app).get('/api/colors/Turquoise')
      expect(res.status).toBe(200)
      expect(res.body.name).toBe('Turquoise')
      expect(res.body.hex).toBe('#1abc9c')
    })

    it('returns Yellow color correctly', async () => {
      const res = await request(app).get('/api/colors/Yellow')
      expect(res.status).toBe(200)
      expect(res.body.name).toBe('Yellow')
      expect(res.body.hex).toBe('#f1c40f')
    })

    it('returns 404 for a non-existent color', async () => {
      const res = await request(app).get('/api/colors/NonExistent')
      expect(res.status).toBe(404)
      expect(res.body.error).toBe('Color not found')
    })

    it('is case-sensitive', async () => {
      const res = await request(app).get('/api/colors/red')
      expect(res.status).toBe(404)
      expect(res.body.error).toBe('Color not found')
    })

    it('returns 400 for invalid name in path (regex check)', async () => {
      const res = await request(app).get('/api/colors/!!Invalid!!')
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(
        'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'
      )
    })
  })

  // =========================================================================
  // POST /api/colors
  // =========================================================================
  describe('POST /api/colors', () => {
    it('creates a new color and returns 201 with correct body', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'Blue', hex: '#3498db' })
      expect(res.status).toBe(201)
      expect(res.body.name).toBe('Blue')
      expect(res.body.hex).toBe('#3498db')
      expect(res.body).not.toHaveProperty('_id')
      expect(res.body).not.toHaveProperty('__v')

      // Verify it was actually persisted
      const check = await request(app).get('/api/colors/Blue')
      expect(check.status).toBe(200)
      expect(check.body.name).toBe('Blue')
      expect(check.body.hex).toBe('#3498db')
    })

    it('returns 409 for a duplicate color name with descriptive error', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'Red', hex: '#ff0000' })
      expect(res.status).toBe(409)
      expect(res.body.error).toBe('Color "Red" already exists')
    })

    it('returns 400 when name is missing', async () => {
      const res = await request(app).post('/api/colors').send({ hex: '#aabbcc' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Invalid input: expected string, received undefined')
    })

    it('returns 400 when hex is missing', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'Magenta' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Invalid input: expected string, received undefined')
    })

    it('returns 400 for invalid hex format (no hash)', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'BadHex', hex: 'aabbcc' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('hex must be a valid 6-digit hex format (e.g., #1abc9c)')
    })

    it('returns 400 for invalid hex format (too short)', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'Short', hex: '#abc' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('hex must be a valid 6-digit hex format (e.g., #1abc9c)')
    })

    it('returns 400 for extra unknown fields (strict schema)', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'Orange', hex: '#e67e22', extra: 'field' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Unrecognized key: "extra"')
    })

    it('returns 400 for name with only spaces', async () => {
      const res = await request(app).post('/api/colors').send({ name: '   ', hex: '#aabbcc' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(
        'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'
      )
    })

    it('returns 400 for name with special characters', async () => {
      const res = await request(app).post('/api/colors').send({ name: '@#$!', hex: '#aabbcc' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(
        'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'
      )
    })

    it('returns 400 for name with whitespace', async () => {
      const res = await request(app).post('/api/colors').send({ name: '  Green  ', hex: '#2ecc71' })
      expect(res.status).toBe(400)
    })

    it('returns 400 for completely empty body', async () => {
      const res = await request(app).post('/api/colors').send({})
      expect(res.status).toBe(400)
      // Name is required should be the first error
      expect(res.body.error).toBe('Invalid input: expected string, received undefined')
    })

    it('accepts names with alphanumeric characters and spaces', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'Light Blue 2', hex: '#add8e6' })
      expect(res.status).toBe(201)
      expect(res.body.name).toBe('Light Blue 2')
    })

    it('accepts single alphanumeric characters as names', async () => {
      const res1 = await request(app).post('/api/colors').send({ name: 'A', hex: '#123456' })
      expect(res1.status).toBe(201)
      const res2 = await request(app).post('/api/colors').send({ name: '1', hex: '#654321' })
      expect(res2.status).toBe(201)
    })

    it('rejects names with the + character (+ encodes as space in URLs, causing lookup mismatches)', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'Red+Blue', hex: '#800080' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(
        'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'
      )
    })

    it('applies the createColorLimiter rate limit headers', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'RateLimitTest', hex: '#123456' })
      expect(res.headers['x-ratelimit-limit']).toBe('100')
      expect(res.headers['x-ratelimit-remaining']).toBeDefined()
    })
  })

  // =========================================================================
  // PUT /api/colors/:name
  // =========================================================================
  describe('PUT /api/colors/:name', () => {
    it('updates the hex of an existing color', async () => {
      const res = await request(app).put('/api/colors/Red').send({ hex: '#ff0000' })
      expect(res.status).toBe(200)
      expect(res.body.name).toBe('Red')
      expect(res.body.hex).toBe('#ff0000')
      expect(res.body).not.toHaveProperty('_id')
      expect(res.body).not.toHaveProperty('__v')

      // Verify the update persisted
      const check = await request(app).get('/api/colors/Red')
      expect(check.body.hex).toBe('#ff0000')
    })

    it('does not change name when updating only hex', async () => {
      const res = await request(app).put('/api/colors/Red').send({ hex: '#0000ff' })
      expect(res.status).toBe(200)
      expect(res.body.name).toBe('Red')
      expect(res.body.hex).toBe('#0000ff')
    })

    it('updates the name of an existing color and preserves hex', async () => {
      const res = await request(app).put('/api/colors/Red').send({ name: 'Crimson' })
      expect(res.status).toBe(200)
      expect(res.body.name).toBe('Crimson')
      expect(res.body.hex).toBe('#e74c3c') // Original hex for Red

      // Old name should not exist anymore
      const old = await request(app).get('/api/colors/Red')
      expect(old.status).toBe(404)
      // New name should exist
      const newColor = await request(app).get('/api/colors/Crimson')
      expect(newColor.status).toBe(200)
      expect(newColor.body.hex).toBe('#e74c3c')
    })

    it('updates both name and hex simultaneously', async () => {
      const res = await request(app).put('/api/colors/Red').send({ name: 'Scarlet', hex: '#ff2400' })
      expect(res.status).toBe(200)
      expect(res.body.name).toBe('Scarlet')
      expect(res.body.hex).toBe('#ff2400')
    })

    it('returns 404 for a non-existent color', async () => {
      const res = await request(app).put('/api/colors/NonExistent').send({ hex: '#000000' })
      expect(res.status).toBe(404)
      expect(res.body.error).toBe('Color not found')
    })

    it('returns 400 when no fields are provided (empty body)', async () => {
      const res = await request(app).put('/api/colors/Red').send({})
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('At least one field to update must be provided')
    })

    it('returns 400 for invalid hex on update', async () => {
      const res = await request(app).put('/api/colors/Red').send({ hex: 'badhex' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('hex must be a valid 6-digit hex format')
    })

    it('returns 400 for extra unknown fields (strict schema)', async () => {
      const res = await request(app).put('/api/colors/Red').send({ hex: '#ff0000', extra: 'field' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Unrecognized key: "extra"')
    })

    it('returns 400 for invalid name with special characters', async () => {
      const res = await request(app).put('/api/colors/Red').send({ name: '@invalid!' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(
        'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'
      )
    })

    it('returns 400 for invalid name in path (regex check)', async () => {
      const res = await request(app).put('/api/colors/!!Invalid!!').send({ hex: '#123456' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(
        'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'
      )
    })

    it('returns 400 for invalid current name format in URL', async () => {
      const res = await request(app).put('/api/colors/invalid!@#').send({ hex: '#000000' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(
        'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'
      )
    })
  })

  // =========================================================================
  // DELETE /api/colors/:name
  // =========================================================================
  describe('DELETE /api/colors/:name', () => {
    it('deletes an existing color and returns success message', async () => {
      const res = await request(app).delete('/api/colors/Yellow')
      expect(res.status).toBe(200)
      expect(res.body.message).toBe('Color "Yellow" deleted successfully')

      // Verify it is actually gone
      const check = await request(app).get('/api/colors/Yellow')
      expect(check.status).toBe(404)

      // Verify other colors still exist
      const all = await request(app).get('/api/colors')
      expect(all.body).toHaveLength(2)
    })

    it('returns 404 for a non-existent color', async () => {
      const res = await request(app).delete('/api/colors/NonExistent')
      expect(res.status).toBe(404)
      expect(res.body.error).toBe('Color not found')
    })

    it('cannot delete the same color twice', async () => {
      await request(app).delete('/api/colors/Red')
      const res = await request(app).delete('/api/colors/Red')
      expect(res.status).toBe(404)
      expect(res.body.error).toBe('Color not found')
    })

    it('returns 400 for invalid name in path (regex check)', async () => {
      const res = await request(app).delete('/api/colors/!!Invalid!!')
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(
        'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'
      )
    })
  })

  // =========================================================================
  // 405 Method Not Allowed
  // =========================================================================
  describe('405 Method Not Allowed', () => {
    it('returns 405 for PATCH on /api/colors', async () => {
      const res = await request(app).patch('/api/colors')
      expect(res.status).toBe(405)
      expect(res.body.error).toBe('Method PATCH not allowed on /api/colors')
    })

    it('returns 405 for PATCH on /api/colors/:name', async () => {
      const res = await request(app).patch('/api/colors/Red')
      expect(res.status).toBe(405)
      expect(res.body.error).toBe('Method PATCH not allowed on /api/colors/:name')
    })

    it('returns 405 for POST, PUT, DELETE on /openapi.json', async () => {
      const methods = ['post', 'put', 'delete']
      for (const method of methods) {
        const res = await request(app)[method]('/openapi.json')
        expect(res.status).toBe(405)
        expect(res.body.error).toBe(`Method ${method.toUpperCase()} not allowed on /openapi.json`)
        expect(res.headers.allow).toBe('GET')
      }
    })

    it('returns 405 for POST, PUT, DELETE on /api-docs', async () => {
      const methods = ['post', 'put', 'delete']
      for (const method of methods) {
        const res = await request(app)[method]('/api-docs')
        expect(res.status).toBe(405)
        expect(res.body.error).toBe(`Method ${method.toUpperCase()} not allowed on /api-docs`)
        expect(res.headers.allow).toBe('GET')
      }
    })

    it('sets the Allow header on /api/colors with correct methods', async () => {
      const res = await request(app).patch('/api/colors')
      expect(res.status).toBe(405)
      expect(res.headers.allow).toBe('GET, POST')
    })

    it('sets the Allow header on /api/colors/:name with correct methods', async () => {
      const res = await request(app).patch('/api/colors/Red')
      expect(res.status).toBe(405)
      expect(res.headers.allow).toBe('GET, PUT, DELETE')
    })

    it('does not return 405 for allowed GET method on /api/colors', async () => {
      const res = await request(app).get('/api/colors')
      expect(res.status).toBe(200)
    })

    it('does not return 405 for allowed POST method on /api/colors', async () => {
      const res = await request(app).post('/api/colors').send({ name: 'AllowedMethod', hex: '#123456' })
      expect(res.status).toBe(201)
    })

    it('does not return 405 for allowed GET method on /api/colors/:name', async () => {
      const res = await request(app).get('/api/colors/Red')
      expect(res.status).toBe(200)
    })

    it('does not return 405 for allowed PUT method on /api/colors/:name', async () => {
      const res = await request(app).put('/api/colors/Red').send({ hex: '#123456' })
      expect(res.status).toBe(200)
    })

    it('does not return 405 for allowed DELETE method on /api/colors/:name', async () => {
      const res = await request(app).delete('/api/colors/Red')
      expect(res.status).toBe(200)
    })
  })

  // =========================================================================
  // POST /api/reseed
  // =========================================================================
  describe('POST /api/reseed', () => {
    const validToken = 'test-reseed-secret'

    beforeEach(() => {
      process.env.RESEED_API_TOKEN = validToken
    })

    afterEach(() => {
      delete process.env.RESEED_API_TOKEN
    })

    it('returns 200 and reseeds the database with a valid token', async () => {
      await Color.create({ name: 'Extra', hex: '#ffffff' })
      expect(await Color.countDocuments()).toBe(4)

      const res = await request(app).post('/api/reseed').set('Authorization', `Bearer ${validToken}`)

      expect(res.status).toBe(200)
      expect(res.body.message).toBe('Database reseeded successfully')
      expect(await Color.countDocuments()).toBe(3)

      const names = (await Color.find({}, { _id: 0, __v: 0 }).lean()).map((c) => c.name)
      expect(names).toEqual(expect.arrayContaining(['Turquoise', 'Red', 'Yellow']))
      expect(names).not.toContain('Extra')
    })

    it('returns 401 when Authorization header is missing', async () => {
      const res = await request(app).post('/api/reseed')
      expect(res.status).toBe(401)
      expect(res.body.error).toBe('Unauthorized')
    })

    it('returns 401 when token is incorrect', async () => {
      const res = await request(app).post('/api/reseed').set('Authorization', 'Bearer wrong-token')
      expect(res.status).toBe(401)
      expect(res.body.error).toBe('Unauthorized')
    })

    it('returns 401 for near-miss tokens of different and equal length', async () => {
      const sameLengthWrong = validToken.slice(0, -1) + 'X'
      for (const token of [validToken.slice(0, -1), validToken + 'x', sameLengthWrong]) {
        const res = await request(app).post('/api/reseed').set('Authorization', `Bearer ${token}`)
        expect(res.status).toBe(401)
        expect(res.body.error).toBe('Unauthorized')
      }
    })

    it('returns 401 when Bearer scheme prefix is missing', async () => {
      const res = await request(app).post('/api/reseed').set('Authorization', validToken)
      expect(res.status).toBe(401)
      expect(res.body.error).toBe('Unauthorized')
    })

    it('returns 401 when RESEED_API_TOKEN is not configured', async () => {
      delete process.env.RESEED_API_TOKEN
      const res = await request(app).post('/api/reseed').set('Authorization', `Bearer ${validToken}`)
      expect(res.status).toBe(401)
      expect(res.body.error).toBe('Unauthorized')
    })

    it('returns 405 for GET on /api/reseed', async () => {
      const res = await request(app).get('/api/reseed')
      expect(res.status).toBe(405)
      expect(res.body.error).toBe('Method GET not allowed on /api/reseed')
      expect(res.headers.allow).toBe('POST')
    })

    it('returns 405 for PUT on /api/reseed', async () => {
      const res = await request(app).put('/api/reseed')
      expect(res.status).toBe(405)
      expect(res.body.error).toBe('Method PUT not allowed on /api/reseed')
      expect(res.headers.allow).toBe('POST')
    })

    it('returns 500 when seedDatabase throws', async () => {
      jest.spyOn(Color, 'deleteMany').mockRejectedValueOnce(new Error('DB Error'))
      jest.spyOn(console, 'error').mockImplementation(() => {})
      const res = await request(app).post('/api/reseed').set('Authorization', `Bearer ${validToken}`)
      expect(res.status).toBe(500)
      expect(res.body.error).toBe('Failed to reseed database')
      jest.restoreAllMocks()
    })
  })

  // =========================================================================
  // Seed database
  // =========================================================================
  describe('seedDatabase', () => {
    it('clears existing colors and re-seeds with 3 defaults', async () => {
      // Add an extra color
      await Color.create({ name: 'Extra', hex: '#ffffff' })
      const before = await Color.countDocuments()
      expect(before).toBe(4)

      // Re-seed
      await seedDatabase()
      const after = await Color.countDocuments()
      expect(after).toBe(3)

      // Verify exact contents
      const colors = await Color.find({}, { _id: 0, __v: 0 }).lean()
      const names = colors.map((c) => c.name)
      expect(names).toContain('Turquoise')
      expect(names).toContain('Red')
      expect(names).toContain('Yellow')
      expect(names).not.toContain('Extra')
    })
  })

  // =========================================================================
  // OpenAPI / Swagger
  // =========================================================================
  describe('OpenAPI endpoints', () => {
    it('serves the OpenAPI JSON spec with exact metadata', async () => {
      const res = await request(app).get('/openapi.json')
      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toBe('application/json; charset=utf-8')
      expect(res.body.openapi).toBe('3.0.0')
      expect(res.body.info.title).toBe('Colors API')
      expect(res.body.info.version).toBe('1.0.0')
      expect(res.body.info.description).toBe(
        'A simple CRUD API for managing colors, backed by MongoDB. ' +
          'This API is used by the Test Automation Best Practices demo application.'
      )
      expect(res.body.paths).toHaveProperty('/api/colors')
      expect(res.body.paths).toHaveProperty('/api/colors/{name}')
    })

    it('serves Swagger UI as HTML', async () => {
      const res = await request(app).get('/api-docs/')
      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toMatch(/html/)
    })

    it('spec includes component schemas', async () => {
      const res = await request(app).get('/openapi.json')
      expect(res.body.components.schemas).toHaveProperty('Color')
      expect(res.body.components.schemas).toHaveProperty('UpdateColor')
      expect(res.body.components.schemas).toHaveProperty('Error')
    })

    it('has exact application/json content-type', async () => {
      const res = await request(app).get('/openapi.json')
      expect(res.headers['content-type']).toBe('application/json; charset=utf-8')
    })
  })

  // =========================================================================
  // Middleware - CORS and JSON parsing
  // =========================================================================
  describe('Middleware', () => {
    it('includes CORS headers', async () => {
      const res = await request(app).get('/api/colors')
      expect(res.headers['access-control-allow-origin']).toBe('*')
    })

    it('does not include X-Powered-By header', async () => {
      const res = await request(app).get('/api/colors')
      expect(res.headers['x-powered-by']).toBeUndefined()
    })

    it('handles non-JSON content type gracefully on POST', async () => {
      const res = await request(app).post('/api/colors').set('Content-Type', 'text/plain').send('not json')
      // Should return 400 (validation fails)
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Invalid input: expected object, received undefined')
    })

    it('returns 400 for malformed JSON body', async () => {
      const res = await request(app)
        .post('/api/colors')
        .set('Content-Type', 'application/json')
        .send('{"name": "Broken", "hex": "#123456",}') // Trailing comma makes it invalid JSON
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Invalid JSON')
      expect(res.body.details).toBeDefined()
    })

    it('returns 413 for payload too large', async () => {
      // Generate a large string (> 100kb default limit)
      const largeString = 'a'.repeat(1024 * 101)
      const res = await request(app)
        .post('/api/colors')
        .set('Content-Type', 'application/json')
        .send({ name: 'Large', hex: '#123456', data: largeString })
      expect(res.status).toBe(413)
      expect(res.body.error).toBe('Payload too large')
    })

    it('JSON error middleware passes non-syntax errors to next()', async () => {
      // Send invalid gzip data so body-parser throws a decompression error
      // This error is a Z_DATA_ERROR, not a SyntaxError, so it should fall through to next(err)
      const res = await request(app)
        .post('/api/colors')
        .set('Content-Type', 'application/json')
        .set('Content-Encoding', 'gzip')
        .send(Buffer.from('not valid gzip data'))

      // The default express error handler will catch it and return 500 or 400
      expect(res.status).toBeGreaterThanOrEqual(400)
      // Since it fell through our custom handler, it won't have the custom JSON error format
      if (res.body) {
        expect(res.body.error).toBeUndefined()
      }
    })

    it('JSON error middleware ignores SyntaxError with status != 400', async () => {
      app.get('/test-syntax-500', (req, res, next) => {
        const err = new SyntaxError('Syntax but 500')
        err.status = 500
        err.body = {}
        next(err)
      })
      const res = await request(app).get('/test-syntax-500')
      expect(res.status).toBe(500)
      // Verify it's NOT our custom JSON error
      expect(res.body.error).toBeUndefined()
    })

    it('JSON error middleware ignores SyntaxError without body', async () => {
      app.get('/test-syntax-no-body', (req, res, next) => {
        const err = new SyntaxError('Syntax but no body')
        err.status = 400
        next(err)
      })
      const res = await request(app).get('/test-syntax-no-body')
      expect(res.status).toBe(400)
      // Verify it's NOT our custom JSON error
      expect(res.body.error).toBeUndefined()
    })
  })

  // =========================================================================
  // Error Handling (Catch Blocks)
  // =========================================================================
  describe('Error Handling', () => {
    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('GET /api/colors returns 500 when database fails', async () => {
      jest.spyOn(Color, 'find').mockReturnValue({ sort: jest.fn().mockRejectedValue(new Error('DB Error')) })
      const res = await request(app).get('/api/colors')
      expect(res.status).toBe(500)
      expect(res.body.error).toBe('Error fetching colors')
    })

    it('GET /api/colors/:name returns 500 when database fails', async () => {
      jest.spyOn(Color, 'findOne').mockRejectedValue(new Error('DB Error'))
      const res = await request(app).get('/api/colors/Red')
      expect(res.status).toBe(500)
      expect(res.body.error).toBe('Failed to fetch color')
    })

    it('POST /api/colors returns 500 when database fails (findOne)', async () => {
      jest.spyOn(Color, 'findOne').mockRejectedValue(new Error('DB Error'))
      const res = await request(app).post('/api/colors').send({ name: 'Purple', hex: '#800080' })
      expect(res.status).toBe(500)
      expect(res.body.error).toBe('Failed to create color')
    })

    it('POST /api/colors returns 500 when database fails (create)', async () => {
      jest.spyOn(Color, 'findOne').mockResolvedValue(null)
      jest.spyOn(Color, 'create').mockRejectedValue(new Error('DB Error'))
      const res = await request(app).post('/api/colors').send({ name: 'Purple', hex: '#800080' })
      expect(res.status).toBe(500)
      expect(res.body.error).toBe('Failed to create color')
    })

    it('POST /api/colors returns 409 when database throws duplicate key error (code 11000)', async () => {
      jest.spyOn(Color, 'findOne').mockResolvedValue(null)
      const error = new Error('Duplicate key')
      error.code = 11000
      jest.spyOn(Color, 'create').mockRejectedValue(error)
      const res = await request(app).post('/api/colors').send({ name: 'Purple', hex: '#800080' })
      expect(res.status).toBe(409)
      expect(res.body.error).toBe('Color "Purple" already exists')
    })

    it('PUT /api/colors/:name returns 500 when database fails', async () => {
      jest.spyOn(Color, 'findOne').mockRejectedValue(new Error('DB Error'))
      const res = await request(app).put('/api/colors/Red').send({ hex: '#ff0000' })
      expect(res.status).toBe(500)
      expect(res.body.error).toBe('Failed to update color')
    })

    it('PUT /api/colors/:name returns 409 when database throws duplicate key error (code 11000) on save', async () => {
      const mockColor = { name: 'Red', hex: '#ff0000', save: jest.fn() }
      const error = new Error('Duplicate key')
      error.code = 11000
      mockColor.save.mockRejectedValue(error)
      jest.spyOn(Color, 'findOne').mockResolvedValue(mockColor)
      const res = await request(app).put('/api/colors/Red').send({ name: 'NewRed' })
      expect(res.status).toBe(409)
      expect(res.body.error).toBe('Color "NewRed" already exists')
    })

    it('DELETE /api/colors/:name returns 500 when database fails', async () => {
      jest.spyOn(Color, 'findOneAndDelete').mockRejectedValue(new Error('DB Error'))
      const res = await request(app).delete('/api/colors/Red')
      expect(res.status).toBe(500)
      expect(res.body.error).toBe('Failed to delete color')
    })

    it('seedDatabase logs error and re-throws when database fails', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      jest.spyOn(Color, 'deleteMany').mockRejectedValue(new Error('DB Error'))

      await expect(seedDatabase()).rejects.toThrow('DB Error')

      expect(consoleErrorSpy).toHaveBeenCalledWith('Error seeding database:', expect.any(Error))
      consoleErrorSpy.mockRestore()
    })
  })

  // =========================================================================
  // Surviving Mutants & Edge Cases
  // =========================================================================
  describe('Surviving Mutants & Edge Cases', () => {
    describe('Logs', () => {
      it('seedDatabase logs success message', async () => {
        const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
        await seedDatabase()
        expect(consoleLogSpy).toHaveBeenCalledWith('Database seeded with default colors')
        consoleLogSpy.mockRestore()
      })
    })

    describe('Infrastructure', () => {
      it('uses MONGO_URI from environment if available', () => {
        const originalUri = process.env.MONGO_URI
        const testUri = 'mongodb://test-server:27017/testdb'
        process.env.MONGO_URI = testUri
        jest.resetModules()

        const { MONGO_URI } = require('./index')
        expect(MONGO_URI).toBe(testUri)

        // Cleanup
        process.env.MONGO_URI = originalUri
      })

      it('uses default MONGO_URI when process.env.MONGO_URI is missing', () => {
        const originalUri = process.env.MONGO_URI
        delete process.env.MONGO_URI

        // Mock dotenv before requiring to prevent it from loading .env again
        const dotenv = require('dotenv')
        jest.spyOn(dotenv, 'config').mockImplementation(() => ({}))

        jest.resetModules()

        // We need to re-mock dotenv after resetModules for it to affect index.js
        jest.doMock('dotenv', () => ({ config: () => ({}) }))

        const { MONGO_URI } = require('./index')
        expect(MONGO_URI).toBe('mongodb://localhost:27017/colorsdb')

        // Cleanup
        jest.unmock('dotenv')
        process.env.MONGO_URI = originalUri
      })
    })

    describe('Regex & Validation', () => {
      it('STRICT_NAME_REGEX kills mutants on start/end/middle characters', async () => {
        // Mutant: starts with anything (removing ^)
        const res1 = await request(app).post('/api/colors').send({ name: '! Invalid', hex: '#123456' })
        expect(res1.status).toBe(400)

        // Mutant: ends with anything (removing $)
        const res2 = await request(app).post('/api/colors').send({ name: 'Invalid !', hex: '#123456' })
        expect(res2.status).toBe(400)

        // Mutant: first required char is optional
        const res3 = await request(app).post('/api/colors').send({ name: ' ', hex: '#123456' })
        expect(res3.status).toBe(400)

        // Leading space should fail (kills mutants that loosen the regex)
        const res4 = await request(app).post('/api/colors').send({ name: ' Name', hex: '#123456' })
        expect(res4.status).toBe(400)

        // Trailing space should fail
        const res5 = await request(app).post('/api/colors').send({ name: 'Name ', hex: '#123456' })
        expect(res5.status).toBe(400)
      })

      it('STRICT_NAME_REGEX kills mutants by testing multiple spaces in the middle and rejecting pluses', async () => {
        // Multiple spaces in the middle should pass
        const res1 = await request(app).post('/api/colors').send({ name: 'Red  Blue', hex: '#123456' })
        expect(res1.status).toBe(201)
        // + is no longer allowed: it encodes as space in URL paths causing lookup mismatches
        const res2 = await request(app).post('/api/colors').send({ name: 'Red++Blue', hex: '#123456' })
        expect(res2.status).toBe(400)
        const res3 = await request(app).post('/api/colors').send({ name: 'A + B', hex: '#123456' })
        expect(res3.status).toBe(400)
      })

      it('STRICT_NAME_REGEX is strict on forbidden special characters in the middle', async () => {
        const forbidden = ['Red$Blue', 'Red_Blue', 'Red.Blue', 'Red!Blue']
        for (const name of forbidden) {
          const res = await request(app).post('/api/colors').send({ name, hex: '#123456' })
          expect(res.status).toBe(400)
        }
      })

      it('STRICT_NAME_REGEX kills mutants on optionality and length', async () => {
        // Single char should pass
        const res1 = await request(app).post('/api/colors').send({ name: 'A', hex: '#123456' })
        expect(res1.status).toBe(201)

        // Two chars should pass
        const res2 = await request(app).post('/api/colors').send({ name: 'A1', hex: '#123456' })
        expect(res2.status).toBe(201)

        // Three chars with space should pass
        const res3 = await request(app).post('/api/colors').send({ name: 'A B', hex: '#123456' })
        expect(res3.status).toBe(201)
      })

      it('accepts localized Unicode names (Spanish, Greek) across CRUD and normalizes NFD to NFC', async () => {
        const nfdSpanish = 'Océano'.normalize('NFD')
        const nfcSpanish = 'Océano'.normalize('NFC')
        const greek = 'Ωκεανός'

        const createEs = await request(app).post('/api/colors').send({ name: nfdSpanish, hex: '#0077b6' })
        expect(createEs.status).toBe(201)
        expect(createEs.body).toEqual({ name: nfcSpanish, hex: '#0077b6' })

        const dupEs = await request(app).post('/api/colors').send({ name: nfcSpanish, hex: '#0077b6' })
        expect(dupEs.status).toBe(409)

        const getEs = await request(app).get(`/api/colors/${encodeURIComponent(nfdSpanish)}`)
        expect(getEs.status).toBe(200)
        expect(getEs.body).toEqual({ name: nfcSpanish, hex: '#0077b6' })

        const createEl = await request(app).post('/api/colors').send({ name: greek, hex: '#1e3a8a' })
        expect(createEl.status).toBe(201)
        expect(createEl.body).toEqual({ name: greek, hex: '#1e3a8a' })

        const delEs = await request(app).delete(`/api/colors/${encodeURIComponent(nfdSpanish)}`)
        expect(delEs.status).toBe(200)
        const afterDel = await request(app).get(`/api/colors/${encodeURIComponent(nfcSpanish)}`)
        expect(afterDel.status).toBe(404)
      })

      it('rejects emojis, punctuation, XSS, NUL bytes, and leading combining marks in Unicode names', async () => {
        const invalid = [
          'Océano!',
          'cerulean-test',
          '🎨Blue',
          '<script>Océano</script>',
          'Color\u0000Name',
          '\u0301abc'
        ]
        for (const name of invalid) {
          const res = await request(app).post('/api/colors').send({ name, hex: '#336699' })
          expect(res.status).toBe(400)
        }
      })

      it('hex regex kills mutants by testing boundaries and formats', async () => {
        // Missing #
        const res1 = await request(app).post('/api/colors').send({ name: 'ValidName', hex: '123456' })
        expect(res1.status).toBe(400)

        // Too long
        const res2 = await request(app).post('/api/colors').send({ name: 'ValidName', hex: '#1234567' })
        expect(res2.status).toBe(400)

        // Invalid chars
        const res3 = await request(app).post('/api/colors').send({ name: 'ValidName', hex: '#GGGGGG' })
        expect(res3.status).toBe(400)
      })

      it('Zod required_error messages are correct', async () => {
        const res1 = await request(app).post('/api/colors').send({ hex: '#123456' })
        expect(res1.status).toBe(400)
        expect(res1.body.error).toBe('Invalid input: expected string, received undefined')

        const res2 = await request(app).post('/api/colors').send({ name: 'Name' })
        expect(res2.status).toBe(400)
        expect(res2.body.error).toBe('Invalid input: expected string, received undefined')
      })
    })

    describe('PUT logic', () => {
      it('kills name/hex conditional mutants by providing only one field', async () => {
        // Only hex
        const res1 = await request(app).put('/api/colors/Red').send({ hex: '#0000ff' })
        expect(res1.status).toBe(200)
        expect(res1.body.name).toBe('Red')
        expect(res1.body.hex).toBe('#0000ff')

        // Only name
        const res2 = await request(app).put('/api/colors/Red').send({ name: 'FireRed' })
        expect(res2.status).toBe(200)
        expect(res2.body.name).toBe('FireRed')
      })

      it('kills refine mutant by sending empty body', async () => {
        const res = await request(app).put('/api/colors/Red').send({})
        expect(res.status).toBe(400)
        expect(res.body.error).toBe('At least one field to update must be provided')
      })

      it('kills hex regex mutant in PUT', async () => {
        const res = await request(app).put('/api/colors/Red').send({ hex: '123456' })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe('hex must be a valid 6-digit hex format')
      })
    })

    describe('Allowed Methods', () => {
      it('kills mutants in allowedMethods object', async () => {
        // Use PATCH instead of OPTIONS to avoid CORS middleware interception
        const res1 = await request(app).patch('/api/colors')
        expect(res1.status).toBe(405)
        expect(res1.headers.allow).toBe('GET, POST')

        const res2 = await request(app).patch('/api/colors/Red')
        expect(res2.status).toBe(405)
        expect(res2.headers.allow).toBe('GET, PUT, DELETE')

        const res3 = await request(app).post('/openapi.json')
        expect(res3.status).toBe(405)
        expect(res3.headers.allow).toBe('GET')

        const res4 = await request(app).post('/api-docs')
        expect(res4.status).toBe(405)
        expect(res4.headers.allow).toBe('GET')
      })
    })

    describe('OpenAPI Content-Type', () => {
      it('has application/json content-type', async () => {
        const res = await request(app).get('/openapi.json')
        expect(res.headers['content-type']).toBe('application/json; charset=utf-8')
      })
    })

    describe('Swagger Metadata & OpenAPI', () => {
      it('has exact info metadata', async () => {
        const res = await request(app).get('/openapi.json')
        expect(res.body.info.title).toBe('Colors API')
        expect(res.body.info.version).toBe('1.0.0')
        expect(res.body.info.description).toBe(
          'A simple CRUD API for managing colors, backed by MongoDB. ' +
            'This API is used by the Test Automation Best Practices demo application.'
        )
      })

      it('has exact server metadata', async () => {
        const res = await request(app).get('/openapi.json')
        expect(res.body.servers).toHaveLength(2)
        expect(res.body.servers[0].url).toBe('https://test-automation-best-practices.vercel.app')
        expect(res.body.servers[0].description).toBe('Vercel Production Server')
        expect(res.body.servers[1].url).toBe(`http://localhost:${process.env.PORT || 5001}`)
        expect(res.body.servers[1].description).toBe('Local development server')
      })

      it('has exact API info', async () => {
        const res = await request(app).get('/openapi.json')
        expect(res.body.info.title).toBe('Colors API')
        expect(res.body.info.version).toBe('1.0.0')
        expect(res.body.info.description).toBe(
          'A simple CRUD API for managing colors, backed by MongoDB. ' +
            'This API is used by the Test Automation Best Practices demo application.'
        )
      })

      it('has exact application/json content-type', async () => {
        const res = await request(app).get('/openapi.json')
        expect(res.headers['content-type']).toBe('application/json; charset=utf-8')
      })
    })

    describe('Mongoose Schema & Persistence', () => {
      it('kills empty schema mutant by verifying field persistence', async () => {
        const testColor = await Color.create({ name: 'PersistenceTest', hex: '#123456' })
        const doc = await Color.findById(testColor._id).lean()
        expect(doc).toHaveProperty('name', 'PersistenceTest')
        expect(doc).toHaveProperty('hex', '#123456')
      })
    })

    describe('Port Fallback', () => {
      it('uses default PORT 5001 when process.env.PORT is missing', async () => {
        const originalPort = process.env.PORT
        delete process.env.PORT
        jest.resetModules()
        const { app: localApp } = require('./index')
        const res = await request(localApp).get('/openapi.json')
        expect(res.body.servers[1].url).toBe('http://localhost:5001')
        process.env.PORT = originalPort
      })

      it('reflects process.env.PORT in Swagger servers', async () => {
        const originalPort = process.env.PORT
        process.env.PORT = '9999'
        jest.resetModules()
        const { app: localApp } = require('./index')
        const res = await request(localApp).get('/openapi.json')
        expect(res.body.servers[1].url).toBe('http://localhost:9999')
        process.env.PORT = originalPort
      })
    })

    describe('Rate Limiting & Security', () => {
      it('kills mutants by verifying x-powered-by is removed', async () => {
        const res = await request(app).get('/api/colors')
        expect(res.headers['x-powered-by']).toBeUndefined()
      })

      it('kills mutants by verifying x-ratelimit headers', async () => {
        const res = await request(app).post('/api/colors').send({ name: 'LimitTest', hex: '#123456' })
        expect(res.headers['x-ratelimit-limit']).toBe('100')
        expect(res.headers['x-ratelimit-remaining']).toBeDefined()
        expect(res.headers['x-ratelimit-reset']).toBeDefined()
        // Ensure it is a number
        expect(Number(res.headers['x-ratelimit-limit'])).toBe(100)
      })
    })

    describe('Strict Path & Method Validation', () => {
      it('kills mutants that change route paths to empty string', async () => {
        const paths = ['/api/colors', '/api/colors/Red', '/openapi.json', '/api-docs']
        for (const path of paths) {
          const res = await request(app).get(path)
          expect(res.status).not.toBe(404)
        }
        // Verify a truly random path IS 404
        const res404 = await request(app).get('/api/not-a-route')
        expect(res404.status).toBe(404)

        // Verify root path IS 404 (to kill "" path mutants)
        const resRoot = await request(app).get('/')
        expect(resRoot.status).toBe(404)
      })

      it('kills allowedMethods mutants by exhaustive testing', async () => {
        const routes = [
          { path: '/api/colors', allowed: ['GET', 'POST'] },
          { path: '/api/colors/Red', allowed: ['GET', 'PUT', 'DELETE'] },
          { path: '/openapi.json', allowed: ['GET'] },
          { path: '/api-docs', allowed: ['GET'] }
        ]
        const allMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']

        for (const route of routes) {
          for (const method of allMethods) {
            const res = await request(app)[method.toLowerCase()](route.path)
            if (route.allowed.includes(method)) {
              // Should NOT be 405. (Might be 200, 201, 404, 400 depending on the test, but NOT 405)
              expect(res.status).not.toBe(405)
            } else {
              expect(res.status).toBe(405)
              expect(res.headers.allow).toContain(route.allowed[0])
            }
          }
        }
      })
    })

    describe('OpenAPI spec content', () => {
      it('kills spec mutants by verifying endpoint descriptions are present', async () => {
        const res = await request(app).get('/openapi.json')
        // Descriptions come from server/openapi.js
        expect(res.body.paths['/api/colors'].get.description).toBe(
          'Returns the full list of colors stored in the database.'
        )
        expect(res.body.paths['/api/colors/{name}'].get.description).toBe(
          'Looks up a color by its name (case-sensitive).'
        )
      })

      it('derives request schemas from the shared Zod schemas', async () => {
        const { STRICT_NAME_REGEX } = require('@color-app/shared')
        const res = await request(app).get('/openapi.json')
        const { Color, UpdateColor } = res.body.components.schemas
        expect(Color.properties.name.pattern).toBe(STRICT_NAME_REGEX.source)
        expect(Color.properties.hex.pattern).toBe('^#[0-9A-Fa-f]{6}$')
        expect(Color.required).toEqual(['name', 'hex'])
        expect(Color.additionalProperties).toBe(false)
        expect(Color.$schema).toBeUndefined()
        expect(UpdateColor.required).toBeUndefined()
        expect(UpdateColor.anyOf).toEqual([{ required: ['name'] }, { required: ['hex'] }])
        expect(res.body.paths['/api/colors/{name}'].get.parameters[0].schema.pattern).toBe(STRICT_NAME_REGEX.source)
      })

      it('keeps the # in the hex description and documents the reseed endpoint', async () => {
        const res = await request(app).get('/openapi.json')
        expect(res.body.components.schemas.Color.properties.hex.description).toBe(
          'Hex color code including the leading #'
        )
        expect(res.body.components.securitySchemes.bearerAuth).toEqual({ type: 'http', scheme: 'bearer' })
        expect(res.body.paths['/api/reseed'].post.security).toEqual([{ bearerAuth: [] }])
      })
    })

    describe('Mongoose Schema Strictness', () => {
      it('kills empty schema mutant by checking schema paths', () => {
        expect(Color.schema.paths).toHaveProperty('name')
        expect(Color.schema.paths).toHaveProperty('hex')
        expect(Color.schema.paths.name.instance).toBe('String')
        expect(Color.schema.paths.hex.instance).toBe('String')
      })
    })
  })
})
