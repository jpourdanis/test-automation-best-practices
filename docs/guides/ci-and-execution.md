# CI and execution strategy

[← Back to the README](../../README.md)

## 15. Test Automation Pyramid: Unit Tests First

```mermaid
flowchart BT
  U["Unit and component tests<br/>milliseconds, most of the tests"] --> I["Integration and contract tests<br/>real MongoDB, seconds"]
  I --> E["End-to-end tests<br/>full stack, minutes, fewest tests"]
```

**The problem:** Running all tests (Unit → Integration → E2E) every commit wastes CI minutes. A broken utility function still burns 10 minutes downloading Docker images and spinning up browsers.

**The solution:** The CI pipeline's `needs` graph maps to the pyramid layers. If the base fails, nothing above it runs.

```yaml
# .github/workflows/ci.yml
jobs:
  backend-unit-tests: # Layer 1 — runs immediately
  frontend-unit-tests: # Layer 1 — runs immediately

  backend-integration-tests:
    needs: [backend-unit-tests] # Layer 2 — only if Layer 1 passes

  e2e-sharded:
    needs: [backend-integration-tests, frontend-unit-tests] # Layer 3
```

---

## 16. Cross-Platform Testing with Docker

**Files:** [`Dockerfile`](../../Dockerfile) · [`docker-compose.yml`](../../docker-compose.yml)

**The problem:** Visual regression tests fail randomly in CI because Linux, macOS, and Windows render fonts and anti-aliasing differently.

**The solution:** All tests run inside the official `mcr.microsoft.com/playwright` Docker image — one consistent Linux renderer regardless of the developer's OS.

---

## 17. Cross-Browser Testing Strategy

**File:** [`playwright.config.ts`](../../playwright.config.ts)

**The problem:** Running every test on all three browser engines triples CI execution time, destroying the developer feedback loop.

**The solution:** Every spec runs on Chromium. One small spec, `cross-browser.spec.ts`, also runs on Firefox and WebKit, which are enabled by an environment variable. The CI job for it leaves Chromium out, because the shards already run that spec there.

```typescript
// playwright.config.ts
projects: [
  { name: 'Chrome', use: { ...devices['Desktop Chrome'] } },
  ...(process.env.CROSS_BROWSER === 'true'
    ? [
        { name: 'Firefox', use: { ...devices['Desktop Firefox'] } },
        { name: 'WebKit',  use: { ...devices['Desktop Safari']  } },
      ]
    : []),
],
```

```bash
npm run test                  # Fast (Chromium only)
npm run test:cross-browser    # The cross-browser spec on Chromium, Firefox and WebKit
```

---

## 18. Parallel Execution & Sharding

**The problem:** A growing E2E suite running sequentially on one machine eventually blocks deployments for an hour.

**The solution:** `fullyParallel: true` in Playwright for local CPU parallelism. GitHub Actions matrix sharding distributes the suite across multiple independent runners simultaneously.

```yaml
# .github/workflows/ci.yml
strategy:
  fail-fast: false
  matrix:
    shardIndex: [1, 2, 3, 4]
    shardTotal: [4]

steps:
  # PLAYWRIGHT_BLOB=true makes each shard write a blob, which a later job merges into one report
  - run: npx playwright test --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }}
```

---

## 19. Testing in Production & Ephemeral Environments

**The problem:** Tests passing against a local Docker container don't prove the app works on production infrastructure (edge networks, serverless routing, environment variables).

**The solution:** Every PR triggers a Vercel preview deployment. The E2E suite runs against the live preview URL — real infrastructure, real network, real confidence.

```yaml
# .github/workflows/ci.yml
- name: Deploy to Vercel (Preview)
  id: vercel-deploy
  uses: amondnet/vercel-action@v25
  with:
    vercel-token: ${{ secrets.VERCEL_TOKEN }}

- name: E2E against Vercel Preview
  env:
    BASE_URL: ${{ steps.vercel-deploy.outputs.preview-url }}
  run: npm run test:e2e:prod
```

```bash
# Run against any live URL from your local machine
BASE_URL=https://test-automation-best-practices.vercel.app npm run test:e2e:prod
```

---

## 20. Weekly Builds & Scheduled Runs

**The problem:** A third-party API silently ships a breaking change at 3 AM. Without scheduled runs, nobody knows until users report it.

**The solution:** Full suite runs every Sunday at midnight UTC, regardless of commits. Acts as a heartbeat monitor — catches time/date bugs, dependency drift, and environmental degradation.

