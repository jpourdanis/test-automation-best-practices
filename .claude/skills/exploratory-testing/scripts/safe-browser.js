// Guarded Playwright session for exploratory testing (harness mode).
// Every request is checked by policy.checkRequest: on production only allowlisted read-only requests reach the
// network. Probe routes (page.route / context.route) are wrapped so route.continue() cannot bypass the guard.
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
const {
  loadConfig,
  classifyTarget,
  checkRequest,
  createBudget,
  createFiveXXTracker,
  needsApiThrottle,
  GuardTrippedError
} = require('./policy')

const AXE_PATH = require.resolve('axe-core/axe.min.js')

const VITALS_INIT = `(() => {
  const v = (window.__vitals = { lcp: null, cls: 0, inp: null, ttfb: null })
  const obs = (type, cb) => { try { new PerformanceObserver((l) => l.getEntries().forEach(cb)).observe({ type, buffered: true }) } catch (e) {} }
  obs('largest-contentful-paint', (e) => (v.lcp = e.startTime))
  obs('layout-shift', (e) => { if (!e.hadRecentInput) v.cls += e.value })
  obs('event', (e) => (v.inp = Math.max(v.inp || 0, e.duration)))
  obs('navigation', (e) => (v.ttfb = e.responseStart))
})()`

async function launchSafe({ baseUrl, outDir, config = loadConfig(), maxActions, viewport }) {
  const env = classifyTarget(baseUrl, config)
  const targetOrigin = new URL(baseUrl).origin
  const ctx = { env, targetOrigin, config }
  fs.mkdirSync(path.join(outDir, 'shots'), { recursive: true })
  const auditPath = path.join(outDir, 'actions.jsonl')
  const log = (entry) => fs.appendFileSync(auditPath, JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n')

  const budget = createBudget(maxActions ?? config.limits.maxActions)
  const fiveXX = createFiveXXTracker(config.limits.fiveXXStopThreshold)
  const blockedList = []
  const simulated = new WeakSet()
  let tripped = null

  let throttleChain = Promise.resolve()
  let lastApiAt = 0
  const throttle = (request) => {
    if (!needsApiThrottle({ url: request.url() }, ctx)) return Promise.resolve()
    throttleChain = throttleChain.then(async () => {
      const wait = lastApiAt + config.limits.minApiIntervalMs - Date.now()
      if (wait > 0) await new Promise((r) => setTimeout(r, wait))
      lastApiAt = Date.now()
    })
    return throttleChain
  }

  // Returns true if the request may go to the network; otherwise aborts and records it.
  const guard = async (route, request, overrides = {}) => {
    const method = overrides.method || request.method()
    const url = overrides.url || request.url()
    const verdict = checkRequest({ method, url }, ctx)
    if (verdict.allowed) return true
    blockedList.push({ method, url, reason: verdict.reason })
    log({ type: 'blocked', method, url, reason: verdict.reason })
    await route.abort('blockedbyclient').catch(() => {})
    return false
  }

  const wrapRoute = (route, request) =>
    new Proxy(route, {
      get(target, prop) {
        if (prop === 'continue') {
          return async (opts = {}) => {
            if (!(await guard(target, request, opts))) return
            await throttle(request)
            return target.continue(opts)
          }
        }
        if (prop === 'fulfill') {
          return (opts) => {
            simulated.add(request)
            return target.fulfill(opts)
          }
        }
        const value = target[prop]
        return typeof value === 'function' ? value.bind(target) : value
      }
    })

  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined
  // Same override the Playwright MCP server uses, so both modes run the same preinstalled Chromium.
  const executablePath = process.env.PLAYWRIGHT_MCP_EXECUTABLE_PATH || undefined
  const browser = await chromium.launch({ proxy, executablePath })
  const context = await browser.newContext({ viewport: viewport || { width: 1280, height: 800 } })
  await context.addInitScript(VITALS_INIT)

  // Base guard: registered first, so it runs last, after any probe route falls back.
  await context.route('**/*', async (route, request) => {
    if (!(await guard(route, request))) return
    await throttle(request)
    await route.continue()
  })

  const patchRoute = (owner) => {
    const original = owner.route.bind(owner)
    owner.route = (url, handler, options) =>
      original(url, (route, request) => handler(wrapRoute(route, request), request), options)
  }
  patchRoute(context)

  context.on('request', (r) => log({ type: 'request', method: r.method(), url: r.url() }))
  context.on('response', (res) => {
    if (env !== 'production' || simulated.has(res.request())) return
    const url = new URL(res.url())
    if (url.origin !== targetOrigin || !url.pathname.startsWith('/api/')) return
    if (fiveXX.record(res.status()) && !tripped) {
      tripped = `${config.limits.fiveXXStopThreshold} consecutive 5xx from production (last: ${res.status()} ${res.url()})`
      log({ type: 'stop', reason: tripped })
    }
  })

  const page = await context.newPage()
  patchRoute(page)
  context.on('page', (p) => p !== page && patchRoute(p))

  const act = async (label, fn) => {
    if (tripped) throw new GuardTrippedError(`Stopped: ${tripped}`)
    budget.spend()
    log({ type: 'action', label })
    return fn()
  }

  const waitForStable = async (selector, cssProp) => {
    let prev = null
    for (let i = 0; i < 20; i++) {
      const value = await page.$eval(selector, (el, p) => getComputedStyle(el)[p], cssProp)
      if (value === prev) return value
      prev = value
      await page.waitForTimeout(300)
    }
    return prev
  }

  const runAxe = async () => {
    await page.addScriptTag({ content: fs.readFileSync(AXE_PATH, 'utf8') })
    return page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }))
  }

  const webVitals = () => page.evaluate(() => ({ ...window.__vitals }))

  const screenshot = async (id) => {
    const file = path.join(outDir, 'shots', `${id}.png`)
    await page.screenshot({ path: file })
    return file
  }

  return {
    env,
    page,
    context,
    browser,
    auditPath,
    act,
    waitForStable,
    runAxe,
    webVitals,
    screenshot,
    blocked: () => [...blockedList],
    close: () => browser.close()
  }
}

module.exports = { launchSafe }
