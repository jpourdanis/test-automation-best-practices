const path = require('path')
const {
  loadConfig,
  classifyTarget,
  matchOperation,
  checkRequest,
  createBudget,
  createFiveXXTracker,
  needsApiThrottle,
  BudgetExceededError
} = require('./policy')

const config = loadConfig()
const PROD = 'https://test-automation-best-practices.vercel.app'
const LOCAL = 'http://localhost:3000'

describe('classifyTarget', () => {
  test.each([
    ['http://localhost:3000', 'local'],
    ['http://127.0.0.1:5001/x', 'local'],
    ['http://api.local', 'local'],
    ['https://x-abc-jpourdanis-projects.vercel.app', 'preview'],
    [PROD, 'production'],
    ['https://example.com', 'production']
  ])('%s → %s', (url, env) => {
    expect(classifyTarget(url, config)).toBe(env)
  })
})

describe('matchOperation', () => {
  const ops = config.readOnlyOperations
  test.each([
    ['GET', '/api/colors'],
    ['GET', '/api/colors/Red'],
    ['GET', '/api/colors/Dark%20Blue'],
    ['GET', '/api/colors/Red/'],
    ['GET', '/api/colors?x=1'],
    ['get', '/api/colors']
  ])('matches %s %s', (method, p) => {
    expect(matchOperation(method, p, ops)).toBe(true)
  })
  test.each([
    ['GET', '/api/colors/a/b'],
    ['POST', '/api/colors'],
    ['GET', '/api/reseed'],
    ['GET', '/api/colorsX']
  ])('rejects %s %s', (method, p) => {
    expect(matchOperation(method, p, ops)).toBe(false)
  })
})

describe('checkRequest', () => {
  const prod = { env: 'production', targetOrigin: PROD, config }
  const local = { env: 'local', targetOrigin: LOCAL, config }
  test.each([
    ['POST', `${PROD}/api/colors`, 'mutating-method'],
    ['DELETE', `${PROD}/api/colors/Red`, 'mutating-method'],
    ['GET', `${PROD}/api/reseed`, 'not-allowlisted'],
    ['GET', `${PROD}/static/js/main.js`, 'ok'],
    ['GET', `${PROD}/api/colors/Red`, 'ok'],
    ['HEAD', `${PROD}/`, 'ok'],
    ['GET', 'https://evil.example/x', 'off-origin']
  ])('production: %s %s → %s', (method, url, reason) => {
    const r = checkRequest({ method, url }, prod)
    expect(r.reason).toBe(reason)
    expect(r.allowed).toBe(reason === 'ok')
  })
  test('local allows POST on the target', () => {
    expect(checkRequest({ method: 'POST', url: `${LOCAL}/api/colors` }, local)).toEqual({ allowed: true, reason: 'ok' })
  })
  test('local still blocks off-origin', () => {
    expect(checkRequest({ method: 'GET', url: 'https://evil.example/' }, local).reason).toBe('off-origin')
  })
  test('data: and blob: urls are allowed (no network)', () => {
    expect(checkRequest({ method: 'GET', url: 'data:image/png;base64,AA==' }, prod).allowed).toBe(true)
  })
})

describe('createBudget', () => {
  test('throws on the action after the budget is spent', () => {
    const b = createBudget(2)
    b.spend()
    b.spend()
    expect(b.remaining()).toBe(0)
    expect(() => b.spend()).toThrow(BudgetExceededError)
  })
})

describe('createFiveXXTracker', () => {
  test('trips on the third consecutive 5xx; a non-5xx resets', () => {
    const t = createFiveXXTracker(3)
    expect([500, 502, 200, 500, 503, 504].map((s) => t.record(s))).toEqual([false, false, false, false, false, true])
  })
})

describe('needsApiThrottle', () => {
  test('rate limit applies only to api paths on production', () => {
    expect(needsApiThrottle({ url: `${PROD}/api/colors` }, { env: 'production' })).toBe(true)
    expect(needsApiThrottle({ url: `${PROD}/static/x.js` }, { env: 'production' })).toBe(false)
    expect(needsApiThrottle({ url: `${LOCAL}/api/colors` }, { env: 'local' })).toBe(false)
  })
})

describe('config drift', () => {
  test('readOnlyOperations matches GET operations in openapi.json', () => {
    const spec = require(path.resolve(__dirname, '../../../../server/openapi.json'))
    const gets = Object.entries(spec.paths)
      .filter(([, ops]) => ops.get)
      .map(([p]) => `GET ${p}`)
    expect([...config.readOnlyOperations].sort()).toEqual(gets.sort())
  })
})
