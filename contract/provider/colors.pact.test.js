/**
 * Provider verification: replays the consumer contract against the real Express
 * app and a real MongoDB. Run the consumer tests first to write the pact file.
 *
 * By default it verifies the local pact file. With PACT_PUBLISH_RESULTS=true it
 * verifies the pacts held by the Pact Broker and publishes the result there, which
 * is what `can-i-deploy` reads.
 *
 * Uses CONTRACT_MONGO_URI when set, otherwise starts a throwaway Testcontainers MongoDB.
 * The state handler deletes all colors, so MONGO_URI (which the app and .env use)
 * is ignored, and the connection is always to the "contract" database.
 */
const fs = require('node:fs')
const { Verifier } = require('@pact-foundation/pact')
const { app, seedDatabase, mongoose } = require('../../server/index')
const { PROVIDER, PACT_FILE } = require('../pact.config')

/** Where the pacts come from: the local file, or the broker when results are to be published. */
function pactSource() {
  if (process.env.PACT_PUBLISH_RESULTS !== 'true') return { pactUrls: [PACT_FILE] }

  const { PACT_BROKER_BASE_URL, PACT_BROKER_USERNAME, PACT_BROKER_PASSWORD, GIT_SHA, GIT_BRANCH } = process.env
  return {
    pactBrokerUrl: PACT_BROKER_BASE_URL,
    pactBrokerUsername: PACT_BROKER_USERNAME,
    pactBrokerPassword: PACT_BROKER_PASSWORD,
    // This branch's contract, plus whatever is on main and in production.
    consumerVersionSelectors: [{ branch: GIT_BRANCH }, { mainBranch: true }, { deployedOrReleased: true }],
    publishVerificationResult: true,
    providerVersion: GIT_SHA,
    providerVersionBranch: GIT_BRANCH
  }
}

// Same NODE-7832 workaround as server/*.int.test.js: the MongoDB driver's dynamic
// import('os') fails under Jest, which leaves the handshake without driver
// metadata and makes the server reject it. Pass the adapter explicitly.
const mongooseOptions = { dbName: 'contract', runtimeAdapters: { os: require('node:os') } }

describe('Colors API provider verification', () => {
  let container
  let server

  beforeAll(async () => {
    if (process.env.PACT_PUBLISH_RESULTS !== 'true' && !fs.existsSync(PACT_FILE)) {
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
      ...pactSource(),
      logLevel: 'warn',
      // Every interaction starts from the same known data, so order never matters.
      stateHandlers: { 'the default colors exist': () => seedDatabase() }
    }).verifyProvider()
  })
})
