/**
 * Jest config for the web app unit tests (src/). Replaces the config that
 * react-scripts used to generate: jsdom, Babel for TS/JSX, CSS stubs and
 * static-asset imports resolving to their file name (e.g. 'logo.svg').
 * The API server has its own config in server/jest.config.js.
 */
/** @type {import('jest').Config} */
module.exports = {
  roots: ['<rootDir>/src'],
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      {
        configFile: false,
        babelrc: false,
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          ['@babel/preset-react', { runtime: 'automatic' }],
          '@babel/preset-typescript'
        ]
      }
    ],
    '^.+\\.(svg|png|jpe?g|gif|webp|avif|ico)$': '<rootDir>/jest/fileTransform.js'
  },
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest/styleStub.js',
    '^@vercel/analytics/react$': '<rootDir>/src/__mocks__/@vercel/analytics/react.ts',
    '^@vercel/speed-insights/react$': '<rootDir>/src/__mocks__/@vercel/speed-insights/react.ts'
  },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/index.tsx', '!src/setupTests.ts', '!src/vite-env.d.ts'],
  resetMocks: true
}