```yaml
# .github/workflows/ci.yml
on:
  schedule:
    - cron: '0 0 * * 0' # Every Sunday at midnight UTC
```

---

## 21. Production Testing

> [!WARNING]
> The BrowserStack specs and the k6 API test create, change and delete colors in the live demo database. They use random names and clean up after themselves. Point `BASE_URL` and `API_URL` only at an environment where that is acceptable.

**Files:** [`playwright.config.ts`](../../playwright.config.ts) · [`browserstack.yml`](../../browserstack.yml) · [`.percy.yml`](../../.percy.yml) · [`e2e/tests/visual.spec.ts`](../../e2e/tests/visual.spec.ts) · [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)

**The problem:** Docker-based E2E tests run on a single browser engine on a Linux VM. They cannot catch Safari-specific layout bugs, Android rendering differences, or the real-world performance characteristics of a mobile network. Additionally, functional tests don't validate visual correctness — unintended layout shifts and color changes slip through.

**The solution:** A two-pronged production validation strategy:

1. **BrowserStack for Functional E2E Testing** — Set `BROWSERSTACK=true` to switch Playwright from local Docker projects to five BrowserStack cloud targets (three desktop browsers + two real mobile devices) running against the live Vercel deployment.
2. **Percy for Visual Regression Testing** — Capture pixel-perfect snapshots at multiple viewports against production, with cloud-based comparison and team approval workflows.

**Why it matters:**

- **Cross-browser confidence** — Safari/WebKit renders fonts, CSS custom properties, and scrolling differently from Linux. Real mobile devices exercise touch events and viewport meta behaviour that emulation approximates.
- **Production URL validation** — Running against live Vercel catches CDN configuration, edge-function routing, and environment-variable mismatches that Docker tests miss.
- **Visual regression detection** — Unintended layout shifts and styling changes that pass all functional tests are caught by pixel-perfect comparison.
- **Team collaboration** — Non-technical team members review and approve visual changes in Percy UI before merge.
- **Single source of truth** — Both tests run the same test code against production; only environment variables differ.

### BrowserStack E2E Testing

```typescript
// playwright.config.ts — projects switch automatically when BROWSERSTACK=true
const isBrowserStack = process.env.BROWSERSTACK === 'true'

projects: isBrowserStack
  ? [
      { name: 'bs-chrome-win11', use: { ...devices['Desktop Chrome'] }, testIgnore: BS_IGNORE },
      { name: 'bs-firefox-win11', use: { ...devices['Desktop Firefox'] }, testIgnore: BS_IGNORE },
      { name: 'bs-safari-ventura', use: { ...devices['Desktop Safari'] }, testIgnore: BS_IGNORE },
      { name: 'bs-pixel-7', use: { ...devices['Pixel 7'] }, testIgnore: BS_IGNORE },
      { name: 'bs-iphone-15', use: { ...devices['iPhone 15'] }, testIgnore: BS_IGNORE }
    ]
  : [/* local Chrome / BDD / cross-browser projects */]
```

```yaml
# browserstack.yml — authentication, build metadata, and parallelism
userName: ${BROWSERSTACK_USERNAME}
accessKey: ${BROWSERSTACK_ACCESS_KEY}
projectName: Test Automation Best Practices
buildName: Production E2E (BrowserStack)
parallelsPerPlatform: 2
networkLogs: true
video: true
```

```yaml
# .github/workflows/ci.yml — manual trigger or weekly schedule
e2e-browserstack:
  name: E2E Tests (BrowserStack - Production)
  if: |
    (github.event_name == 'workflow_dispatch' && github.event.inputs.run_browserstack == 'true') ||
    github.event_name == 'schedule'
  steps:
    - run: npm install -D browserstack-node-sdk
    - name: Run E2E tests on BrowserStack
      env:
        BROWSERSTACK: 'true'
        BASE_URL: https://test-automation-best-practices.vercel.app/
        BROWSERSTACK_USERNAME: ${{ secrets.BROWSERSTACK_USERNAME }}
        BROWSERSTACK_ACCESS_KEY: ${{ secrets.BROWSERSTACK_ACCESS_KEY }}
      run: npx browserstack-node-sdk playwright test e2e/tests/
```

### Percy Visual Regression Testing

```yaml
# .percy.yml — viewport and browser configuration
version: 2
allowed-hosts:
  - localhost
  - test-automation-best-practices.vercel.app

browsers:
  - name: chrome
    widths:
      - 1280 # Desktop
      - 1920 # Desktop XL
      - 768 # Tablet
      - 375 # Mobile
```

