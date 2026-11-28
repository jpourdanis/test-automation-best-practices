// Loopback HTTP server used by the guard tests. Counts hits per method so tests can prove what reached it.
const http = require('http')
const { loadConfig } = require('./policy')

const PAGE = `<!doctype html><html><body>
<button id="post" onclick="fetch('/api/colors',{method:'POST',body:'{}'}).then(r=>document.title='status:'+r.status).catch(()=>document.title='blocked')">post</button>
<button id="get" onclick="fetch('/api/colors').then(r=>document.title='status:'+r.status).catch(()=>document.title='blocked')">get</button>
<button id="beacon" onclick="navigator.sendBeacon('/_vercel/insights/view','{}');document.title='beacon-sent'">beacon</button>
</body></html>`

async function startTestServer() {
  const hits = { POST: 0, GET: 0, BEACON: 0 }
  const state = { failNextGets: 0 }
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/_vercel')) {
      hits.BEACON++
      return res.end('ok')
    }
    if (req.url.startsWith('/api/colors')) {
      hits[req.method] = (hits[req.method] || 0) + 1
      if (req.method === 'GET' && state.failNextGets > 0) {
        state.failNextGets--
        res.statusCode = 500
        return res.end('{}')
      }
      res.setHeader('content-type', 'application/json')
      return res.end('[]')
    }
    res.setHeader('content-type', 'text/html')
    res.end(PAGE)
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    hits,
    state,
    reset() {
      hits.POST = 0
      hits.GET = 0
      hits.BEACON = 0
      state.failNextGets = 0
    },
    close: () => new Promise((r) => server.close(r))
  }
}

// Config that treats the loopback test server as production.
function prodConfig() {
  const c = loadConfig()
  c.environments.local.hosts = []
  c.environments.production.hosts = ['127.0.0.1']
  c.limits.minApiIntervalMs = 0
  return c
}

module.exports = { startTestServer, prodConfig }
