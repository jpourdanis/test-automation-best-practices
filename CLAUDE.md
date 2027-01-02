# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A full-stack reference project for modern test automation best practices. It combines a React color-picker frontend, an Express/MongoDB backend, a React Native mobile app, and a comprehensive test suite covering E2E, unit, BDD, visual regression, performance, accessibility, security scanning, and mobile testing.

**Three-tier architecture:**

```
React 19 (port 3000)  ←→  Express 5 (port 5001)  ←→  MongoDB (port 27017)
```

**Repository structure:**

```
packages/shared   # npm workspace — shared Zod schemas, types, locales, generated API client
server/           # npm workspace — Express backend
mobile/           # standalone React Native project (not a workspace, own lockfile)
```

Web, server, and shared form one npm workspace with a single root `package-lock.json` (server has no lockfile of its own; its Docker image installs from the root one). Mobile consumes shared only as the vendored tarball `mobile/vendor/color-app-shared.tgz`: after changing `packages/shared`, run `npm run vendor:shared` and commit the tarball and `mobile/package-lock.json` — CI fails via `npm run vendor:shared:check` otherwise.

The normal dev/test flow runs everything via Docker Compose.

## Context Tooling (lean-ctx)

ALWAYS prefer the `ctx_*` MCP tools over native equivalents when they are listed in this
session — this is a hard requirement, not a soft preference. Load deferred `ctx_*` tools
via ToolSearch proactively at the start of any exploration/search/shell task rather than
defaulting to native Read/Grep/Bash/Glob first.

- `ctx_read` instead of `Read` / `cat` for exploration
- `ctx_shell` instead of `bash` / `Shell`
- `ctx_search` instead of `Grep` / `rg`
- `ctx_tree` instead of `ls` / `find`
- Edits: `ctx_read(mode="anchored")` → `ctx_patch`. `ctx_edit` (str_replace) is the legacy fallback.

Native `Read` → `Edit`/`StrReplace` stays fully supported. Write, Delete, Glob — use normally.
If no `ctx_*` tools are listed in this session, use the native tools throughout.

Detailed guides live in `docs/guides/`; the README is a short overview. Update both when behavior changes.

## Commands

### Development

```bash
npm start              # Vite dev server (port 3000, proxies /api to localhost:5001)
npm run preview        # Serve the production build from build/ (port 3000)
docker compose up      # Full stack: mongo + api + web
```

### Building

```bash
npm run build          # Production build with Istanbul coverage instrumentation
npm run build:shared   # Build the shared package (auto-run via prebuild)
```

### Linting & Formatting

```bash
npm run lint           # ESLint + Prettier check
npm run lint:fix       # Auto-fix lint issues
npm run format         # Prettier format
```

### Testing

```bash
npm test                          # Playwright E2E (excludes visual specs)
npm run test:unit                 # Jest unit tests for the web app (jest.config.js)
npm run test:bdd                  # Cucumber/BDD scenarios
npm run test:cross-browser        # Chrome + Firefox + Safari
npm run test:api                  # API schema validation
npm run test:e2e:docker           # Visual regression (Docker-isolated)
npm run test:e2e:docker:update    # Update visual snapshots
npm run test:visual:percy         # Visual regression via Percy (requires PERCY_TOKEN)
npm run test:browserstack         # Cross-browser cloud testing via BrowserStack
npm run test:e2e:prod             # E2E against production build
```

Run a single Playwright test file:

```bash
npx playwright test e2e/tests/pom-refactored.spec.ts
```

Run a single Jest test file:

```bash
npx jest src/App.test.tsx --coverage
```

### Contract Testing

```bash
npm run test:contract            # Pact consumer tests, then provider verification (Docker or CONTRACT_MONGO_URI)
npm run test:contract:consumer   # Consumer side only
npm run contract:openapi:check   # Fails if server/openapi.json is stale
npm run contract:client:check    # Fails if packages/shared/src/api/openapi.d.ts is stale
```

