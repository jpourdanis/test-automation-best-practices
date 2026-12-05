const mongoose = require('mongoose')

// Fail fast instead of letting a request hang until the serverless function times out.
const SERVER_SELECTION_TIMEOUT_MS = 5000

let pending = null

/**
 * Connect mongoose once and reuse the connection across warm serverless invocations.
 *
 * Concurrent callers share a single in-flight attempt. If an attempt fails, the cached
 * promise is cleared so the next call retries, instead of leaving a warm instance
 * permanently disconnected (every query would then buffer and time out).
 *
 * `options` are passed through to mongoose.connect (e.g. driver workarounds in tests).
 */
function connectDB(uri, connection = mongoose, options = {}) {
  if (connection.connection.readyState === 1) return Promise.resolve(connection)
  if (!uri) return Promise.reject(new Error('MONGO_URI is not set'))

  if (!pending) {
    const connectOptions = { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS, ...options }
    pending = connection.connect(uri, connectOptions).catch((err) => {
      pending = null
      throw err
    })
  }
  return pending
}

function resetConnectDB() {
  pending = null
}

module.exports = { connectDB, resetConnectDB, SERVER_SELECTION_TIMEOUT_MS }
