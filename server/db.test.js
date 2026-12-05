/* global describe, it, expect, jest, beforeEach */
const { connectDB, resetConnectDB, SERVER_SELECTION_TIMEOUT_MS } = require('./db')

const fakeMongoose = (readyState = 0) => ({ connection: { readyState }, connect: jest.fn() })

describe('connectDB', () => {
  beforeEach(() => resetConnectDB())

  it('reuses an existing open connection without reconnecting', async () => {
    const m = fakeMongoose(1)
    await expect(connectDB('mongodb://x', m)).resolves.toBe(m)
    expect(m.connect).not.toHaveBeenCalled()
  })

  it('rejects when no URI is configured', async () => {
    const m = fakeMongoose()
    await expect(connectDB(undefined, m)).rejects.toThrow('MONGO_URI is not set')
    expect(m.connect).not.toHaveBeenCalled()
  })

  it('connects with a short server selection timeout', async () => {
    const m = fakeMongoose()
    m.connect.mockResolvedValue(m)
    await connectDB('mongodb://x', m)
    expect(m.connect).toHaveBeenCalledWith('mongodb://x', { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS })
  })

  it('shares one in-flight attempt between concurrent callers', async () => {
    const m = fakeMongoose()
    m.connect.mockResolvedValue(m)
    await Promise.all([connectDB('mongodb://x', m), connectDB('mongodb://x', m)])
    expect(m.connect).toHaveBeenCalledTimes(1)
  })

  it('retries on the next call after a failed attempt', async () => {
    const m = fakeMongoose()
    m.connect.mockRejectedValueOnce(new Error('ServerSelectionError')).mockResolvedValueOnce(m)

    await expect(connectDB('mongodb://x', m)).rejects.toThrow('ServerSelectionError')
    await expect(connectDB('mongodb://x', m)).resolves.toBe(m)
    expect(m.connect).toHaveBeenCalledTimes(2)
  })
})