`contract/` holds the Pact tests. When a client starts using a new endpoint or field, add an interaction to the consumer test.
Approved breaking API changes go in `contract/oasdiff-ignore.txt`.
CI publishes the contract and verification results to the Pact Broker (`render.yaml`; secrets `PACT_BROKER_USERNAME` /
`PACT_BROKER_PASSWORD`, variable `PACT_BROKER_BASE_URL`), and runs `can-i-deploy` against `production`. Vercel does not
deploy `main` itself (`vercel.json`): the `deploy-production` job does, last, after all tests and the merged report, and
records the deployment. If only the Pact checks fail, a reviewer of the `production-override`
environment can approve the deploy. Without the secrets, verification uses the local pact file.

### Mobile Testing

```bash
# Run from mobile/ directory
npm run test:e2e:ios       # WebdriverIO + Appium on iOS
npm run test:e2e:android   # WebdriverIO + Appium on Android
```

### Exploratory Testing (local build only)

The `exploratory-tester` agent (`.claude/agents/exploratory-tester.md`, playbooks in
`.claude/skills/exploratory-testing/`) explores the **local build at `http://localhost:3000`** against
requirements, by real browser interaction through the Playwright MCP server. It writes no scripts and never touches
production. `.mcp.json` restricts the browser to `http://localhost:3000` (a guard rail, not a security boundary —
it does not cover redirects); in the cloud environment the production host is also blocked at the network level.

- Start the stack (`docker compose up -d web` — not plain `up`, which also starts the Playwright test runner), then ask Claude to "use the exploratory-tester agent on
  `e2e/features/home.feature`".
- To test failure paths it may stop and start the API and reseed (`docker compose restart api`). It always restores
  the stack at the end.
- Approve the project MCP server when Claude Code prompts. Locally, install its browser once with
  `npx @playwright/mcp@0.0.86 install-browser chromium`. In cloud sessions, set
  `PLAYWRIGHT_MCP_EXECUTABLE_PATH=/opt/pw-browsers/chromium`.
- Reports go to `reports/exploratory/` (gitignored).
- To automate cases from a report, ask Claude to "use the test-automator agent on
  `reports/exploratory/<date>-<topic>/report.md`". It preloads `playwright-best-practices`, writes only in `e2e/`,
  and runs the new tests against the local build.

### Performance Testing

```bash
npm run test:perf:api:smoke   # k6 API smoke test
npm run test:perf:api:selftest # Proves the API smoke test rejects a broken API
npm run test:perf:api:load    # k6 API load test
npm run test:perf:ui:smoke    # k6 UI smoke test
npm run test:perf:ui:load     # k6 UI load test
```

### Coverage & Quality

```bash
npm run coverage               # NYC coverage report
npm run coverage:check         # Enforce 80% threshold on the last local run
npm run test:scripts           # Tests of the CI coverage gate (scripts/check-coverage.mjs)
npm run sonar:scan             # SonarCloud analysis
npm run mutation:frontend      # Stryker mutation testing (70% break threshold)
```

### Security

```bash
npm run security:audit                  # npm audit
npm run security:scan:code              # Trivy code scan
npm run security:scan:container:app     # Trivy container scan (web)
npm run security:scan:container:api     # Trivy container scan (api)
npm run security:scan                   # All security scans combined
```

### OpenAPI / Code Generation

```bash
npm run generate:openapi   # Write server/openapi.json from server/openapi.js (built from the Zod schemas)
npm run generate:client    # Generate TypeScript API client from OpenAPI spec
```

## Architecture

### Shared Package (`packages/shared/`)

- TypeScript-first package built with tsup
- Exports Zod schemas, shared types, and a generated API client
- Locales (EN/ES/EL) consumed by both frontend and mobile — `packages/shared/src/locales/`
- `generate:client` regenerates the API client from `server/openapi.json`

### Frontend (`src/`)

