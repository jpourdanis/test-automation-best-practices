<div align="center">

# Test Automation Best Practices

**A small full-stack app with a complete, working test suite around it.**

[![CI](https://github.com/jpourdanis/test-automation-best-practices/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jpourdanis/test-automation-best-practices/actions/workflows/ci.yml)
[![Release](https://github.com/jpourdanis/test-automation-best-practices/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/jpourdanis/test-automation-best-practices/actions/workflows/release.yml)
[![Coverage Status](https://coveralls.io/repos/github/jpourdanis/test-automation-best-practices/badge.svg?branch=main)](https://coveralls.io/github/jpourdanis/test-automation-best-practices?branch=main)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jpourdanis_test-automation-best-practices&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jpourdanis_test-automation-best-practices)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=jpourdanis_test-automation-best-practices&metric=coverage)](https://sonarcloud.io/summary/new_code?id=jpourdanis_test-automation-best-practices)
[![Bugs](https://sonarcloud.io/api/project_badges/measure?project=jpourdanis_test-automation-best-practices&metric=bugs)](https://sonarcloud.io/summary/new_code?id=jpourdanis_test-automation-best-practices)
[![Code Smells](https://sonarcloud.io/api/project_badges/measure?project=jpourdanis_test-automation-best-practices&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=jpourdanis_test-automation-best-practices)
[![Passed Tests](https://img.shields.io/badge/dynamic/json?color=success&label=Passed&query=%24.statistic.passed&url=https%3A%2F%2Fjpourdanis.github.io%2Ftest-automation-best-practices%2Fwidgets%2Fsummary.json)](https://jpourdanis.github.io/test-automation-best-practices/)
[![Failed Tests](https://img.shields.io/badge/dynamic/json?color=critical&label=Failed&query=%24.statistic.failed&url=https%3A%2F%2Fjpourdanis.github.io%2Ftest-automation-best-practices%2Fwidgets%2Fsummary.json)](https://jpourdanis.github.io/test-automation-best-practices/)

[Live Allure Report](https://jpourdanis.github.io/test-automation-best-practices/) · [BrowserStack Report](https://automate.browserstack.com/projects/Test+Automation+Best+Practices/builds?public_token=027e5c92333749330207f91c1bd42554cf88072b34d6193e683806c6c4a88e50) · [Percy Report](https://percy.io/16ad031b/web/test-automation-best-practices-1ace4188/) · [Live Demo](https://test-automation-best-practices.vercel.app) · [Report a Bug](https://github.com/jpourdanis/test-automation-best-practices/issues)

</div>

## What this repository does

The app is simple on purpose: you pick a color and the page background changes. You can also add, edit and delete colors.
The point is everything around it. The repository shows how to test one product at every level, from a single function to
the live site, and how to let those tests decide whether a change is released.

Use it to:

- **Learn** a technique from a short guide and the real test behind it.
- **Copy** a working setup, such as Playwright fixtures, Pact contracts, k6 thresholds or a GitHub Actions pipeline.
- **See** how the layers fit together, and which one should catch which bug.

![The color picker web app](demo.gif)

## How the app is built

```mermaid
flowchart LR
  Web["Web app<br/>React 19, port 3000"] --> API["API<br/>Express 5, port 5001"]
  Mobile["Mobile app<br/>React Native, Expo"] --> API
  API --> DB[("MongoDB")]
  Shared["Shared package<br/>validation, translations, API client"] -.-> Web
  Shared -.-> Mobile
  Shared -.-> API
```

| Folder            | Contents                                            |
| ----------------- | --------------------------------------------------- |
| `src/`            | Web app and its unit tests                          |
| `server/`         | API, with its unit and integration tests            |
| `packages/shared` | Code used by web, mobile and API                    |
| `mobile/`         | iOS and Android app, with its own tests             |
| `e2e/`            | Playwright tests, page objects and Gherkin features |
| `contract/`       | Pact contract tests                                 |
| `performance/`    | k6 load tests                                       |
| `docs/guides/`    | The detailed guides                                 |

## Quick start

You need Node.js 22 and Docker.

```bash
npm install
```

```bash
npx playwright install
```

```bash
docker compose up -d --build web
```

The app is now at <http://localhost:3000> and the API docs are at <http://localhost:5001/api-docs>. Run the tests:

```bash
npm run test:unit
```

```bash
npm test
```

## Which test catches which problem

Each layer answers a different question. Lower layers are faster, so a problem should be caught as low as possible.

```mermaid
flowchart BT
  U["<b>Unit and component</b><br/>Is this function or component correct?<br/>Jest, Testing Library"]
  I["<b>Integration and contract</b><br/>Do the parts agree with each other?<br/>Testcontainers, Pact, Schemathesis"]
  E["<b>End to end</b><br/>Can a user complete the task?<br/>Playwright, Appium"]
  P["<b>Production</b><br/>Does it work on real devices and infrastructure?<br/>BrowserStack, Percy, k6"]
  U --> I --> E --> P
```

| Risk                                           | Test                                  | Run it                        |
| ---------------------------------------------- | ------------------------------------- | ----------------------------- |
| A function or component is wrong               | `src/*.test.tsx`                      | `npm run test:unit`           |
| Two users save the same name at once           | `server/index.int.test.js`            | `npm run test:int -w server`  |
| An API change breaks an app already in use     | `contract/`                           | `npm run test:contract`       |
| A user cannot finish a task                    | `e2e/tests/`                          | `npm test`                    |
| The app differs from the agreed requirements   | `e2e/features/`                       | `npm run test:bdd`            |
| Text is unreadable, or a dialog traps the user | `e2e/tests/a11y.spec.ts`              | `npx playwright test a11y`    |
| The layout breaks                              | `e2e/tests/visual.spec.ts`            | `npm run test:e2e:docker`     |
| It works in Chrome only                        | `e2e/tests/cross-browser.spec.ts`     | `npm run test:cross-browser`  |
| The API is slow, or wrong under load           | `performance/api-performance.spec.ts` | `npm run test:perf:api:smoke` |
| The tests pass without checking anything       | Stryker mutation tests                | `npm run mutation:frontend`   |

The contract provider, integration and visual tests need Docker. The performance tests need [k6](https://k6.io/).

## Simple examples

### Set up with the API, check in the browser

Creating data by clicking is slow and can fail for unrelated reasons. This test creates a color through the API and uses
the browser only for the behavior it checks.

```mermaid
sequenceDiagram
  participant T as Test
  participant A as API
  participant B as Browser
  T->>A: POST /api/colors
  A-->>T: 201 Created
  T->>B: Open the page and click the new color
  B-->>T: The background has changed
  T->>A: DELETE the color (always, even after a failure)
```

```typescript
test('a new color can be selected', async ({ homePage, request, trackColor }) => {
  trackColor('Plum') // deleted after the test
  const created = await request.post('/api/colors', { data: { name: 'Plum', hex: '#8e44ad' } })
  expect(created.status()).toBe(201)

  await homePage.goto()
  await homePage.clickColorButton('Plum')
  await expect(homePage.currentColorText).toContainText('#8e44ad')
})
```

The full version is in [`hybrid.spec.ts`](e2e/tests/hybrid.spec.ts). It uses random names, so tests can run in parallel.

### Write the requirement as a test

Anyone on the team can read this, and it runs in a real browser.

```gherkin
Scenario: Show the empty state when the API returns an empty colors list
  Given the API returns an empty colors list
  And I am on the home page
  Then I should see the text "No colors yet. Add the first one."
```

See the [features](e2e/features) and their [step definitions](e2e/tests/bdd.spec.ts).

### Check what was stored, not just the response

Five requests create the same name at the same moment. Exactly one may win, and the database must hold that one.

```javascript
expect(statuses.filter((s) => s === 201)).toHaveLength(1)
expect(statuses.filter((s) => s === 409)).toHaveLength(4)
expect(await Color.find({ name: 'RaceColor' })).toHaveLength(1)
```

See [`index.int.test.js`](server/index.int.test.js).

## From commit to production

```mermaid
flowchart TD
  C([Push or pull request]) --> U[Unit tests]
  C --> O[OpenAPI breaking-change check]
  U --> S[Security scans]
  U --> K[Contract tests]
  U --> I[Integration tests]
  I --> E["End-to-end tests<br/>4 shards, BDD, Firefox, WebKit, visual"]
  I --> F["Performance smoke tests<br/>and API property tests"]
  S & K & O & E & F --> R["Reports, then the<br/>80% coverage gate"]
  R -- "on main, if all passed" --> D[Deploy to production]
  D --> P["BrowserStack, then Percy,<br/>then k6 load tests"]
```

- A failed check stops the deployment. If only the Pact checks fail, a reviewer can approve it anyway.
- Pull requests are also deployed to a Vercel preview and tested there.
- MegaLinter, SonarCloud and mutation tests report on the same commit, but the deployment does not wait for them.
- The production tests run after the deployment. They create and delete colors in the live demo database.

## Prove that a check can fail

A check that never fails looks the same as one that works. So the important gates here are tested with a known defect:

| Gate                 | Injected defect                                                 | Command                          |
| -------------------- | --------------------------------------------------------------- | -------------------------------- |
| API performance      | `DELETE` returns 500; `PUT` returns the wrong value             | `npm run test:perf:api:selftest` |
| Coverage             | 79% branch coverage; a missing or empty shard                   | `npm run test:scripts`           |
| API breaking changes | A specification with a required field removed                   | Runs in CI on pull requests      |
| Unit tests           | Small random code changes, of which at least 70% must be caught | `npm run mutation:frontend`      |

Do the same with your own tests: break the code, watch the new test fail, then restore it. This matters most for tests
written by AI.

## Guides

Each practice explains the problem, the solution and the code.

| Guide                                                             | Practices                                                                                                                  |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [Core framework and test design](docs/guides/core-framework.md)   | Page objects, BDD, avoiding static waits, data-driven tests, random data                                                   |
| [Test coverage](docs/guides/test-coverage.md)                     | Unit, hybrid, network mocking, schema validation, visual, accessibility, performance, property-based and integration tests |
| [CI and execution strategy](docs/guides/ci-and-execution.md)      | Test pyramid, Docker, cross-browser, sharding, previews, scheduled runs, production tests, container scanning              |
| [Quality gates and reporting](docs/guides/quality-gates.md)       | Static analysis, coverage, Allure, mutation tests, dependency updates, security tests, releases, contract tests            |
| [Mobile app and its tests](docs/guides/mobile.md)                 | React Native unit tests, WebdriverIO and Appium                                                                            |
| [OpenAPI specification](docs/guides/openapi.md)                   | One source for validation, documentation and client types                                                                  |
| [AI-assisted test automation](docs/guides/ai-assisted-testing.md) | Project context, skills, agents and guardrails                                                                             |

## Contributing

Pull requests are welcome. Before you open one, run:

```bash
npm run lint
```

```bash
npm run test:unit
```

```bash
npm test
```

If you fix a bug, add a test that fails without the fix.

---

<div align="center">

Built with [Playwright](https://playwright.dev) · [k6](https://k6.io/) · [Allure](https://allurereport.org/) · [Stryker](https://stryker-mutator.io/) · [Testcontainers](https://testcontainers.com/)

This project is tested with BrowserStack ❤️

</div>
