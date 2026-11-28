const fs = require('fs')
const os = require('os')
const path = require('path')
const { launchSafe } = require('./safe-browser')
const { BudgetExceededError, GuardTrippedError } = require('./policy')
const { startTestServer, prodConfig } = require('./test-server')

jest.setTimeout(60000)

let srv
let baseUrl
let hits

beforeAll(async () => {
  srv = await startTestServer()
  baseUrl = srv.baseUrl
  hits = srv.hits
})

afterAll(() => srv.close())

beforeEach(() => srv.reset())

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
    srv.state.failNextGets = 3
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