- React 19 + TypeScript color-picker app: `App.tsx`, `ColorPicker.tsx`, `ConfirmDialog.tsx`
- i18n via i18next (English, Spanish, Greek) — locale source files in `packages/shared/src/locales/`
- Built with Vite (`vite.config.mts`); `INSTRUMENT_COVERAGE=1` adds Istanbul instrumentation for E2E coverage
- Color conversion helpers (`hslToRgb`, `readableOn`, …) live in `@color-app/shared` and are shared with mobile and the E2E helpers
- Unit tests co-located as `*.test.tsx/ts`
- `src/__mocks__/@vercel/` — mock stubs for Vercel analytics/speed-insights

### Backend (`server/`)

- Express 5 REST API with Mongoose/MongoDB
- Zod for schema validation (schemas shared via `@color-app/shared`); the OpenAPI spec (`server/openapi.js`) derives its request schemas from them via `z.toJSONSchema()` and is served at `/openapi.json` and `/api-docs`
- Rate limiting via express-rate-limit
- Jest unit tests (`*.test.js`) and integration tests (`*.int.test.js`) using Testcontainers (real MongoDB)
- `scripts/generate-openapi.js` — generates `openapi.json` for client generation

### Mobile App (`mobile/`)

- React Native 0.88 + Expo 58
- Depends on `@color-app/shared` via `file:vendor/color-app-shared.tgz` only — no imports or Metro paths reach outside `mobile/`
- i18n support (EN/ES/EL) using shared locales
- E2E testing: WebdriverIO 9 + Appium 3 (XCUITest for iOS, UiAutomator2 for Android)
- Config files: `wdio.ios.conf.ts`, `wdio.android.conf.ts`
- CI builds run locally on GitHub runners (`expo prebuild` + Gradle / xcodebuild, reusable `mobile-native-build.yml`); EAS profiles remain for manual cloud builds

### E2E Tests (`e2e/`)

- `pages/` — Page Object Model, actions only (`HomePage.ts`)
- `components/` — dialog components of the page (`ColorPickerDialog.ts`, `ConfirmDialog.ts`)
- `locators/` — selectors only, one file for the page and one per component
- `tests/` — 14 test suites:
  - `pom-refactored.spec.ts` — Page Object Model
  - `color-management.spec.ts` — color picker core functionality
  - `bdd.spec.ts` — BDD/Cucumber steps
  - `api.spec.ts` — API schema validation
  - `visual.spec.ts` — visual regression (Docker snapshots)
  - `a11y.spec.ts` — accessibility (axe-core)
  - `coverage.spec.ts` — E2E coverage collection
  - `hybrid.spec.ts` — API setup + UI verification
  - `error-handling.spec.ts` — error scenarios
  - `network-mocking.spec.ts` — request/response mocking
  - `random-data.spec.ts` — Faker-based testing
  - `data-driven.spec.ts` — parameterized tests
  - `security.spec.ts` — security checks
  - `cross-browser.spec.ts` — multi-browser
- `features/` — Gherkin BDD scenarios: `home.feature`, `error-handling.feature`, `i18n.feature`
- `baseFixtures.ts` — core fixtures: coverage collection, logging, Allure BDD mapper, and `trackColor(name)`, which deletes a color after the test and fails if it cannot. Specs and Gherkin scenarios both use it
- `helper.ts` — shared test utilities
- `global-setup.ts` — global initialization
- `snapshots/` — visual regression baselines (desktop, tablet, mobile breakpoints)

### Performance Tests (`performance/`)

- k6 scripts for API and UI smoke/load testing
- `configs/test-config.json` — shared performance thresholds
- UI runs use the `*-ui` configs: browser metrics only, never `http_req_duration`
- `utils/` — shared k6 utilities
- `k6-remotes.d.ts` — TypeScript type definitions for k6

### Playwright Configuration (`playwright.config.ts`)

