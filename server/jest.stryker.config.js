const base = require('./jest.config.js')

// Stryker copies only server/ into its sandbox and mutates only index.js.
// serverless.test.js tests ../api/index.js, which is not in the sandbox; the
// normal unit test run covers it.
module.exports = {
  ...base,
  testPathIgnorePatterns: [...base.testPathIgnorePatterns, String.raw`serverless\.test\.js$`]
}
