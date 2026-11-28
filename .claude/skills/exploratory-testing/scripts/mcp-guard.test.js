const { chromium } = require('playwright')
const { buildMcpGuard } = require('./mcp-guard')
const { loadConfig } = require('./policy')
const { startTestServer, prodConfig } = require('./test-server')

jest.setTimeout(60000)

let srv
let browser

beforeAll(async () => {
  srv = await startTestServer()
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_MCP_EXECUTABLE_PATH || undefined })
})

afterAll(async () => {
  await browser.close()
  await srv.close()
})

beforeEach(() => srv.reset())

// Runs the generated snippet exactly as browser_run_code_unsafe would: a function invoked with `page`.
async function installGuard(page, config = prodConfig()) {
  const fn = new Function(`return (${buildMcpGuard(srv.baseUrl, config)})`)()
  return fn(page)
}

async function freshPage() {
  const context = await browser.newContext()
  return context.newPage()
}

const titleBecomes = (page, prefix) => page.waitForFunction((p) => document.title.startsWith(p), prefix)

test('snippet embeds the target origin, allowlist and policy', () => {
  const code = buildMcpGuard('https://test-automation-best-practices.vercel.app/', loadConfig())
  expect(code).toContain('https://test-automation-best-practices.vercel.app')
  expect(code).toContain('GET /api/colors/{name}')
  expect(code).toContain('mutating-method')
})

test('blocks a mutating fetch and allows an allowlisted GET on production', async () => {
  const page = await freshPage()
  expect(await installGuard(page)).toMatch(/installed: production/)
  await page.goto(srv.baseUrl)
  await page.click('#post')
  await titleBecomes(page, 'blocked')
  await page.click('#get')
  await titleBecomes(page, 'status:200')
  expect(srv.hits.POST).toBe(0)
  expect(srv.hits.GET).toBe(1)
  const blocked = await page.evaluate(() => 0).then(() => page.context().__exploreBlocked)
  expect(blocked).toEqual([expect.objectContaining({ method: 'POST', reason: 'mutating-method' })])
  await page.context().close()
})

test('a later probe route cannot continue() a write past the guard', async () => {
  const page = await freshPage()
  await installGuard(page)
  await page.route('**/api/colors', (r) => r.continue())
  await page.goto(srv.baseUrl)
  await page.click('#post')
  await titleBecomes(page, 'blocked')
  expect(srv.hits.POST).toBe(0)
  await page.context().close()
})

test('installing twice is a no-op', async () => {
  const page = await freshPage()
  await installGuard(page)
  expect(await installGuard(page)).toMatch(/already installed/)
  await page.context().close()
})

test('local target allows writes', async () => {
  const page = await freshPage()
  expect(await installGuard(page, loadConfig())).toMatch(/installed: local/)
  await page.goto(srv.baseUrl)
  await page.click('#post')
  await titleBecomes(page, 'status:')
  expect(srv.hits.POST).toBe(1)
  await page.context().close()
})
