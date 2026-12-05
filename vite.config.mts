import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import istanbul from 'vite-plugin-istanbul'

// INSTRUMENT_COVERAGE=1 builds an Istanbul-instrumented bundle (window.__coverage__)
// that the Playwright fixtures in e2e/baseFixtures.ts collect into .nyc_output.
// The Docker "web" image sets it; normal dev/prod builds stay uninstrumented.
const instrumentCoverage = process.env.INSTRUMENT_COVERAGE === '1' || process.env.INSTRUMENT_COVERAGE === 'true'

// Forward API traffic to the Express server, mirroring the Vercel rewrites in
// vercel.json ('/api' also matches '/api-docs'). Docker sets PROXY_API_URL; on
// the host the API listens on localhost:5001.
const apiTarget = process.env.PROXY_API_URL || 'http://localhost:5001'
const apiProxy = {
  '/api': { target: apiTarget, changeOrigin: true },
  '/openapi.json': { target: apiTarget, changeOrigin: true }
}
export default defineConfig({
  plugins: [
    react(),
    instrumentCoverage &&
      istanbul({
        include: 'src/**/*',
        exclude: ['node_modules', 'src/**/*.test.*', 'src/setupTests.ts', 'src/__mocks__/**'],
        extension: ['.ts', '.tsx'],
        forceBuildInstrument: true
      })
  ],
  server: { port: 3000, strictPort: true, proxy: apiProxy },
  preview: { port: 3000, strictPort: true, proxy: apiProxy },
  build: {
    // Keep CRA's output directory so the Dockerfile, nginx and Vercel config are unchanged.
    outDir: 'build',
    // Emit images as files like CRA did (no data: URIs) so tests can intercept
    // them, e.g. e2e/tests/network-mocking.spec.ts aborts '**/logo*.svg'.
    assetsInlineLimit: 0,
    sourcemap: true
  }
})
