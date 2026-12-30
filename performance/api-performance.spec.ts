import http from 'k6/http'
import { check, group, sleep } from 'k6'
import { Counter, Rate } from 'k6/metrics'
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js'
import { getConfig } from './utils/utils.ts'
import { generateAllureReport } from './utils/allure-reporter.js'

// Resolve API URL from env (production) or fall back to local
const API_URL = __ENV.API_URL ?? 'http://127.0.0.1:5001'

const successfulActionsRate = new Rate('successful_actions_rate')
const successfulActionsCount = new Counter('successful_actions_count')
// Tracks POST /api/colors responses that were rejected by the rate limiter (429)
const rateLimitedRequests = new Counter('rate_limited_requests')

// Load test configurations from external JSON file
const configs = JSON.parse(open('./configs/test-config.json'))
const testType = __ENV.TEST_TYPE
const testConfig = getConfig(configs, testType)

// Support both per-vu-iterations (smoke) and ramping-vus (load) executor shapes.
// maxDuration is a scenario-level option and is NOT valid at the global options level in k6.
export const options =
  testConfig.executor === 'per-vu-iterations'
    ? {
        vus: testConfig.vus,
        iterations: testConfig.iterations,
        thresholds: testConfig.thresholds
      }
    : {
        stages: testConfig.stages,
        thresholds: testConfig.thresholds
      }

export function setup() {
  console.log(`Running API ${testType?.toUpperCase() || 'DEFAULT'} test 🚀`)
  console.log(`API URL: ${API_URL}`)
  const serverCheck = http.get(`${API_URL}/api/colors`)
  if (serverCheck.status !== 200) {
    throw new Error(`Server is not reachable. Status: ${serverCheck.status}`)
  }
}

export default function apiPerformanceTest() {
  const newColorName = 'TestColor ' + Math.random().toString(36).substring(2, 8)
  const newColorHex =
    '#' +
    Math.floor(Math.random() * 16777215)
      .toString(16)
      .padStart(6, '0')

  const colorPayload = JSON.stringify({
    name: newColorName,
    hex: newColorHex
  })

  const requestParams = {
    headers: {
      'Content-Type': 'application/json'
    }
  }

  const colorUrl = `${API_URL}/api/colors/${encodeURIComponent(newColorName)}`
  const send = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload: string | null = null) => {
    const response = http.request(method, url, payload, requestParams)
    console.log(`[API Request] ${method} ${url} - Payload: ${payload ?? 'None'}`)
    console.log(`[API Response] ${method} ${url} - Status: ${response.status} - Body: ${response.body}`)
    return response
  }
  // An error page is not JSON: count that as a failed check, not as a crashed iteration.
  const field = (r: { json: (selector?: string) => unknown }, selector?: string) => {
    try {
      return selector === undefined ? r.json() : r.json(selector)
    } catch {
      return undefined
    }
  }

  // GET /api/colors is not rate-limited — safe to call every iteration
  let listed = false
  group('Catalog Browsing', function () {
    listed = check(send('GET', `${API_URL}/api/colors`), {
      'List colors status is 200': (r) => r.status === 200,
      'Response is a non-empty array': (r) => {
        const body = field(r)
        return Array.isArray(body) && body.length > 0
      }
    })
  })

  // POST /api/colors is rate-limited: 100 requests per 15 min per IP.
  // The sleep at the end of each iteration keeps per-VU throughput well below that ceiling.
  group('Color Management', function () {
    const createResponse = send('POST', `${API_URL}/api/colors`, colorPayload)

    if (createResponse.status === 429) {
      rateLimitedRequests.add(1)
      successfulActionsRate.add(false)
      console.warn(
        `[Rate Limit] POST /api/colors was rate-limited (429). Backing off for ${testConfig.sleepMin || 10}s...`
      )
      sleep(testConfig.sleepMin || 10)
      return
    }

    const created = check(createResponse, {
      'Color creation status is 201': (r) => r.status === 201,
      'Created hex matches': (r) => field(r, 'hex') === newColorHex
    })

    // The name belongs to a color this iteration did not create, so leave it alone.
    if (createResponse.status === 409) {
      successfulActionsRate.add(false)
      return
    }

    // After any other failure every step still runs: the report shows all of them,
    // and the DELETE cleans up a color that was saved although the reply was an error.
    const retrieved = check(send('GET', colorUrl), {
      'Retrieve color status is 200': (r) => r.status === 200,
      'Retrieved correct hex': (r) => field(r, 'hex') === newColorHex
    })

    // Update the hex value — PUT is not rate-limited
    const updatedHex =
      '#' +
      Math.floor(Math.random() * 16777215)
        .toString(16)
        .padStart(6, '0')
    const updated = check(send('PUT', colorUrl, JSON.stringify({ hex: updatedHex })), {
      'Update color status is 200': (r) => r.status === 200,
      'Updated hex matches': (r) => field(r, 'hex') === updatedHex
    })

    const deleted = check(send('DELETE', colorUrl), {
      'Delete color status is 200': (r) => r.status === 200
    })

    // One user action is the whole cycle: it succeeds only if every step did.
    const succeeded = listed && created && retrieved && updated && deleted
    successfulActionsRate.add(succeeded)
    if (succeeded) successfulActionsCount.add(1)
  })

  // Production configs set sleepMin/sleepMax to stay within the 100 POST/15 min rate limit.
  // Local configs leave these undefined, falling back to the original 1–3 s range.
  const sleepMin = testConfig.sleepMin ?? 1
  const sleepMax = testConfig.sleepMax ?? 3
  sleep(sleepMin + Math.random() * (sleepMax - sleepMin))
}

export function handleSummary(data: any) {
  const testName = 'API Performance Test'
  const fileName = 'api-performance.spec.ts'
  const allureResult = generateAllureReport(data, testName, fileName)
  const uuid = allureResult.uuid

  return {
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
    [`allure-results/${uuid}-result.json`]: JSON.stringify(allureResult),
    [`allure-results/${uuid}-attachment.txt`]: textSummary(data, {
      indent: ' ',
      enableColors: false
    })
  }
}