- WebServer: auto-starts `docker-compose up` (port 3000, 120s timeout, reuses if running)
- **Projects:**
  - **Chrome** (default) — excludes BDD tests; remote debugging for coverage collection
  - **BDD** (playwright-bdd) — runs `e2e/features/*.feature` via `e2e/tests/bdd.spec.ts`
  - **Firefox/Safari** — cross-browser mode (when `CROSS_BROWSER=true`)
  - **Percy** — visual regression (when `PERCY_TOKEN` set), runs `visual.spec.ts` only
  - **BrowserStack** — 5 configs: Chrome/Firefox/Safari Win11, Pixel 7, iPhone 15 (when `BROWSERSTACK=true`)
- Reporters: Allure (with flaky detection categories) + HTML + list
- Retries: 2 in CI/BrowserStack, 0 locally; `fullyParallel: true`
- Snapshots stored in `e2e/snapshots/`
- Video + trace: retain-on-failure

### Docker Compose

Four services: `mongo` → `api` → `web` → `playwright`. The `playwright` service runs tests against the full stack. The `web` service uses Nginx to serve the React build and reverse-proxy API calls. The `web` build uses `INSTRUMENT_COVERAGE=1` so E2E runs collect Istanbul coverage into `.nyc_output`.

### CI/CD (`.github/workflows/`)

Seven workflow files:

| Workflow                  | Purpose                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------ |
| `ci.yml`                  | Main pipeline: MegaLinter, SonarCloud, Jest, E2E, Percy, k6, Trivy, mutation, Allure |
| `release.yml`             | Semantic release (runs after CI success on `main`)                                   |
| `mobile-build.yml`        | iOS/Android builds on GitHub runners (via `mobile-native-build.yml`)                 |
| `mobile-native-build.yml` | Reusable local native build (prebuild + Gradle/xcodebuild), no EAS credits           |
| `mobile-e2e.yml`          | Mobile E2E tests with WebdriverIO + Appium                                           |
| `browserstack.yml`        | BrowserStack cloud cross-browser testing                                             |

## Key Configuration Files

| File                         | Purpose                                                    |
| ---------------------------- | ---------------------------------------------------------- |
| `playwright.config.ts`       | Playwright projects, reporters, webServer                  |
| `docker-compose.yml`         | Full stack orchestration                                   |
| `vite.config.mts`            | Vite build/dev server, API proxy, Istanbul instrumentation |
| `jest.config.js`             | Web app unit test config (jsdom, Babel, asset stubs)       |
| `sonar-project.properties`   | SonarCloud analysis config (sources: src, server)          |
| `stryker.conf.json`          | Frontend mutation testing (70% break threshold)            |
| `server/stryker.config.json` | Backend mutation testing config                            |
| `.prettierrc`                | `semi: false`, `singleQuote: true`, `printWidth: 120`      |
| `nginx.conf`                 | Nginx reverse proxy for frontend container                 |
| `.releaserc.json`            | Semantic Release: changelog, npm, git, github plugins      |
| `.mega-linter.yml`           | MegaLinter config (scoped to src/ and server/)             |
| `.percy.yml`                 | Percy visual regression configuration                      |
| `browserstack.yml`           | BrowserStack tunnel and browser matrix config              |
| `.checkov.yml`               | IaC security scanning (Checkov)                            |
| `.cspell.json`               | Spell checking configuration                               |
| `vercel.json`                | Vercel deployment configuration                            |

## Environment Variables

Stored in `.env.local` (not committed). Required variables:

- `MONGODB_URI` — MongoDB Atlas connection string
- `SONAR_TOKEN` — SonarCloud token
- `PERCY_TOKEN` — Percy visual regression token (enables Percy project in Playwright)
- `BROWSERSTACK_USERNAME` / `BROWSERSTACK_ACCESS_KEY` — BrowserStack credentials (enables BrowserStack project)
- `JIRA_BASE_URL` — optional; turns `@jira:` tags on BDD scenarios into links in the Allure report
- `RESEED_API_TOKEN` — Token for reseeding the database between test runs
