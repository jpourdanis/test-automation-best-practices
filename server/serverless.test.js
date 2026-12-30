/* global describe, it, expect, jest, beforeEach, afterEach */
// Tests api/index.js, the wrapper Vercel calls. The other suites call Express
// directly, so they never reach the database-unavailable path.
const mockConnectDB = jest.fn()
jest.mock('./db', () => ({ connectDB: mockConnectDB }))

const request = require('supertest')
const { Color } = require('./index')
const handler = require('../api/index')

describe('serverless wrapper', () => {
  beforeEach(() => {
    mockConnectDB.mockReset()
    jest.spyOn(console, 'error').mockImplementation(() => {})
    jest.spyOn(Color, 'find').mockReturnValue({ sort: async () => [{ name: 'Red', hex: '#e74c3c' }] })
  })

  afterEach(() => jest.restoreAllMocks())

  it('answers 503 with Retry-After while the database is down, then recovers', async () => {
    mockConnectDB.mockRejectedValueOnce(new Error('mongodb://user:secret@host failed')).mockResolvedValue()

    const down = await request(handler).get('/api/colors')
    expect(down.status).toBe(503)
    expect(down.headers['retry-after']).toBe('5')
    // The exact body also proves that the connection string is not leaked.
    expect(down.body).toEqual({ error: 'Database unavailable' })
    expect(Color.find).not.toHaveBeenCalled()

    const up = await request(handler).get('/api/colors')
    expect(up.status).toBe(200)
    expect(up.body).toEqual([{ name: 'Red', hex: '#e74c3c' }])
  })

  it('serves the API docs without a database', async () => {
    mockConnectDB.mockRejectedValue(new Error('down'))

    expect((await request(handler).get('/openapi.json')).status).toBe(200)
    expect(mockConnectDB).not.toHaveBeenCalled()
  })
})
