'use strict'
// Generates qa-factory/contexts/resolved-context.yml from live repository sources
// so AI QA agents always read current API contracts, POM locators, E2E inventory,
// and MCP connectors instead of stale prose.
//
//   node scripts/generate-qa-context.js          regenerate resolved-context.yml
//   node scripts/generate-qa-context.js --check  exit 1 if resolved-context.yml is stale

const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const outputPath = path.join(root, 'qa-factory', 'contexts', 'resolved-context.yml')
const checkOnly = process.argv.includes('--check')

function readText(relPath) {
  return fs.readFileSync(path.join(root, relPath), 'utf8')
}

function readJson(relPath) {
  return JSON.parse(readText(relPath))
}

function listFiles(relDir, filterFn) {
  const absDir = path.join(root, relDir)
  if (!fs.existsSync(absDir)) return []
  return fs
    .readdirSync(absDir)
    .filter((entry) => {
      const full = path.join(absDir, entry)
      return fs.statSync(full).isFile() && (!filterFn || filterFn(entry))
    })
    .sort((a, b) => a.localeCompare(b))
    .map((entry) => path.posix.join(relDir, entry))
}

function listSubdirs(relDir) {
  const absDir = path.join(root, relDir)
  if (!fs.existsSync(absDir)) return []
  return fs
    .readdirSync(absDir)
    .filter((entry) => fs.statSync(path.join(absDir, entry)).isDirectory())
    .sort((a, b) => a.localeCompare(b))
}

function extractConnectors() {
  const mcp = readJson('.mcp.json')
  const servers = mcp.mcpServers || {}
  return Object.keys(servers)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const cfg = servers[name]
      const entry = {
        name,
        transport: cfg.type || 'stdio'
      }
      if (cfg.url) entry.url = cfg.url
      if (cfg.command) entry.command = cfg.command
      if (Array.isArray(cfg.args)) {
        const originIdx = cfg.args.indexOf('--allowed-origins')
        if (originIdx !== -1 && cfg.args[originIdx + 1]) {
          entry.allowed_origins = cfg.args[originIdx + 1]
        }
      }
      if (cfg.headers && cfg.headers['X-MCP-Toolsets']) {
        entry.toolsets = cfg.headers['X-MCP-Toolsets']
      }
      return entry
    })
}

function extractApiContract() {
  const spec = readJson('server/openapi.json')
  const pathsObj = spec.paths || {}
  const endpoints = []

  for (const endpointPath of Object.keys(pathsObj).sort((a, b) => a.localeCompare(b))) {
    const methodsObj = pathsObj[endpointPath]
    for (const method of Object.keys(methodsObj).sort((a, b) => a.localeCompare(b))) {
      const op = methodsObj[method]
      const statuses = Object.keys(op.responses || {}).sort((a, b) => a.localeCompare(b))
      const entry = {
        method: method.toUpperCase(),
        path: endpointPath,
        summary: op.summary || '',
        responses: statuses
      }
      if (Array.isArray(op.security) && op.security.length > 0) {
        entry.auth = op.security.flatMap((s) => Object.keys(s)).sort((a, b) => a.localeCompare(b))
      }
      endpoints.push(entry)
    }
  }

  const schemasObj = (spec.components && spec.components.schemas) || {}
  const schemas = Object.keys(schemasObj)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const schema = schemasObj[name]
      const props = schema.properties || {}
      const fields = Object.keys(props)
        .sort((a, b) => a.localeCompare(b))
        .map((propName) => {
          const prop = props[propName]
          const field = { name: propName, type: prop.type || 'unknown' }
          if (prop.pattern) field.pattern = prop.pattern
          return field
        })
      const result = { name, fields }
      if (Array.isArray(schema.required) && schema.required.length > 0) {
        result.required = [...schema.required].sort((a, b) => a.localeCompare(b))
      }
      return result
    })

  return {
    source: 'server/openapi.json',
    title: (spec.info && spec.info.title) || '',
    version: (spec.info && spec.info.version) || '',
    endpoints,
    schemas
  }
}

function extractSeedColors() {
  const serverSource = readText('server/index.js')
  const blockMatch = serverSource.match(/const defaultColors = \[([\s\S]*?)\]/)
  if (!blockMatch) return []
  const matches = [...blockMatch[1].matchAll(/\{\s*name:\s*'([^']+)',\s*hex:\s*'([^']+)'\s*\}/g)]
  return matches.map((m) => ({ name: m[1], hex: m[2] }))
}

