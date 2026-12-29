[← Back to README](../README.md)

# Part 4 — Quality Gates & Reporting

Patterns 23–31: MegaLinter & SonarCloud, E2E code coverage, coverage gates, Allure historical reporting & flaky detection, Stryker mutation testing, Dependabot, Playwright security E2E, semantic-release, and Pact + OpenAPI contract testing.

---

## 23. Static Code Analysis with MegaLinter & SonarCloud

**The problem:** Inconsistent formatting, leaked secrets, and dead code accumulate silently. Manual code review can't catch everything at scale.

**The solution:** MegaLinter runs 100+ linters (ESLint, Prettier, Checkov, Secretlint) on every commit. SonarCloud tracks technical debt over time and enforces a strict quality gate on PRs.

```bash
npx --yes mega-linter-runner@latest   # Local MegaLinter run
```

---

## 24. E2E Code Coverage

**Files:** [`e2e/baseFixtures.ts`](../e2e/baseFixtures.ts) · [`e2e/tests/coverage.spec.ts`](../e2e/tests/coverage.spec.ts)

**The problem:** You have hundreds of UI tests but no idea which application code they actually execute. Coverage reveals which features are completely untested.

**The solution:** `vite-plugin-istanbul` instruments the React build (`INSTRUMENT_COVERAGE=1`). After each test, `baseFixtures.ts` collects `window.__coverage__` from every open page and writes it to `.nyc_output/`. NYC aggregates and reports.

```typescript
// e2e/baseFixtures.ts — coverage collection wired into the context fixture
context: async ({ context }, use) => {
  // Inject the beforeunload listener that serialises Istanbul's __coverage__ object
  await context.addInitScript(() =>
    window.addEventListener('beforeunload', () =>
      (window as any).collectIstanbulCoverage(JSON.stringify((window as any).__coverage__))
    )
  )

  if (!fs.existsSync(istanbulCLIOutput)) {
    await fs.promises.mkdir(istanbulCLIOutput, { recursive: true })
  }

  // Expose the collection function to the browser context
  await context.exposeFunction('collectIstanbulCoverage', (coverageJSON: string) => {
    if (coverageJSON) {
      const coverage = JSON.parse(coverageJSON)
      const remapped: Record<string, any> = {}

      // Replaces the internal Docker path with the correct host path
      const hostWorkspace = process.env.HOST_WORKSPACE_PATH || process.cwd()
      const srcDir = path.join(hostWorkspace, 'src')

      for (const [key, value] of Object.entries(coverage)) {
        const newPath = key.replace(/^\/app\/src\//, srcDir + '/')
        const entry = value as any
        entry.path = newPath
        remapped[newPath] = entry
      }

      fs.writeFileSync(
        path.join(istanbulCLIOutput, `playwright_coverage_${generateUUID()}.json`),
        JSON.stringify(remapped)
      )
    }
  })

  await use(context)

  // After each test, flush coverage from all open pages
  for (const page of context.pages()) {
    await page.evaluate(() => (window as any).collectIstanbulCoverage(JSON.stringify((window as any).__coverage__)))
  }
}
```

```typescript
// e2e/tests/coverage.spec.ts — import from baseFixtures to enable collection
import { test, expect } from '../baseFixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('check Turquoise (#1abc9c) is the default background color', async ({ page }) => {
  await expect(page.locator('text=Current color:')).toContainText('1abc9c')
  await expect(page.locator('header')).toHaveCSS('background-color', 'rgb(26, 188, 156)')
})

test.describe('Edge cases and error handling', () => {
  test('handle initial fetch error', async ({ page }) => {
    await page.route('/api/colors', (route) => route.fulfill({ status: 500 }))
    await page.goto('/')
    await expect(page.locator('.error-message')).toHaveText('Failed to load colors')
  })

  test('handle color response missing hex property', async ({ page }) => {
    await page.route('/api/colors/Yellow', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ name: 'Yellow' }) })
    )
    await page.click('text=Yellow')
    await expect(page.locator('text=Current color:')).not.toContainText('undefined')
  })
})
```

```bash
npm run coverage          # Run tests + generate report
npm run coverage:check    # Enforce 80% gate
```

---

## 25. Quality Gates & Coverage Limits

**The problem:** Without automated enforcement, coverage slowly erodes as new features ship without tests. Technical debt compounds silently.

**The solution:** `nyc check-coverage` fails the build if lines, functions, or branches drop below 80%. PRs cannot merge without meeting the gate.

