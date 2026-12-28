/**
 * Provider verification: replays the consumer contract against the real Express
 * app and a real MongoDB. Run the consumer tests first to write the pact file.
 *
 * Uses CONTRACT_MONGO_URI when set, otherwise starts a throwaway Testcontainers MongoDB.
 * The state handler deletes all colors, so MONGO_URI (which the app and .env use)
 * is ignored, and the connection is always to the "contract" database.
 */
const fs = require('node:fs')
const { Verifier } = require('@pact-foundation/pact')
const { app, seedDatabase, mongoose } = require('../../server/index')
const { PROVIDER, PACT_FILE } = require('../pact.config')

// Same NODE-7832 workaround as server/*.int.test.js: the MongoDB driver's dynamic
// import('os') fails under Jest, which leaves the handshake without driver
// metadata and makes the server reject it. Pass the adapter explicitly.
const mongooseOptions = { dbName: 'contract', runtimeAdapters: { os: require('node:os') } }

describe('Colors API provider verification', () => {
  let container
  let server

  beforeAll(async () => {
    if (!fs.existsSync(PACT_FILE)) {
      throw new Error(`No pact at ${PACT_FILE}. Run "npm run test:contract:consumer" first.`)
    }

    let uri = process.env.CONTRACT_MONGO_URI
    if (!uri) {
      const { MongoDBContainer } = require('@testcontainers/mongodb')
      container = await new MongoDBContainer('mongo:8.0.38').start()
      uri = `${container.getConnectionString()}?directConnection=true`
    }
    await mongoose.connect(uri, mongooseOptions)

    server = app.listen(0, '127.0.0.1')
    await new Promise((resolve) => server.once('listening', resolve))
  }, 180000)

  afterAll(async () => {
    await new Promise((resolve) => (server ? server.close(resolve) : resolve()))
    await mongoose.disconnect()
    if (container) await container.stop()
  })

  it('honors the consumer contract', async () => {
    await new Verifier({
      provider: PROVIDER,
      providerBaseUrl: `http://127.0.0.1:${server.address().port}`,
      pactUrls: [PACT_FILE],
      logLevel: 'warn',
      // Every interaction starts from the same known data, so order never matters.
      stateHandlers: { 'the default colors exist': () => seedDatabase() }
    }).verifyProvider()
  })
})