function extractHomePagePom() {
  const source = readText('e2e/pages/HomePage.ts')
  const locators = [...source.matchAll(/^\s+readonly\s+(\w+):\s+Locator$/gm)]
    .map((m) => m[1])
    .sort((a, b) => a.localeCompare(b))
  const methods = [...source.matchAll(/^\s+async\s+(\w+)\s*\(/gm)].map((m) => m[1]).sort((a, b) => a.localeCompare(b))
  return {
    file: 'e2e/pages/HomePage.ts',
    locators,
    methods
  }
}

function extractBddFeatures() {
  const featureFiles = listFiles('e2e/features', (f) => f.endsWith('.feature'))
  return featureFiles.map((file) => {
    const content = readText(file)
    const activeLines = content
      .split('\n')
      .filter((line) => !/^\s*#/.test(line))
      .join('\n')
    const jiraTags = [...new Set([...activeLines.matchAll(/@jira:([A-Z0-9_-]+)/g)].map((m) => m[1]))].sort((a, b) =>
      a.localeCompare(b)
    )
    const expectedFailCount = (activeLines.match(/(?:^|\s)@fail(?=\s|$)/gm) || []).length
    const scenarioCount = (activeLines.match(/^\s*Scenario(?: Outline)?:/gm) || []).length
    return {
      file,
      scenarios: scenarioCount,
      expected_fail_tags: expectedFailCount,
      jira_keys: jiraTags
    }
  })
}

function extractLocales() {
  return listFiles('packages/shared/src/locales', (f) => f.endsWith('.json')).map((f) => path.basename(f, '.json'))
}

function needsQuotes(str) {
  if (str === '') return true
  if (/[\r\n]/.test(str)) return true
  if (/^(true|false|null|yes|no|on|off|~)$/i.test(str)) return true
  if (/^[+-]?\d+(\.\d+)?$/.test(str)) return true
  if (/[:#[\]{}&*!|>'"%@`,?\\]|^\s|\s$|^[-?]/.test(str)) return true
  return false
}

function formatScalar(val) {
  if (typeof val === 'boolean' || typeof val === 'number') return String(val)
  const str = String(val)
  if (!needsQuotes(str)) return str
  return JSON.stringify(str)
}

function toYaml(value, indent = 0) {
  const pad = ' '.repeat(indent)
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
          const entries = Object.entries(item)
          const [firstKey, firstVal] = entries[0]
          const firstLine = formatEntry(firstKey, firstVal, indent + 2)
          const rest = entries.slice(1).map(([k, v]) => `${' '.repeat(indent + 2)}${formatEntry(k, v, indent + 2)}`)
          return [`${pad}- ${firstLine}`, ...rest].join('\n')
        }
        return `${pad}- ${formatScalar(item)}`
      })
      .join('\n')
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value)
      .map(([k, v]) => `${pad}${formatEntry(k, v, indent)}`)
      .join('\n')
  }
  return `${pad}${formatScalar(value)}`
}

function formatEntry(key, val, indent) {
  if (Array.isArray(val)) {
    if (val.length === 0) return `${key}: []`
    const allScalars = val.every((x) => x === null || typeof x !== 'object')
    const inline = `[${val.map(formatScalar).join(', ')}]`
    if (allScalars && indent + key.length + 2 + inline.length <= 100) {
      return `${key}: ${inline}`
    }
    return `${key}:\n${toYaml(val, indent + 2)}`
  }
  if (val !== null && typeof val === 'object') {
    return `${key}:\n${toYaml(val, indent + 2)}`
  }
  return `${key}: ${formatScalar(val)}`
}

function buildContextDocument() {
  const pkg = readJson('package.json')
  const contextData = {
    schema_version: 1,
    generator: 'scripts/generate-qa-context.js',
    project: {
      name: pkg.name,
      local_web_url: 'http://localhost:3000',
      local_api_url: 'http://localhost:5001',
      seed_colors: extractSeedColors(),
      locales: extractLocales()
    },
    connectors: extractConnectors(),
    api_contract: extractApiContract(),
    frontend: {
      components: listFiles('src', (f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx') && f !== 'index.tsx'),
      page_objects: [extractHomePagePom()]
    },
    test_inventory: {
      e2e_specs: listFiles('e2e/tests', (f) => f.endsWith('.spec.ts')),
      bdd_features: extractBddFeatures(),
      frontend_unit_tests: listFiles('src', (f) => /\.test\.tsx?$/.test(f)),
      backend_tests: listFiles('server', (f) => /\.(?:int\.)?test\.js$/.test(f))
    },
    factory_assets: {
      agents: listFiles('.claude/agents', (f) => f.endsWith('.md')),
      skills: listSubdirs('.claude/skills').map((dir) => `.claude/skills/${dir}/SKILL.md`),
      memories: listFiles('qa-factory/memories', (f) => f.endsWith('.md') && f !== 'README.md')
    }
  }

  const header = [
    '# AUTO-GENERATED — DO NOT EDIT MANUALLY.',
    '# Regenerate with: npm run qa:context',
    '# Verify freshness:  npm run qa:context:check',
    ''
  ].join('\n')

  return `${header}${toYaml(contextData)}\n`
}

const generated = buildContextDocument()

if (checkOnly) {
  if (!fs.existsSync(outputPath)) {
    console.error(`Missing ${path.relative(root, outputPath)}. Run: npm run qa:context`)
    process.exit(1)
  }
  const normalizeEol = (text) => text.replace(/\r\n/g, '\n')
  const existing = fs.readFileSync(outputPath, 'utf8')
  if (normalizeEol(existing) !== normalizeEol(generated)) {
    console.error(`${path.relative(root, outputPath)} is stale. Run: npm run qa:context`)
    process.exit(1)
  }
  console.log(`${path.relative(root, outputPath)} is up to date.`)
} else {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, generated, 'utf8')
  console.log(`Generated ${path.relative(root, outputPath)}`)
}
