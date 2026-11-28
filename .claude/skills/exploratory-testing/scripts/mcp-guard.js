// Builds the request guard for MCP mode. The output is a function `async (page) => …` for the Playwright MCP tool
// browser_run_code_unsafe (pass it via `filename`). It installs the same read-only policy as safe-browser.js on the
// MCP browser context, and wraps page/context.route so probe routes cannot continue() a request past it.
//
// CLI: node mcp-guard.js <targetUrl> [outFile]   (default outFile: reports/exploratory/.mcp-guard.js)
const fs = require('fs')
const path = require('path')
const { loadConfig, classifyTarget, matchOperation, checkRequest } = require('./policy')

function buildMcpGuard(targetUrl, config) {
  const ctx = {
    env: classifyTarget(targetUrl, config),
    targetOrigin: new URL(targetUrl).origin,
    config: { readOnlyOperations: config.readOnlyOperations },
    minApiIntervalMs: config.limits.minApiIntervalMs
  }
  // matchOperation and checkRequest are serialised from policy.js, so both modes enforce identical rules.
  return `async (page) => {
  const ctx = ${JSON.stringify(ctx)}
  const matchOperation = ${matchOperation.toString()}
  const checkRequest = ${checkRequest.toString()}
  const context = page.context()
  if (context.__exploreGuard) return 'guard already installed: ' + context.__exploreGuard
  const blocked = (context.__exploreBlocked = [])
  let chain = Promise.resolve()
  let last = 0
  const throttle = (request) => {
    if (ctx.env !== 'production' || !new URL(request.url()).pathname.startsWith('/api/')) return Promise.resolve()
    chain = chain.then(async () => {
      const wait = last + ctx.minApiIntervalMs - Date.now()
      if (wait > 0) await new Promise((r) => setTimeout(r, wait))
      last = Date.now()
    })
    return chain
  }
  const guard = async (route, request, o = {}) => {
    const method = o.method || request.method()
    const url = o.url || request.url()
    const verdict = checkRequest({ method, url }, ctx)
    if (verdict.allowed) return true
    blocked.push({ method, url, reason: verdict.reason, ts: new Date().toISOString() })
    await route.abort('blockedbyclient').catch(() => {})
    return false
  }
  const wrap = (route, request) =>
    new Proxy(route, {
      get(target, prop) {
        if (prop === 'continue') {
          return async (o = {}) => {
            if (!(await guard(target, request, o))) return
            await throttle(request)
            return target.continue(o)
          }
        }
        const value = target[prop]
        return typeof value === 'function' ? value.bind(target) : value
      }
    })
  await context.route('**/*', async (route, request) => {
    if (!(await guard(route, request))) return
    await throttle(request)
    await route.continue()
  })
  const patch = (owner) => {
    const original = owner.route.bind(owner)
    owner.route = (url, handler, options) => original(url, (route, request) => handler(wrap(route, request), request), options)
  }
  patch(context)
  for (const p of context.pages()) patch(p)
  context.on('page', patch)
  context.__exploreGuard = ctx.env + ' ' + ctx.targetOrigin
  return 'guard installed: ' + context.__exploreGuard
}
`
}

if (require.main === module) {
  const [targetUrl, outFile = path.join('reports', 'exploratory', '.mcp-guard.js')] = process.argv.slice(2)
  if (!targetUrl) {
    console.error('usage: node mcp-guard.js <targetUrl> [outFile]')
    process.exit(2)
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  fs.writeFileSync(outFile, buildMcpGuard(targetUrl, loadConfig()))
  console.log(outFile)
}

module.exports = { buildMcpGuard }
