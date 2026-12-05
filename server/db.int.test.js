/* global describe, it, expect, jest, beforeAll, beforeEach, afterAll, afterEach */
const { MongoDBContainer } = require('@testcontainers/mongodb')
const mongoose = require('mongoose')
const fs = require('node:fs')
const path = require('node:path')
const { connectDB, resetConnectDB, SERVER_SELECTION_TIMEOUT_MS } = require('./db')

// Same NODE-7832 workaround as index.int.test.js: the driver's dynamic import('os')
// fails under Jest, so pass the adapter explicitly.
const driverOptions = { runtimeAdapters: { os: require('node:os') } }

// Nothing listens on port 1, so server selection fails after the timeout.
const UNREACHABLE_URI = 'mongodb://127.0.0.1:1/colorsdb?directConnection=true'

let mongodbContainer, uri

describe('connectDB against a real MongoDB (Testcontainers)', () => {
  jest.setTimeout(60000)

  beforeAll(async () => {
    if (!process.env.DOCKER_HOST) {
      try {
        const configPath = path.resolve(__dirname, '../.docker-local/config.json')
        if (fs.existsSync(configPath)) {
          const config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
          if (config.DOCKER_HOST) process.env.DOCKER_HOST = config.DOCKER_HOST
        }
      } catch {
        // Fall back to default Testcontainers detection
      }
    }

    // Match production (Atlas runs MongoDB 8.0.39; 8.0.38 is the newest image on Docker Hub).
    mongodbContainer = await new MongoDBContainer('mongo:8.0.38').start()
    uri = `${mongodbContainer.getConnectionString()}?directConnection=true`
  })

  afterAll(async () => {
    if (mongodbContainer) await mongodbContainer.stop()
  })

  // A fresh Mongoose instance per test keeps connection state isolated.
  let instance
  beforeEach(() => {
    resetConnectDB()
    instance = new mongoose.Mongoose()
  })
  afterEach(async () => {
    await instance.disconnect()
  })

  it('connects and can run queries', async () => {
    await connectDB(uri, instance, driverOptions)

    expect(instance.connection.readyState).toBe(1)
    const pong = await instance.connection.db.admin().ping()
    expect(pong.ok).toBe(1)
  })

  it('reuses the open connection on later calls', async () => {
    const connectSpy = jest.spyOn(instance, 'connect')

    await connectDB(uri, instance, driverOptions)
    await connectDB(uri, instance, driverOptions)

    expect(connectSpy).toHaveBeenCalledTimes(1)
  })

  it('shares one connection attempt between concurrent callers', async () => {
    const connectSpy = jest.spyOn(instance, 'connect')

    await Promise.all(Array.from({ length: 5 }, () => connectDB(uri, instance, driverOptions)))

    expect(connectSpy).toHaveBeenCalledTimes(1)
    expect(instance.connection.readyState).toBe(1)
  })

  it('fails fast when the server is unreachable instead of buffering', async () => {
    const started = Date.now()

    await expect(connectDB(UNREACHABLE_URI, instance, driverOptions)).rejects.toThrow(
      /Server selection timed out|ECONNREFUSED/
    )

    const elapsed = Date.now() - started
    expect(elapsed).toBeGreaterThanOrEqual(SERVER_SELECTION_TIMEOUT_MS - 500)
    expect(elapsed).toBeLessThan(SERVER_SELECTION_TIMEOUT_MS + 5000)
  })

  it('retries on the next call after a failed attempt (warm instance recovers)', async () => {
    const fast = { ...driverOptions, serverSelectionTimeoutMS: 500 }

    await expect(connectDB(UNREACHABLE_URI, instance, fast)).rejects.toThrow()
    expect(instance.connection.readyState).not.toBe(1)

    await connectDB(uri, instance, driverOptions)

    expect(instance.connection.readyState).toBe(1)
    const pong = await instance.connection.db.admin().ping()
    expect(pong.ok).toBe(1)
  })
})