```typescript
// e2e/tests/visual.spec.ts — Percy snapshots for production
import { percySnapshot } from '@percy/playwright'

test.describe('Percy Visual Regression – Production', () => {
  test.skip(!process.env.PERCY_TOKEN, 'Skipping Percy tests — PERCY_TOKEN not set.')

  const percyViewports = [
    { label: 'desktop', width: 1280, height: 720 },
    { label: 'desktop-xl', width: 1920, height: 1080 },
    { label: 'tablet', width: 768, height: 1024 },
    { label: 'mobile', width: 375, height: 667 }
  ]

  for (const vp of percyViewports) {
    test.describe(`Percy – ${vp.label} (${vp.width}×${vp.height})`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } })

      test('homepage initial state', async ({ page }) => {
        await page.goto('/')
        await page.waitForLoadState('networkidle')
        await percySnapshot(page, `Homepage – ${vp.label}`, { widths: [vp.width] })
      })

      test('homepage after color change', async ({ page, homePage }) => {
        await homePage.goto()
        const responsePromise = page.waitForResponse(
          (resp) => resp.url().includes('/api/colors/Yellow') && resp.status() === 200
        )
        await homePage.clickColorButton('Yellow')
        await responsePromise
        await page.waitForLoadState('networkidle')
        await percySnapshot(page, `Homepage with Yellow – ${vp.label}`, { widths: [vp.width] })
      })
    })
  }
})
```

### Production Performance Testing with k6

The `browserstack.yml` workflow chains two additional jobs after Percy to load-test the live production environment: `performance-testing-api-prod` and `performance-testing-ui-prod`. Both run only on the manual trigger and the weekly schedule, using `TEST_TYPE: production-load` / `production-load-ui` — configurations tuned to stay within the 100 POST/15-min rate limit.

**Why run performance tests against production:**

- **Real infrastructure** — CDN edge latency, serverless cold starts, and connection-pool behaviour only surface against a live deployment; a Docker container on a CI runner hides them all
- **Rate-limit validation** — the test suite deliberately handles `429` responses and backs off, proving the limiter fires at the correct threshold under real load
- **End-to-end latency baseline** — p95 thresholds enforced in CI catch regressions before they affect users

**API performance test** — full CRUD lifecycle per VU (Create → Read → Update → Delete), with automatic backoff on `429`:

```typescript
// performance/api-performance.spec.ts
const API_URL = __ENV.API_URL ? __ENV.API_URL.replace(/\/$/, '') : 'http://127.0.0.1:5001'

export function setup() {
  const serverCheck = http.get(`${API_URL}/api/colors`)
  if (serverCheck.status !== 200) throw new Error(`Server is not reachable. Status: ${serverCheck.status}`)
}

export default function apiPerformanceTest() {
  group('Color Management', function () {
    const createResponse = http.post(`${API_URL}/api/colors`, colorPayload, requestParams)

    if (createResponse.status === 429) {
      rateLimitedRequests.add(1)
      sleep(testConfig.sleepMin || 10) // back off — stay within 100 req/15 min
      return
    }

    const created = check(createResponse, { 'Color creation status is 201': (r) => r.status === 201 })
    // ... then read, update and delete, each with its own checks
    successfulActionsRate.add(created && retrieved && updated && deleted)
  })

  sleep(sleepMin + Math.random() * (sleepMax - sleepMin)) // paced to respect rate limit
}
```

**UI performance test** — browser-driven Chromium scenario (page load → color selection → verified language change), with health-check before the run:

```typescript
// performance/ui-performance.spec.ts
const BASE_URL = __ENV.BASE_URL ? __ENV.BASE_URL.replace(/\/$/, '') : 'http://127.0.0.1:3000'

export function setup() {
  const serverCheck = http.get(`${API_URL}/api/colors`)
  if (serverCheck.status !== 200) throw new Error(`Server is not reachable. Status: ${serverCheck.status}`)
}

export default async function performanceTest() {
  page = await context.newPage()

  await page.goto(BASE_URL)
  check(page, { 'Homepage header is visible': () => header.isVisible() })

  await colorButton.click() // random color selection
  // Switch to Spanish and back, checking the heading and <html lang> each time
  const languageChanged = (await languageShown('es', es.title)) && (await languageShown('en', en.title))
  check(page, { 'Color updated successfully': () => textContent.includes(expectedHex) })
}
```

**CI jobs in `browserstack.yml`** — sequenced after Percy so the full production validation chain is `e2e-production → visual-regression-percy → performance-testing-api-prod → performance-testing-ui-prod`:

