const path = require('node:path')

// Keep Pact's usage telemetry off unless someone explicitly opts in.
process.env.PACT_DO_NOT_TRACK ??= 'true'

const CONSUMER = 'color-app-clients'
const PROVIDER = 'colors-api'
const PACT_DIR = path.join(__dirname, 'pacts')

module.exports = {
  CONSUMER,
  PROVIDER,
  PACT_DIR,
  PACT_FILE: path.join(PACT_DIR, `${CONSUMER}-${PROVIDER}.json`)
}
