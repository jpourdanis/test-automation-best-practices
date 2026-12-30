// The coverage gate: merges the coverage of every test job and requires 80%.
// Fails when an expected input is missing or empty, because a job that produced
// nothing would otherwise go unnoticed, or raise the percentage.
//
// Usage: node scripts/check-coverage.mjs <dir> <input>...
//   <dir>/<input>/*.json are the Istanbul coverage files of one job.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const [dir, ...inputs] = process.argv.slice(2)
if (!dir || inputs.length === 0) {
  console.error('Usage: node scripts/check-coverage.mjs <dir> <input>...')
  process.exit(2)
}

const merged = fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-'))
try {
  const missing = inputs.filter((input) => {
    const folder = path.join(dir, input)
    const files = fs.existsSync(folder) ? fs.readdirSync(folder).filter((file) => file.endsWith('.json')) : []
    let covered = 0
    for (const file of files) {
      try {
        covered += Object.keys(JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8')) ?? {}).length
      } catch (error) {
        throw new Error(`Coverage gate failed: cannot read ${input}/${file}`, { cause: error })
      }
      fs.copyFileSync(path.join(folder, file), path.join(merged, `${input}-${file}`))
    }
    return covered === 0
  })
  if (missing.length > 0) {
    console.error(`Coverage gate failed: no coverage from ${missing.join(', ')}`)
    process.exitCode = 1
  } else {
    const limits = ['--lines=80', '--functions=80', '--branches=80']
    const { status } = spawnSync('npx', ['nyc', 'check-coverage', `--temp-dir=${merged}`, ...limits], {
      stdio: 'inherit'
    })
    if (status === 0) console.log(`Coverage gate passed with ${inputs.length} inputs`)
    process.exitCode = status ?? 1
  }
} finally {
  fs.rmSync(merged, { recursive: true, force: true })
}
