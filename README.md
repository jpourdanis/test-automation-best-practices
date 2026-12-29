<div align="center">

# Test Automation Best Practices

**A runnable full-stack & mobile reference project demonstrating 31 production-grade test automation patterns.**

[![CI](https://github.com/jpourdanis/test-automation-best-practices/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jpourdanis/test-automation-best-practices/actions/workflows/ci.yml)
[![Release](https://github.com/jpourdanis/test-automation-best-practices/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/jpourdanis/test-automation-best-practices/actions/workflows/release.yml)
[![Coverage Status](https://coveralls.io/repos/github/jpourdanis/test-automation-best-practices/badge.svg?branch=main)](https://coveralls.io/github/jpourdanis/test-automation-best-practices?branch=main)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jpourdanis_test-automation-best-practices&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jpourdanis_test-automation-best-practices)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=jpourdanis_test-automation-best-practices&metric=coverage)](https://sonarcloud.io/summary/new_code?id=jpourdanis_test-automation-best-practices)
[![Bugs](https://sonarcloud.io/api/project_badges/measure?project=jpourdanis_test-automation-best-practices&metric=bugs)](https://sonarcloud.io/summary/new_code?id=jpourdanis_test-automation-best-practices)
[![Code Smells](https://sonarcloud.io/api/project_badges/measure?project=jpourdanis_test-automation-best-practices&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=jpourdanis_test-automation-best-practices)
[![Passed Tests](https://img.shields.io/badge/dynamic/json?color=success&label=Passed&query=%24.statistic.passed&url=https%3A%2F%2Fjpourdanis.github.io%2Ftest-automation-best-practices%2Fwidgets%2Fsummary.json)](https://jpourdanis.github.io/test-automation-best-practices/)
[![Failed Tests](https://img.shields.io/badge/dynamic/json?color=critical&label=Failed&query=%24.statistic.failed&url=https%3A%2F%2Fjpourdanis.github.io%2Ftest-automation-best-practices%2Fwidgets%2Fsummary.json)](https://jpourdanis.github.io/test-automation-best-practices/)

![Demo Animation](demo.gif)

[Live Allure Report](https://jpourdanis.github.io/test-automation-best-practices/) · [BrowserStack Report](https://automate.browserstack.com/projects/Test+Automation+Best+Practices/builds?public_token=027e5c92333749330207f91c1bd42554cf88072b34d6193e683806c6c4a88e50) · [Percy Report](https://percy.io/16ad031b/web/test-automation-best-practices-1ace4188/) · [Live Demo](https://test-automation-best-practices.vercel.app) · [Report a Bug](https://github.com/jpourdanis/test-automation-best-practices/issues)

</div>

---

## What this project does

This repository pairs a deliberately simple **Color Picker** application (React 19 web app, React Native / Expo mobile app, Express 5 REST API, and MongoDB) with a complete, production-grade **test automation suite**.

Most tutorials show you how to write _a_ test. This project shows you how to engineer a **test suite** that scales across web, API, and mobile, enforces quality gates in CI/CD, and stays maintainable after hundreds of commits:

| Pattern            | The problem it solves                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| Page Object Model  | Selector changes in one place, not 50 files                                                      |
| Hybrid E2E         | Slow, flaky UI setup replaced with sub-millisecond API calls                                     |
| E2E Code Coverage  | 500 UI tests with 40% coverage means blind spots you can't see                                   |
| Mutation Testing   | 100% line coverage that still misses bugs — coverage ≠ confidence                                |
| Testcontainers     | Mock databases lie; real containers don't                                                        |
| Contract Testing   | The API changes and installed apps that still expect the old shape break                         |
| Security E2E Tests | Scanners find known CVEs; these tests verify your own defences fire                              |
| Production Testing | Docker tests pass but CDN routing, real devices, and live rate limits only surface in production |

---

## Architecture

The web app (`src/`) and mobile app (`mobile/`) share a typed API client (`packages/shared`) and talk to the same Express 5 + MongoDB backend (`server/`). For endpoint details, OpenAPI generation, and the full directory tree, see [Architecture, OpenAPI & Project Structure](docs/architecture-and-api.md).

```mermaid
flowchart LR
  subgraph Clients
    Web["Web App<br/>React 19 + Vite (:3000)"]
    Mobile["Mobile App<br/>React Native + Expo"]
    Shared["@color-app/shared<br/>Typed API Client"]
    Web --> Shared
    Mobile --> Shared
  end

  subgraph Backend["Backend Stack (Docker Compose)"]
    API["Express 5 REST API<br/>Zod + Swagger (:5001)"]
    DB[("MongoDB<br/>colorsdb (:27017)")]
    API --> DB
  end

  subgraph Runners["Test Runners"]
    PW["Playwright<br/>E2E · BDD · a11y · Visual · Security"]
    K6["k6<br/>API & Browser Load"]
    WDIO["WebdriverIO 9 + Appium 3<br/>iOS & Android E2E"]
    Pact["Pact & Schemathesis<br/>Contract & Property Tests"]
  end

  Shared --> API
  PW --> Web
  PW --> API
  K6 --> API
  K6 --> Web
  WDIO --> Mobile
  Pact --> API
```

---

## Test layers

Every test lives at the lowest layer that gives reliable confidence — fast unit and contract feedback first, followed by integration, sharded E2E, and post-deploy production checks.

```mermaid
flowchart TB
  Prod["Production & Cloud<br/>BrowserStack Real Devices · Percy Visual · k6 Production"]
  E2E["E2E, BDD, Visual, a11y, Security & Mobile<br/>Playwright · Cucumber · axe-core · WebdriverIO + Appium"]
  Int["Integration, Contract & Property-Based<br/>Testcontainers (MongoDB) · Pact + oasdiff · Schemathesis · k6 Local"]
  Unit["Unit, Component & Mutation<br/>Jest · React Testing Library · Supertest · Stryker Mutator"]
  Static["Static Analysis & Security Gates<br/>ESLint · Prettier · MegaLinter · SonarCloud · Trivy · npm audit"]

  Prod --> E2E --> Int --> Unit --> Static
```

---

## CI/CD pipeline

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs fast static and unit checks first, fans out into parallel quality gates and sharded E2E suites, publishes merged Allure and coverage reports, deploys to Vercel on `main`, and validates production. See [Part 3 — CI/CD & Execution Strategy](docs/cicd-and-execution.md) and [Part 4 — Quality Gates & Reporting](docs/quality-gates-and-reporting.md).

```mermaid
flowchart LR
  Static["Static & OpenAPI<br/>MegaLinter · oasdiff"]
  Unit["Unit Tests<br/>Backend & Frontend"]

  subgraph Gates["Parallel Quality & Integration Gates"]
    Int["Integration<br/>Testcontainers"]
    Contract["Contract<br/>Pact Broker"]
    Sec["Security<br/>Trivy FS & Images"]
    Mut["Mutation<br/>Stryker"]
    Sonar["SonarCloud"]
  end

  subgraph Suite["Full-Stack Verification"]
    E2E["Sharded E2E<br/>Playwright"]
    Misc["BDD · Visual · a11y<br/>Security E2E"]
    Prop["Property Tests<br/>Schemathesis"]
    Perf["Performance<br/>k6 API & UI"]
  end

  Reports["Merge Reports<br/>Allure + 80% Coverage Gate"]
  Deploy["Deploy Production<br/>Vercel (main)"]
  ProdTests["Production Checks<br/>BrowserStack → Percy → k6 Prod"]

  Unit --> Int
  Unit --> Contract
  Unit --> Sec
  Unit --> Mut
  Unit --> Sonar
  Int --> E2E
  Int --> Misc
  Int --> Prop
  Int --> Perf
  E2E --> Reports
  Misc --> Reports
  Prop --> Reports
  Perf --> Reports
  Contract --> Deploy
  Reports --> Deploy
  Deploy --> ProdTests
  Static -.-> Reports
```

---

## Quick start

**Prerequisites:** Node.js 22+, Docker Desktop, and (optional) k6 for performance tests.

```bash
# 1. Install dependencies (root + backend)
npm install && npm --prefix server install

# 2. Start the full stack (Frontend :3000, API :5001, MongoDB :27017)
npm run docker:up

# 3. Run common test suites
npm run test:unit                     # Frontend unit & component tests (Jest + RTL)
npm --prefix server run test:unit     # Backend unit tests (Jest + Supertest)
npm --prefix server run test:int      # Backend integration tests (Testcontainers)
npm run test:contract                 # Consumer + provider contract tests (Pact)
npm test                              # Full Playwright E2E suite
npm run test:bdd                      # Cucumber BDD scenarios
npm run coverage && npm run coverage:check  # E2E coverage + 80% gate
```

---

## Short examples

### 1. Page Object Model ([`e2e/tests/pom-refactored.spec.ts`](e2e/tests/pom-refactored.spec.ts))

Locators and actions live in [`e2e/pages/HomePage.ts`](e2e/pages/HomePage.ts) and are injected via Playwright fixtures so tests stay readable:

```ts
test(`verify ${color.name} (#${color.hex}) is applied as background`, async ({ homePage }) => {
  await homePage.clickColorButton(color.name)
  await expect(homePage.currentColorText).toContainText(color.hex)

  const rgb = convertHexToRGB(`#${color.hex}`)
  await expect(homePage.header).toHaveCSS('background-color', `rgb(${rgb.red}, ${rgb.green}, ${rgb.blue})`)
})
```

### 2. Hybrid E2E — API setup + UI assertion ([`e2e/tests/hybrid.spec.ts`](e2e/tests/hybrid.spec.ts))

Seed state directly through `/api/colors` in milliseconds, verify through the UI, and clean up in `afterEach`:

```ts
const createResponse = await request.post('/api/colors', { data: newColor })
expect(createResponse.status()).toBe(201)

await homePage.goto()
const customBtn = page.getByRole('button', { name: `Change background to ${newColor.name}`, exact: true })
const responsePromise = page.waitForResponse(
  (r) => r.url().includes(`/api/colors/${newColor.name}`) && r.status() === 200
)
await customBtn.click()
await responsePromise

await expect(homePage.currentColorText).toContainText(newColor.hex)
```

### 3. Consumer contract test ([`contract/consumer/colors.pact.test.js`](contract/consumer/colors.pact.test.js))

Calls the real `@color-app/shared` client against a Pact mock server so breaking API changes fail before deploy:

```js
it('lists colors', () =>
  interaction(
    {
      state: 'the default colors exist',
      description: 'a request for all colors',
      request: { method: 'GET', path: '/api/colors' },
      status: 200,
      body: eachLike(color('Red', '#e74c3c'))
    },
    async (api) => {
      const res = await api.getColors()
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual([{ name: 'Red', hex: '#e74c3c' }])
    }
  ))
```

---

## Detailed guides (`docs/`)

All 31 patterns, mobile workflows, AI-assisted testing practices, and architecture references live under `docs/`:

| Guide                                                                     | What it covers                                                                                                                                             |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Part 1 — Core Framework & Test Design](docs/core-testing-patterns.md)    | Patterns 1–5: Page Object Model, BDD (Cucumber), avoiding static waits, data-driven testing, Faker.js                                                      |
| [Part 2 — Comprehensive Test Coverage](docs/test-coverage-strategies.md)  | Patterns 6–14: Unit/component, Hybrid E2E, network mocking, Zod validation, visual regression, a11y, k6, Schemathesis, Testcontainers                      |
| [Part 3 — CI/CD & Execution Strategy](docs/cicd-and-execution.md)         | Patterns 15–22: Test pyramid, Docker, cross-browser, sharding, ephemeral & production testing (BrowserStack, Percy, k6), Trivy                             |
| [Part 4 — Quality Gates & Reporting](docs/quality-gates-and-reporting.md) | Patterns 23–31: MegaLinter, SonarCloud, E2E coverage & gates, Allure history, Stryker mutation, Dependabot, security E2E, semantic-release, Pact & OpenAPI |
| [Mobile App & E2E Testing](docs/mobile-testing.md)                        | React Native (Expo 58), EAS builds, Jest Native unit tests, WebdriverIO 9 + Appium 3 on iOS & Android                                                      |
| [AI-Assisted Test Automation](docs/ai-assisted-testing.md)                | Project context files, vendored best-practices skills, explore-then-automate agents, and AI test guardrails                                                |
| [Architecture, OpenAPI & Project Structure](docs/architecture-and-api.md) | Full-stack component details, REST API endpoints, OpenAPI spec workflow, and complete directory layout                                                     |

---

## Tech stack

| Layer            | Technology                                                     |
| ---------------- | -------------------------------------------------------------- |
| Frontend         | React 19, TypeScript, Vite, react-i18next (EN / ES / EL)       |
| Backend          | Express 5, Mongoose 9, Zod, Swagger, MongoDB                   |
| Mobile           | React Native 0.88, Expo 58, EAS Build, WebdriverIO 9, Appium 3 |
| E2E & BDD        | Playwright, playwright-bdd (Cucumber), axe-core, Allure, Percy |
| Unit & Int       | Jest, React Testing Library, Supertest, Testcontainers         |
| Contract & API   | Pact, Pact Broker (`can-i-deploy`), oasdiff, Schemathesis      |
| Perf & Mutation  | k6 (API + Browser), Stryker Mutator                            |
| Security & Gates | Trivy, npm audit, SonarCloud, Coveralls, NYC (80%), MegaLinter |

---

## Contributing

Pull requests are welcome. Before submitting:

```bash
npm run lint          # ESLint + Prettier formatting check
npm run test:unit     # Unit & component tests
npm test              # E2E tests
```

Please follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) — releases are automated via semantic-release.
