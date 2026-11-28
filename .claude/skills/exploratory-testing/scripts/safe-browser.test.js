const fs = require('fs')
const os = require('os')
const path = require('path')
const http = require('http')
const { launchSafe } = require('./safe-browser')
const { loadConfig, BudgetExceededError, GuardTrippedError } = require('./policy')

jest.setTimeout(60000)

const PAGE = `<!doctype html><html><body>
<button id="post" onclick="fetch('/api/colors',{method:'POST',body:'{}'}).then(r=>document.title='status:'+r.status).catch(()=>document.title='blocked')">post</button>
<button id="get" onclick="fetch('/api/colors').then(r=>document.title='status:'+r.status)">get</button>
<button id="beacon" onclick="navigator.sendBeacon('/_vercel/insights/view','{}');document.title='beacon-sent'">beacon</button>
</body></html>`

let server
let baseUrl
const hits = { POST: 0, GET: 0, BEACON: 0 }
let failNextGets = 0

beforeAll(async () => {
  server = http.createServer((req, res) => {
    if (req.url.startsWith('/_vercel')) {
      hits.BEACON++
      return res.end('ok')
    }
    if (req.url.startsWith('/api/colors')) {
      hits[req.method] = (hits[req.method] || 0) + 1
      if (req.method === 'GET' && failNextGets > 0) {
        failNextGets--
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
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

afterAll(() => new Promise((r) => server.close(r)))

beforeEach(() => {
  hits.POST = 0
  hits.GET = 0
  hits.BEACON = 0
  failNextGets = 0
})

// Treat the loopback test server as production.
function prodConfig() {
  const c = loadConfig()
  c.environments.local.hosts = []
  c.environments.production.hosts = ['127.0.0.1']
  c.limits.minApiIntervalMs = 0
  return c
}

const outDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'explore-'))

async function open(opts = {}) {
  const s = await launchSafe({ baseUrl, outDir: outDir(), config: prodConfig(), ...opts })
  await s.page.goto(baseUrl)
  return s
}

const titleBecomes = (s, prefix) => s.page.waitForFunction((p) => document.title.startsWith(p), prefix)

test('aborts mutating fetch on production', async () => {
  const s = await open()
  try {
    expect(s.env).toBe('production')
    await s.act('click post', () => s.page.click('#post'))
    await titleBecomes(s, 'blocked')
    expect(hits.POST).toBe(0)
    expect(s.blocked()).toEqual([expect.objectContaining({ method: 'POST', reason: 'mutating-method' })])
  } finally {
    await s.close()
  }
})

test('blocks continue() of a mutating request from a probe route', async () => {
  const s = await open()
  try {
    await s.page.route('**/api/colors', (r) => r.continue())
    await s.page.click('#post')
    await titleBecomes(s, 'blocked')
    expect(hits.POST).toBe(0)
  } finally {
    await s.close()
  }
})

test('blocks continue() that rewrites a GET into a POST', async () => {
  const s = await open()
  try {
    await s.page.route('**/api/colors', (r) => r.continue({ method: 'POST' }))
    await s.page.click('#get')
    await titleBecomes(s, 'blocked').catch(() => {})
    expect(hits.POST).toBe(0)
  } finally {
    await s.close()
  }
})

test('allows fulfill() from a probe route', async () => {
  const s = await open()
  try {
    await s.page.route('**/api/colors', (r) => r.fulfill({ status: 201, body: '{}' }))
    await s.page.click('#post')
    await titleBecomes(s, 'status:201')
    expect(hits.POST).toBe(0)
  } finally {
    await s.close()
  }
})

test('aborts same-origin POST beacons and logs them', async () => {
  const s = await open()
  try {
    await s.page.click('#beacon')
    await titleBecomes(s, 'beacon-sent')
    await s.page.waitForTimeout(500)
    expect(hits.BEACON).toBe(0)
    const log = fs.readFileSync(s.auditPath, 'utf8').trim().split('\n').map(JSON.parse)
    expect(log).toContainEqual(expect.objectContaining({ type: 'blocked', reason: 'mutating-method' }))
    await s.act('still running', async () => {})
  } finally {
    await s.close()
  }
})

test('stops after three production 5xx', async () => {
  const s = await open()
  try {
    failNextGets = 3
    for (let i = 0; i < 3; i++) {
      await s.act(`get ${i}`, () => s.page.click('#get'))
      await titleBecomes(s, 'status:500')
      await s.page.evaluate(() => (document.title = ''))
    }
    await expect(s.act('after outage', async () => {})).rejects.toThrow(GuardTrippedError)
  } finally {
    await s.close()
  }
})

test('simulated 5xx from fulfill() does not trip the stop', async () => {
  const s = await open()
  try {
    await s.page.route('**/api/colors', (r) => r.fulfill({ status: 500, body: '{}' }))
    for (let i = 0; i < 4; i++) {
      await s.act(`get ${i}`, () => s.page.click('#get'))
      await titleBecomes(s, 'status:500')
      await s.page.evaluate(() => (document.title = ''))
    }
    await expect(s.act('still allowed', async () => 'ok')).resolves.toBe('ok')
  } finally {
    await s.close()
  }
})

test('act() enforces the budget', async () => {
  const s = await open({ maxActions: 1 })
  try {
    await s.act('one', async () => {})
    await expect(s.act('two', async () => {})).rejects.toThrow(BudgetExceededError)
  } finally {
    await s.close()
  }
})

test('local env allows POST', async () => {
  const s = await launchSafe({ baseUrl, outDir: outDir() })
  try {
    expect(s.env).toBe('local')
    await s.page.goto(baseUrl)
    await s.page.click('#post')
    await titleBecomes(s, 'status:')
    expect(hits.POST).toBe(1)
  } finally {
    await s.close()
  }
})