```json
"coverage:check": "nyc check-coverage --lines 80 --functions 80 --branches 80"
```

```yaml
# ci.yml
- name: Enforce 80% Coverage Gate
  run: npm run coverage:check
```

---

## 26. Allure Reports with Historical Data & Flaky Test Detection

**Link:** [Live Allure Report](https://jpourdanis.github.io/test-automation-best-practices/)

**The problem:** `Test failed` in terminal output is useless to stakeholders. Screenshots, videos, and history are scattered across CI artifacts.

**The solution:** `allure-playwright` produces a rich visual dashboard with embedded screenshots, failure categorisation, historical trends, and Jira deep-links. Flaky tests are automatically identified without needing a retry pass.

```typescript
// playwright.config.ts — flaky test auto-detection and Jira integration
reporter: [
  [
    'allure-playwright',
    {
      detail: true,
      suiteTitle: false,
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
          urlTemplate: 'https://your-company.atlassian.net/browse/%s',
          nameTemplate: 'Jira: %s'
        }
      }
    }
  ]
]
```

**Gherkin → Allure metadata via auto-fixture** — no manual reporting boilerplate:

```typescript
// e2e/baseFixtures.ts — maps Gherkin tags to Allure metadata automatically
allureBddMapper: [
  async ({}, use, testInfo) => {
    for (const tag of testInfo.tags) {
      const cleanTag = tag.replace('@', '')
      if (cleanTag.startsWith('epic:')) allure.epic(cleanTag.split(':')[1].replace(/_/g, ' '))
      if (cleanTag.startsWith('feature:')) allure.feature(cleanTag.split(':')[1].replace(/_/g, ' '))
      if (cleanTag.startsWith('story:')) allure.story(cleanTag.split(':')[1].replace(/_/g, ' '))
      if (cleanTag.startsWith('severity:')) allure.severity(cleanTag.split(':')[1])
      if (cleanTag.startsWith('jira:')) allure.issue(cleanTag.split(':')[1])
    }
    await use()
  },
  { auto: true }
]
```

```gherkin
@epic:UI_Components @feature:Theming @story:Background_Color @severity:normal @jira:UI-456
Scenario Outline: Change background color
```

```bash
npx allure serve allure-results
```

---

## 27. Mutation Testing with Stryker Mutator

**Files:** [`server/index.js`](../server/index.js) · [`server/index.test.js`](../server/index.test.js) · [`server/stryker.config.json`](../server/stryker.config.json)

**The problem:** 100% line coverage that still misses bugs. A test that calls `POST /api/colors` but never checks the response status would pass even if the endpoint always returned 500.

**The solution:** Stryker introduces deliberate code mutations — flipping `===` to `!==`, `>` to `<` — then runs the test suite. A _killed_ mutant means your assertions caught the bug. A _surviving_ mutant means your tests are too weak.

**Why coverage ≠ confidence:**

```javascript
// A test with 100% line coverage but zero assertion quality:
test('create color', async () => {
  await request(app).post('/api/colors').send({ name: 'Red', hex: '#ff0000' })
  // No expect() — passes even if server returns 500
})

// A test that kills mutants:
test('returns 409 for a duplicate color name', async () => {
  const res = await request(app).post('/api/colors').send({ name: 'Red', hex: '#ff0000' })
  expect(res.status).toBe(409) // kills: 409 → 200
  expect(res.body.error).toContain('already exists') // kills: error string swapped
})
```

```json
// server/stryker.config.json
{
  "mutate": ["index.js"],
  "testRunner": "jest",
  "reporters": ["clear-text", "html", "progress"],
  "thresholds": { "high": 80, "low": 70, "break": 70 }
}
```

The `break: 70` setting causes Stryker to exit with code 1 if the mutation score falls below 70%, failing the CI pipeline.

```bash
cd server && npm run mutation
```

---

## 28. Automated Dependency Updates

**File:** [`.github/dependabot.yml`](../.github/dependabot.yml)

**The problem:** Manually updating dependencies is tedious. Ignoring them leads to accumulated security debt and painful major-version migrations.

**The solution:** Dependabot opens PRs weekly for both frontend and backend. The CI pipeline runs automatically against every Dependabot PR — you get concrete proof a dependency upgrade doesn't break anything before merging.

```yaml
# .github/dependabot.yml
updates:
  - package-ecosystem: 'npm'
    directory: '/' # Frontend
    schedule: { interval: 'weekly', day: 'monday' }

  - package-ecosystem: 'npm'
    directory: '/server' # Backend
    schedule: { interval: 'weekly', day: 'monday' }

  - package-ecosystem: 'github-actions'
    directory: '/'
    schedule: { interval: 'monthly' }
```

---

## 29. Security E2E Testing with Playwright

**File:** [`e2e/tests/security.spec.ts`](../e2e/tests/security.spec.ts)

**The problem:** Dependency scanners find known CVEs in third-party packages. They _cannot_ verify that your own Zod schema actually rejects `{ name: { $gt: '' } }` when it hits the live stack.

**The solution:** A dedicated Playwright suite fires real attack payloads at the running application and asserts the defences fire at the correct layer.

| Group                    | Tests | Threat                                                                               |
| ------------------------ | ----- | ------------------------------------------------------------------------------------ |
| XSS Prevention           | 4     | HTML/script/`javascript:` tags rejected at Zod regex layer                           |
| Injection Prevention     | 4     | `$gt`/`$where` NoSQL operators, SQL special chars blocked by alphanumeric-only regex |
| Input Validation         | 5     | `.strict()` rejects extra fields; 413 for oversized bodies; 400 for malformed JSON   |
| Security Headers         | 2     | `X-Powered-By` absent; error responses always `application/json`                     |
| HTTP Method Restrictions | 5     | `PATCH`/`DELETE`/`POST` on wrong routes → 405 with correct `Allow` header            |
| Rate Limiting            | 1     | 101 concurrent POSTs → at least one receives 429                                     |

```typescript
// e2e/tests/security.spec.ts
import { test, expect } from '@playwright/test'

// Serial mode ensures the rate-limit group (which exhausts the POST quota)
// always runs last, leaving other POST-based groups unaffected
test.describe.configure({ mode: 'serial' })

test.describe('Security', () => {
  test.describe('XSS Prevention', () => {
    test('POST with HTML tag in name is rejected (400)', async ({ request }) => {
      const res = await request.post('/api/colors', {
        data: { name: '<img src=x onerror=alert(1)>', hex: '#ff0000' }
      })
      expect(res.status()).toBe(400)
      expect((await res.json()).error).toBeTruthy()
    })

    test('color names rendered in the UI do not trigger script execution', async ({ page }) => {
      let alerted = false
      page.on('dialog', () => {
        alerted = true
      })
      await page.goto('/')
      await page.waitForTimeout(1000)
      expect(alerted).toBe(false)
    })
  })

  test.describe('Injection Prevention', () => {
    test('NoSQL injection object in name is rejected (400)', async ({ request }) => {
      // Zod rejects non-string types before they reach MongoDB
      const res = await request.post('/api/colors', {
        data: { name: { $gt: '' }, hex: '#ffffff' }
      })
      expect(res.status()).toBe(400)
    })

    test('SQL injection characters in name are rejected (400)', async ({ request }) => {
      const res = await request.post('/api/colors', {
        data: { name: "'; DROP TABLE colors; --", hex: '#ff0000' }
      })
      expect(res.status()).toBe(400)
    })
  })

  test.describe('Input Validation', () => {
    test('oversized payload is rejected (413)', async ({ request }) => {
      // Express.json() default limit is 100 kb; this body is ~150 kb
      const res = await request.post('/api/colors', {
        headers: { 'Content-Type': 'application/json' },
        data: JSON.stringify({ name: 'A'.repeat(150_000), hex: '#ff0000' })
      })
      expect(res.status()).toBe(413)
    })

    test('malformed JSON body returns 400', async ({ request }) => {
      const res = await request.post('/api/colors', {
        headers: { 'Content-Type': 'application/json' },
        data: '{invalid json'
      })
      expect(res.status()).toBe(400)
    })
  })

  test.describe('HTTP Method Restrictions', () => {
    test('PATCH /api/colors returns 405', async ({ request }) => {
      const res = await request.patch('/api/colors')
      expect(res.status()).toBe(405)
      expect(res.headers()['allow']).toContain('GET')
    })

    test('POST /api-docs returns 405', async ({ request }) => {
      const res = await request.post('/api-docs')
      expect(res.status()).toBe(405)
      expect(res.headers()['allow']).toBe('GET')
    })
  })

  test.describe('Rate Limiting', () => {
    test('POST /api/colors returns 429 after exceeding rate limit', async ({ request }) => {
      // Fire 101 requests — the 100-req/15-min limiter must fire on at least one
      const responses = await Promise.all(
        Array.from({ length: 101 }, (_, i) =>
          request.post('/api/colors', { data: { name: `RateLimit${i}`, hex: '#aabbcc' } })
        )
      )
      expect(responses.map((r) => r.status())).toContain(429)
    })
  })
})
```

```bash
npx playwright test e2e/tests/security.spec.ts
```

---

## 30. Automated Semantic Versioning & Releases

**Files:** [`.releaserc.json`](../.releaserc.json) · [`.github/workflows/release.yml`](../.github/workflows/release.yml)

**The problem:** Versioning is manual, inconsistent, and forgotten. Engineers decide arbitrarily whether a change is a patch or a minor bump. `CHANGELOG.md` drifts out of sync — or is never written at all.

**The solution:** semantic-release automates the entire release lifecycle — version bumping, changelog generation, GitHub Release creation, and tag push — driven entirely by [Conventional Commits](https://www.conventionalcommits.org/). Zero human decisions required.

**Commit message → version bump:**

| Commit prefix                        | Example                                      | Version bump          |
| ------------------------------------ | -------------------------------------------- | --------------------- |
| `fix:`                               | `fix: handle null response from /api/colors` | Patch `1.0.0 → 1.0.1` |
| `feat:`                              | `feat: add language switcher`                | Minor `1.0.0 → 1.1.0` |
| `BREAKING CHANGE:`                   | Footer in any commit body                    | Major `1.0.0 → 2.0.0` |
| `chore:`, `docs:`, `test:`, `style:` | `chore: update Playwright`                   | No release            |

**Plugin chain (`.releaserc.json`):**

```json
{
  "branches": ["main"],
  "plugins": [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    "@semantic-release/changelog",
    ["@semantic-release/npm", { "npmPublish": false }],
    [
      "@semantic-release/git",
      {
        "assets": ["CHANGELOG.md", "package.json"],
        "message": "chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}"
      }
    ],
    "@semantic-release/github"
  ]
}
```

Each plugin has a single responsibility:

| Plugin                      | What it does                                                            |
| --------------------------- | ----------------------------------------------------------------------- |
| `commit-analyzer`           | Reads commits since the last tag; decides patch / minor / major         |
| `release-notes-generator`   | Formats the changelog body from commit messages                         |
| `changelog`                 | Writes or prepends `CHANGELOG.md`                                       |
| `npm` (`npmPublish: false`) | Bumps `version` in `package.json` without publishing to npm             |
| `git`                       | Commits `CHANGELOG.md` + `package.json` back to `main` with `[skip ci]` |
| `github`                    | Creates the GitHub Release and annotated tag                            |

> [!IMPORTANT]
> The `[skip ci]` flag in the git plugin's commit message prevents the release commit from re-triggering CI, avoiding an infinite release loop.

**Workflow (`.github/workflows/release.yml`):**

```yaml
name: Release
on:
  push:
    branches:
      - main # only releases from main

jobs:
  release:
    runs-on: ubuntu-latest
    permissions:
      contents: write # push the release tag and commit
      issues: write # comment on issues closed by the release
      pull-requests: write # comment on PRs included in the release
      id-token: write # OIDC provenance attestation
    steps:
      - uses: actions/checkout@v6
        with:
          fetch-depth: 0 # full history required to find the last release tag
      - uses: actions/setup-node@v4
        with:
          node-version: 'lts/*'
      - run: npm clean-install
      - run: npm audit signatures # verify supply-chain integrity
      - run: npx semantic-release
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

**Key design decisions:**

- **`fetch-depth: 0`** — semantic-release walks the full commit history to find the last release tag. The default shallow clone (`fetch-depth: 1`) would cause every commit to appear unreleased.
- **No `NPM_TOKEN`** — `package.json` has `"private": true`. `@semantic-release/npm` is in the chain only to bump the `version` field; `npmPublish: false` prevents any publish attempt.
- **No `registry-url` on `setup-node`** — including it conflicts with semantic-release's own npm authentication mechanism.
- **`GITHUB_TOKEN` only** — GitHub automatically provisions this token with the permissions declared in the workflow; no manual secret configuration is required.

**When no release is created:**

- All commits since the last tag are `chore:`, `docs:`, `test:`, or `style:` — semantic-release exits cleanly with code 0.
- The push targets a branch other than `main` — the `branches` config restricts releases to `main` only.

```bash
# Simulate the next release without side effects
npx semantic-release --dry-run
```

---

## 31. Contract Testing (Pact & OpenAPI Breaking-Change Gate)

**Files:** [`contract/consumer/colors.pact.test.js`](../contract/consumer/colors.pact.test.js) · [`contract/provider/colors.pact.test.js`](../contract/provider/colors.pact.test.js) · [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

**The problem:** The API and its clients change together in one repository, but not in the real world: an installed mobile build keeps calling the API long after it was deployed. A renamed field can pass every test that was updated along with it.

**The solution:** Two complementary checks, each its own CI job, so one failing does not hide the other.

| Check                            | Question it answers                                | When it fails                                              |
| -------------------------------- | -------------------------------------------------- | ---------------------------------------------------------- |
| Consumer-driven contract (Pact)  | Does the API still give the clients what they use? | A field, status or header the clients rely on changes      |
| Breaking-change gate (`oasdiff`) | Is the published API still backwards compatible?   | The OpenAPI spec breaks compatibility with the base branch |

**How Pact works**

A normal API test is written by whoever knows the API. Pact turns it around: the client (the _consumer_) records what it needs, and the API (the _provider_) has to prove it still delivers that. The record is a JSON file called a _pact_. The two sides never have to run at the same time.

```mermaid
flowchart LR
  subgraph consumer["Consumer side: no API, no database"]
    T[Consumer test] --> C[Real API client] --> M[Pact mock server]
  end
  M -- writes --> P[(Pact file)]
  P -- replayed by --> V[Pact verifier]
  subgraph provider["Provider side: no frontend"]
    V --> A[Real Express app] --> D[(MongoDB)]
  end
```

**Step 1 - the consumer states what it needs.** The test declares a request and the expected response, then calls the real `@color-app/shared` client against Pact's mock server:

```javascript
// contract/consumer/colors.pact.test.js (simplified)
pact
  .addInteraction()
  .given('the default colors exist') // provider state
  .uponReceiving('a request for the color Red')
  .withRequest('GET', '/api/colors/Red')
  .willRespondWith(200, (res) => {
    res.jsonBody({ name: like('Red'), hex: regex('^#[0-9A-Fa-f]{6}$', '#e74c3c') })
  })
  .executeTest(async (mockServer) => {
    const api = createApiClient({ baseUrl: mockServer.url })
    expect((await api.getColor('Red')).status).toBe(200)
  })
```

The matchers check shape, not data: `like` means "any value of this type" and `regex` means "any value in this format".

**Step 2 - Pact writes the contract.** Every passing interaction is saved to `contract/pacts/`. The folder is git-ignored, and CI uploads the file as the `pact-contract` artifact.

**Step 3 - the provider is verified.** Pact sends each recorded request to the real app. Before each one, the _state handler_ for `the default colors exist` reseeds the database:

The reseed deletes every color, so the test uses a throwaway container, or the `contract` database of the server in `CONTRACT_MONGO_URI`.

```javascript
// contract/provider/colors.pact.test.js
await new Verifier({
  provider: PROVIDER,
  providerBaseUrl: `http://127.0.0.1:${server.address().port}`,
  pactUrls: [PACT_FILE],
  stateHandlers: { 'the default colors exist': () => seedDatabase() }
}).verifyProvider()
```

**What a failure looks like:** rename `hex` to `code` in a response and verification fails, reporting that the key `hex` is missing. Adding a new field passes, because clients that don't read it are not affected.

**The breaking-change gate** is the `api-breaking-changes` job. It checks that the committed spec is up to date, then on pull requests compares `server/openapi.json` with the base branch. It first runs a self-test on two small fixture specs in `contract/oasdiff-self-test/`; the second one removes a required response field. The self-test passes only if `oasdiff` exits with code 1 and reports the removed property, so a crash or an unreadable file is not mistaken for a detection.

```bash
npm run test:contract            # consumer, then provider (Docker or CONTRACT_MONGO_URI needed)
npm run test:contract:consumer   # consumer only, no database
npm run contract:openapi:check   # is the committed spec up to date?
```

**Practices applied**

- Match types and formats, not seed values.
- Record only what clients use. `PUT` is in the contract because the web app edits colors with it.
- Set up data through provider states, so interactions don't depend on order.
- Approve an intentional breaking change in [`contract/oasdiff-ignore.txt`](../contract/oasdiff-ignore.txt), in the same PR.

**The Pact Broker and `can-i-deploy`**

A pact file in one checkout only proves that this branch agrees with itself. It says nothing about what is running in production. The [Pact Broker](https://docs.pact.io/pact_broker) closes that gap. It keeps every published contract, every verification result and which version is deployed, so it can answer one question before a release: **"is this version safe to deploy?"** `can-i-deploy` is the command that asks it.

| Term                | Meaning here                                                             |
| ------------------- | ------------------------------------------------------------------------ |
| Pacticipant         | An application in the contract: `color-app-clients` and `colors-api`     |
| Version             | The git commit SHA                                                       |
| Environment         | Where versions are deployed: `production`                                |
| Verification result | Whether the API at one version satisfied the contract of another version |
| Recorded deployment | The broker's note of which version is in an environment now              |

```mermaid
flowchart TD
  A[1. Consumer tests write the pact] --> B[2. Publish it to the Pact Broker]
  B --> C[3. Verify the API and publish the result]
  C --> D{4. can-i-deploy to production?}
  D -- pull request --> E[The answer shows as the Contract Tests check]
  D -- on main --> M[All tests pass, reports are merged and published]
  M -- can-i-deploy said yes --> F[5. CI deploys to Vercel]
  M -- can-i-deploy said no --> G{Reviewer approves the override?}
  G -- yes --> F
  G -- no --> H[Nothing is deployed]
  F --> I[6. record-deployment in the broker]
  I -. defines what is in production for the next run .-> C
```

The `contract-testing` and `deploy-production` jobs in [`ci.yml`](../.github/workflows/ci.yml) run these steps. Steps 1-4 run on every pull request and push to `main`; steps 5 and 6 run only on `main`.

**Step 1 - write the contract.** The consumer tests run and write the pact file. A failure here stops the run and cannot be overridden.

**Step 2 - publish it.** The broker on a free tier sleeps when idle, so CI wakes it first. The pact is then published under the commit SHA and branch:

```bash
pact broker publish contract/pacts --consumer-app-version "$GIT_SHA" --branch "$GIT_BRANCH"
```

**Step 3 - verify the API.** The provider test fetches contracts from the broker instead of from disk: those of this branch, of `main`, and of the version deployed to production. It replays each against the real API and publishes the result for this commit. Checking the production contract is what catches an API change that would break the clients already released.

**Step 4 - ask `can-i-deploy`.** It reads the published results and exits with an error when a needed verification is missing or failed. CI asks twice: do the new clients and the new API work together, and does the new API still serve the clients in production now?

```bash
pact broker can-i-deploy \
  --pacticipant color-app-clients --version "$GIT_SHA" \
  --pacticipant colors-api --version "$GIT_SHA" \
  --to-environment production

# the API alone, against the clients already in production
pact broker can-i-deploy --pacticipant colors-api --version "$GIT_SHA" --to-environment production
```

On a pull request this is an early warning, before anything is merged. On `main` it gates the deployment.

**Step 5 - deploy.** The `deploy-production` job runs last: it deploys to Vercel only after every test has passed, including both contract checks, and **Merge Reports & Publish** has finished. Vercel's own deployment of `main` is turned off in [`vercel.json`](../vercel.json), so a push cannot skip the check. A manual deploy from the Vercel dashboard still can, and the broker would not know about it. The production tests (BrowserStack, Percy, k6) start after the deployment, so they test the new version. Their results are not in the merged Allure report.

**Step 6 - record the deployment.** CI tells the broker what is now in production, which is what step 3 verifies against next time:

```bash
pact broker record-deployment --pacticipant colors-api --version "$GIT_SHA" --environment production
```

**Example.** A developer renames `hex` to `code` in the API and updates the web client and its tests to match. Unit, API and end-to-end tests pass, because they all changed together. Verification fails anyway: the contract of the version in production still expects `hex`. The pull request shows a failed check, and if it is merged, production is not deployed. The safe way is to expand, then contract: return both fields, release the clients that read `code`, then remove `hex`.

**Benefits**

- **Breaking changes are caught before release,** including ones that tests updated in the same commit cannot see.
- **The release decision is automatic.** It comes from recorded results, not from memory or a checklist.
- **Fast feedback without a full environment.** Each side is tested on its own, with no deployed frontend and backend needed together.
- **It tests against reality.** The check uses the version actually in production, not just the latest code.
- **A visible history.** The broker shows which version was verified against which, and what is deployed.
- **Failures are specific.** The report names the request and the missing field, not just a broken page.
- **A controlled escape hatch.** An urgent fix can still ship, but only with a reviewer's recorded approval.

---

[← Back to README](../README.md) · Previous: [Part 3 — CI/CD & Execution Strategy](./cicd-and-execution.md) · Next: [Mobile App & E2E Testing](./mobile-testing.md)