```yaml
performance-testing-api-prod:
  needs: [visual-regression-percy]
  steps:
    - name: Run API Production Load Test
      env:
        TEST_TYPE: production-load
        API_URL: ${{ env.PRODUCTION_URL }}
      run: npm run test:perf:api:load:prod

performance-testing-ui-prod:
  needs: [performance-testing-api-prod]
  steps:
    - name: Run UI Production Load Test
      env:
        K6_BROWSER_ENABLED: 'true'
        TEST_TYPE: production-load-ui
        BASE_URL: ${{ env.PRODUCTION_URL }}
      run: dbus-run-session -- npm run test:perf:ui:load:prod
```

### Usage

```bash
# Run BrowserStack E2E tests locally
BROWSERSTACK=true \
BROWSERSTACK_USERNAME=your_user \
BROWSERSTACK_ACCESS_KEY=your_key \
BASE_URL=https://test-automation-best-practices.vercel.app/ \
npx browserstack-node-sdk playwright test e2e/tests/

# Run Percy visual regression tests locally
PERCY_TOKEN=your_percy_token \
BASE_URL=https://test-automation-best-practices.vercel.app/ \
npm run test:visual:percy

# Run production performance tests locally
TEST_TYPE=production-load API_URL=https://test-automation-best-practices.vercel.app npm run test:perf:api:load:prod
TEST_TYPE=production-load-ui BASE_URL=https://test-automation-best-practices.vercel.app npm run test:perf:ui:load:prod

# Or in CI/CD (all run automatically with respective triggers):
# - BrowserStack, Percy & Performance: Manual trigger or weekly schedule
```

> [!NOTE]
> **Production Testing Strategy:**
>
> - **BrowserStack Functional Tests** — Validate user interactions and API contracts across real browsers and devices (Chrome, Firefox, Safari on desktop; Chrome, Safari on mobile)
> - **Percy Visual Tests** — Detect pixel-perfect visual regressions at multiple viewports (1280, 1920, 768, 375 widths) with team approval workflow
> - **k6 Performance Tests** — Load-test the live API (full CRUD lifecycle) and UI (browser-driven Chromium) against production thresholds; automatic `429` backoff validates rate-limiting behaviour
> - **Sequenced pipeline** — `e2e-production → percy → perf-api → perf-ui`; each stage builds confidence before the next heavier test type runs
> - **Same Test Code** — All suites target the same `PRODUCTION_URL`; only `TEST_TYPE`, `BROWSERSTACK`, and `PERCY_TOKEN` differ between local and CI runs

---

## 22. Automated Container Health & Security Scanning with Trivy

**The problem:** Two failure modes — brittle `sleep` loops that don't understand container lifecycle cause tests to start before services are ready; third-party packages and base Docker images carry known CVEs discovered late in the cycle when fixes are expensive.

**The solution:** Native Docker healthchecks + the `--wait` flag in CI guarantee every service is healthy before tests run. Two-layer security scanning — `npm audit` for Node.js dependencies, Trivy for deep filesystem and container image analysis — catches vulnerabilities before they ship.

**Container health checks**

```yaml
# docker-compose.yml
healthcheck:
  test: [
      'CMD',
      'node',
      '-e',
      "const http = require('http'); http.get('http://127.0.0.1:3000/api/colors',
      (r) => { process.exit(r.statusCode === 200 ? 0 : 1); }).on('error', () => process.exit(1));"
    ]
  interval: 5s
  timeout: 5s
  start_period: 15s
  retries: 10
```

```yaml
# ci.yml — no more wait scripts
- run: docker compose up -d --build --wait app api mongo
```

```bash
docker ps --format "{{.Names}}: {{.Status}}"
# test-automation-app: Up 2 minutes (healthy)
```

**Security scanning**

> [!CAUTION]
> **Trivy Supply Chain Incident (March 2026)**
> Malicious actors compromised Aqua Security's build pipeline and injected credential-stealing code into Trivy versions `0.69.4`–`0.69.6` and repointed GitHub Action release tags. This project **strict-pins** the Action to an immutable commit SHA and hard-pins the Docker image version.
>
> ```yaml
> uses: aquasecurity/trivy-action@57a97c7e7821a5776cebc9bb87c984fa69cba8f1
> with:
>   trivy-version: '0.69.3'
> ```

```bash
npm run security:audit                # npm audit
npm run security:scan:code            # Trivy filesystem scan
npm run security:scan:container:app   # Trivy container scan (frontend)
npm run security:scan:container:api   # Trivy container scan (backend)
```
