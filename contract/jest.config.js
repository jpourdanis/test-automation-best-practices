/**
 * Jest config for contract tests. Kept apart from the unit suites: these start a
 * Pact mock server (consumer) or a real API and database (provider).
 */
/** @type {import('jest').Config} */
module.exports = {
  rootDir: __dirname,
  testEnvironment: 'node',
  testMatch: ['<rootDir>/**/*.pact.test.js'],
  testTimeout: 60000,
  reporters: [
    'default',
    ['jest-junit', { outputDirectory: 'allure-results', outputName: 'junit-contract-tests', uniqueOutputName: 'true' }]
  ]
}
