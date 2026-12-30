// Proves the coverage gate can fail. Run with: npm run test:scripts
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

const root = path.resolve(import.meta.dirname, '..')
const loc = { start: { line: 1, column: 0 }, end: { line: 1, column: 1 } }

/** Istanbul coverage of one fully executed file with 100 branches, `covered` of them taken. */
const coverage = (covered) => {
  const file = path.join(root, 'src', 'fixture.ts')
  const branches = Array.from({ length: 100 }, (_, i) => (i < covered ? 1 : 0))
  return {
    [file]: {
      path: file,
      statementMap: { 0: loc },
      s: { 0: 1 },
      fnMap: { 0: { name: 'f', decl: loc, loc, line: 1 } },
      f: { 0: 1 },
      branchMap: { 0: { type: 'switch', loc, line: 1, locations: branches.map(() => loc) } },
      b: { 0: branches }
    }
  }
}

const runGate = (t, inputs) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  for (const [name, data] of Object.entries(inputs)) {
    fs.mkdirSync(path.join(dir, name))
    fs.writeFileSync(path.join(dir, name, 'coverage.json'), typeof data === 'string' ? data : JSON.stringify(data))
  }
  const args = [path.join(root, 'scripts', 'check-coverage.mjs'), dir, 'unit', 'shard-1']
  const { status, stdout, stderr } = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' })
  return { status, output: stdout + stderr }
}

test('80% branches passes', (t) => {
  const { status, output } = runGate(t, { unit: coverage(80), 'shard-1': coverage(80) })
  assert.equal(status, 0, output)
})

test('79% branches fails', (t) => {
  const { status, output } = runGate(t, { unit: coverage(79), 'shard-1': coverage(79) })
  assert.equal(status, 1, output)
  assert.match(output, /branches \(79%\)/)
})

test('a missing shard fails, whatever the coverage of the rest', (t) => {
  const { status, output } = runGate(t, { unit: coverage(100) })
  assert.equal(status, 1, output)
  assert.match(output, /no coverage from shard-1/)
})

test('an empty shard fails', (t) => {
  const { status, output } = runGate(t, { unit: coverage(100), 'shard-1': {} })
  assert.equal(status, 1, output)
  assert.match(output, /no coverage from shard-1/)
})

test('a truncated file fails and is named', (t) => {
  const { status, output } = runGate(t, { unit: coverage(100), 'shard-1': '{"src/App.tsx":' })
  assert.equal(status, 1, output)
  assert.match(output, /cannot read shard-1\/coverage\.json/)
})
