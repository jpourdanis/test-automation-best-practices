// Safety policy for exploratory testing: environment classification, read-only request checks, budgets.
// matchOperation and checkRequest must stay self-contained (no references to module scope): mcp-guard.js
// serialises them with Function.prototype.toString into the MCP browser.
const fs = require('fs')
const path = require('path')

class BudgetExceededError extends Error {}
class GuardTrippedError extends Error {}

function loadConfig(configPath = path.join(__dirname, '..', 'config.json')) {
  return JSON.parse(fs.readFileSync(configPath, 'utf8'))
}

// Unknown hosts are treated as production (fail-safe).
function classifyTarget(url, config) {
  const host = new URL(url).hostname.toLowerCase()
  const matches = (rule = {}) =>
    (rule.hosts || []).includes(host) || (rule.suffixes || []).some((s) => host.endsWith(s))
  if (matches(config.environments.production)) return 'production'
  if (matches(config.environments.local)) return 'local'
  if (matches(config.environments.preview)) return 'preview'
  return 'production'
}

function matchOperation(method, pathname, ops) {
  const clean = pathname.split('?')[0].replace(/(.)\/+$/, '$1')
  return ops.some((op) => {
    const [opMethod, opPath] = op.split(' ')
    if (opMethod.toUpperCase() !== method.toUpperCase()) return false
    const pattern = opPath.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\?\{[^}]+\\?\}/g, '[^/]+')
    return new RegExp('^' + pattern + '$').test(clean)
  })
}

function checkRequest(req, ctx) {
  const url = new URL(req.url)
  if (url.protocol === 'data:' || url.protocol === 'blob:') return { allowed: true, reason: 'ok' }
  if (url.origin !== new URL(ctx.targetOrigin).origin) return { allowed: false, reason: 'off-origin' }
  if (ctx.env !== 'production') return { allowed: true, reason: 'ok' }
  const method = req.method.toUpperCase()
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) return { allowed: false, reason: 'mutating-method' }
  if (url.pathname.startsWith('/api/') || url.pathname === '/api') {
    if (method === 'OPTIONS') return { allowed: true, reason: 'ok' }
    if (!matchOperation('GET', url.pathname, ctx.config.readOnlyOperations)) {
      return { allowed: false, reason: 'not-allowlisted' }
    }
  }
  return { allowed: true, reason: 'ok' }
}

function createBudget(max) {
  let used = 0
  return {
    spend(n = 1) {
      if (used + n > max) throw new BudgetExceededError(`Action budget of ${max} exhausted`)
      used += n
    },
    remaining: () => max - used
  }
}

function createFiveXXTracker(threshold) {
  let streak = 0
  return {
    record(status) {
      streak = status >= 500 ? streak + 1 : 0
      return streak >= threshold
    }
  }
}

function needsApiThrottle(req, ctx) {
  return ctx.env === 'production' && new URL(req.url).pathname.startsWith('/api/')
}

module.exports = {
  loadConfig,
  classifyTarget,
  matchOperation,
  checkRequest,
  createBudget,
  createFiveXXTracker,
  needsApiThrottle,
  BudgetExceededError,
  GuardTrippedError
}
