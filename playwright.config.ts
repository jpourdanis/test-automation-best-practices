import { PlaywrightTestConfig, devices } from '@playwright/test'
import { defineBddConfig } from 'playwright-bdd'
import * as fs from 'node:fs'
import * as path from 'node:path'

// When running locally, load RESEED_API_TOKEN from server/.env so test hooks
// can call POST /api/reseed. In CI/Docker the var is injected via the environment.
if (!process.env.RESEED_API_TOKEN) {
  try {
    const envContent = fs.readFileSync(path.join(__dirname, 'server', '.env'), 'utf8')
    const match = envContent.match(/^RESEED_API_TOKEN=(.+)$/m)
    if (match) process.env.RESEED_API_TOKEN = match[1].trim()
  } catch {
    /* file absent; RESEED_API_TOKEN must be set externally */
  }
}

const testDir = defineBddConfig({
  features: 'e2e/features/*.feature',
  steps: 'e2e/tests/bdd.spec.ts'
})

const isBrowserStack = process.env.BROWSERSTACK === 'true'
const isPercyEnabled = !!process.env.PERCY_TOKEN

// Tests that don't make sense on BrowserStack: visual diffs are environment-specific
// and BDD tests are covered by the Chrome project already
const BS_IGNORE = [/.*visual\.spec\.ts$/, /.*\.feature\.spec.*$/]

const config: PlaywrightTestConfig = {
  // If a test fails then passes on a retry, Allure marks it as flaky automatically.
  retries: process.env.CI || isBrowserStack ? 2 : 0,

  // Global setup for one-time initialization
  globalSetup: require.resolve('./e2e/global-setup'),
  // Parralelize all tests, including BDD tests, to speed up execution
  fullyParallel: true,
  testDir: 'e2e',
  // Where to store visual snapshots
  snapshotDir: 'e2e/snapshots',
  // Template used for snapshot paths
  snapshotPathTemplate: 'e2e/snapshots/{arg}{ext}',
  // When running in CI/Docker or against BrowserStack we expect the app to be started externally
  webServer:
    process.env.CI || isBrowserStack
      ? undefined
      : {
          command: 'docker-compose up',
          port: 3000,
          timeout: 120000, // 2 minutes timeout for server to start
          reuseExistingServer: true
        },
  projects: isBrowserStack
    ? [
        // ── Desktop browsers ────────────────────────────────────────────────
        {
          name: 'bs-chrome-win11',
          use: { ...devices['Desktop Chrome'] },
          testIgnore: BS_IGNORE
        },
        {
          name: 'bs-firefox-win11',
          use: { ...devices['Desktop Firefox'] },
          testIgnore: BS_IGNORE
        },
        {
          name: 'bs-safari-ventura',
          use: { ...devices['Desktop Safari'] },
          testIgnore: BS_IGNORE
        },
        // ── Mobile devices ──────────────────────────────────────────────────
        {
          name: 'bs-pixel-7',
          use: { ...devices['Pixel 7'] },
          testIgnore: BS_IGNORE
        },
        {
          name: 'bs-iphone-15',
          use: { ...devices['iPhone 15'] },
          testIgnore: BS_IGNORE
        }
      ]
    : [
        {
          name: 'Chrome',
          use: {
            ...devices['Desktop Chrome'],
            launchOptions: {
              args: [
                `--remote-debugging-port=${9222 + (process.env.TEST_WORKER_INDEX ? parseInt(process.env.TEST_WORKER_INDEX) : 0)}`
              ]
            }
          },
          // Exclude BDD tests from the default Chrome run to avoid duplicate runs
          testIgnore: /.*\.feature\.spec.*$/
        },
        {
          name: 'BDD',
          testDir,
          use: {
            ...devices['Desktop Chrome']
          }
        },
        ...(process.env.CROSS_BROWSER === 'true'
          ? [
              {
                name: 'Firefox',
                use: {
                  ...devices['Desktop Firefox']
                },
                testMatch: /.*cross-browser\.spec\.ts/
              },
              {
                name: 'WebKit',
                use: {
                  ...devices['Desktop Safari']
                },
                testMatch: /.*cross-browser\.spec\.ts/
              },
              {
                name: 'Chrome',
                use: {
                  ...devices['Desktop Chrome']
                },
                testMatch: /.*cross-browser\.spec\.ts/
              }
            ]
          : []),
        // Percy project for visual regression testing in production
        ...(isPercyEnabled
          ? [
              {
                name: 'percy',
                use: {
                  ...devices['Desktop Chrome']
                },
                testMatch: /.*visual\.spec\.ts/
              }
            ]
          : [])
      ],
  use: {
    headless: true,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    baseURL: process.env.BASE_URL || 'http://localhost:3000'
  },

  //Configured the allure-playwright reporter to handle specific flaky categories
  reporter:
    process.env.CI || isBrowserStack
      ? [
          [
            'allure-playwright',
            {
              detail: true,
              suiteTitle: false,
              // Automatically mark known random errors as flaky without needing a retry pass
              categories: [
                {
                  name: 'Flaky Network Issues',
                  messageRegex: '.*timeout.*|.*ECONNRESET.*|.*fetch failed.*',
                  matchedStatuses: ['failed', 'broken'],
                  flaky: true
                }
              ],
              links: {
                issue: {
                  urlTemplate: `${(process.env.JIRA_BASE_URL || 'https://your-company.atlassian.net').replace(/\/+$/, '')}/browse/%s`,
                  nameTemplate: 'Jira: %s'
                }
              }
            }
          ],
          ['list'],
          ['html', { open: 'never' }]
        ]
      : [
          ['html', { open: 'never' }],
          ['allure-playwright'], // Kept default for local runs, but you can copy the object above if you want categories locally too
          ['list']
        ]
}

export default config
