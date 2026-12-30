// Proves the k6 API smoke test can fail: runs it against a small in-memory API,
// once healthy and once per injected defect, and checks both k6's exit code and
// the Allure result. Needs k6 on PATH.
//
// Usage: node scripts/check-k6-api-smoke.mjs
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'

const script = path.resolve(import.meta.dirname, '..', 'performance', 'api-performance.spec.ts')
const THRESHOLDS_FAILED = 99 // k6's exit code for "a threshold was crossed"

const cases = [
  { name: 'healthy API', exit: 0, allure: 'passed' },
  { name: 'DELETE answers 500', exit: THRESHOLDS_FAILED, allure: 'failed', breaks: 'delete' },
  { name: 'PUT answers 200 with the wrong hex', exit: THRESHOLDS_FAILED, allure: 'failed', breaks: 'update' },
  { name: 'POST answers 409', exit: THRESHOLDS_FAILED, allure: 'failed', breaks: 'conflict' }
]

const startApi = (breaks) => {
  const colors = new Map([['Red', '#e74c3c']])
  // Writes to a color that the script was told it did not create
  const foreignWrites = []
  const server = http.createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    const body = raw ? JSON.parse(raw) : {}
    const name = decodeURIComponent(req.url.split('/')[3] ?? '')
    const send = (status, json) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(json))
    }

    if (!name && req.method === 'GET')
      return send(
        200,
        [...colors].map(([n, hex]) => ({ name: n, hex }))
      )
    if (!name && req.method === 'POST') {
      if (breaks === 'conflict') return send(409, { error: 'already exists' })
      colors.set(body.name, body.hex)
      return send(201, body)
    }
    if (breaks === 'conflict' && req.method !== 'GET') foreignWrites.push(req.method)
    if (!colors.has(name)) return send(404, { error: 'Color not found' })
    if (req.method === 'PUT') {
      if (breaks === 'update') return send(200, { name, hex: colors.get(name) })
      colors.set(name, body.hex)
    }
    if (req.method === 'DELETE') {
      if (breaks === 'delete') return send(500, { error: 'Failed to delete color' })
      colors.delete(name)
      return send(200, { message: 'deleted' })
    }
    return send(200, { name, hex: colors.get(name) })
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, foreignWrites })))
}

const runSmoke = async ({ breaks }) => {
  const { server, foreignWrites } = await startApi(breaks)
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'k6-selftest-'))
  fs.mkdirSync(path.join(cwd, 'allure-results'))
  try {
    const env = { ...process.env, TEST_TYPE: 'smoke', API_URL: `http://127.0.0.1:${server.address().port}` }
    const { exit, output } = await new Promise((resolve, reject) => {
      let text = ''
      const k6 = spawn('k6', ['run', script], { cwd, env })
      k6.stdout.on('data', (data) => (text += data))
      k6.stderr.on('data', (data) => (text += data))
      k6.on('error', reject)
      k6.on('close', (code) => resolve({ exit: code, output: text }))
    })
    const results = path.join(cwd, 'allure-results')
    const file = fs.readdirSync(results).find((name) => name.endsWith('-result.json'))
    const allure = file ? JSON.parse(fs.readFileSync(path.join(results, file), 'utf8')).status : 'no result'
    return { exit, allure, output, foreignWrites }
  } finally {
    server.close()
    fs.rmSync(cwd, { recursive: true, force: true })
  }
}

// Each case has its own server and folder, so they can run side by side.
const actual = await Promise.all(cases.map(runSmoke))
cases.forEach((expected, i) => {
  const { exit, allure, output, foreignWrites } = actual[i]
  const ok = exit === expected.exit && allure === expected.allure && foreignWrites.length === 0
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${expected.name}: exit ${exit}, Allure ${allure}${foreignWrites.map((m) => `, unexpected ${m}`).join('')}`
  )
  if (!ok) {
    console.log(`     expected exit ${expected.exit}, Allure ${expected.allure}\n${output}`)
    process.exitCode = 1
  }
})
