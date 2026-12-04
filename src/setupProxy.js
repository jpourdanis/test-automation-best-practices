const { createProxyMiddleware } = require('http-proxy-middleware')

module.exports = function (app) {
  // Use environment variable provided by Docker, or default to localhost for host development
  const target = process.env.PROXY_API_URL || 'http://localhost:5001'
  console.log(`[React Proxy] Initializing proxy middleware with target: ${target}`)

  app.use(
    createProxyMiddleware({
      pathFilter: '/api',
      target,
      changeOrigin: true,
      // http-proxy-middleware v3+ takes event handlers under `on`; the v2
      // `onProxyReq` / `onError` options are silently ignored.
      on: {
        proxyReq: (proxyReq) => {
          console.log(`[React Proxy] Forwarding request to ${target}${proxyReq.path}`)
        },
        error: (err, req, res) => {
          console.error(`[React Proxy Error] Failed to reach ${target}:`, err.message)
          if (res.headersSent || typeof res.writeHead !== 'function') return
          res.writeHead(504, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Proxy Error', message: err.message, target }))
        }
      }
    })
  )
}
