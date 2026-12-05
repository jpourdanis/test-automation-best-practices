# Quality Engineering Pipeline

> A repository-level explanation of how the Test Automation Best Practices project verifies quality across its web application, API, shared package, database integration, and mobile clients.

**Scope:** This document describes the workflows and test assets currently present in the repository. It distinguishes checks that run on pull requests from scheduled, production, manually dispatched, and credential-dependent checks. A configured test type is not automatically proof that every execution path is mandatory or that every risk is covered.

## 1. Quality strategy at a glance

The project uses a layered quality strategy rather than relying on a single end-to-end suite. Fast feedback is produced by static analysis and unit tests; confidence is increased through real-database integration tests, API contract/property testing, browser and mobile journeys, security scanning, mutation testing, and performance checks. Production-oriented checks then exercise the deployed system and real browser/device infrastructure.

The main application is a React + TypeScript web client, an Express 5 API, MongoDB persistence, and a React Native / Expo mobile client. The web and mobile applications share validation, API-client, and translation logic through `packages/shared`.

### Quality layers

| Layer | What it protects | Main tooling / implementation |
|---|---|---|
| Static analysis and formatting | Code consistency, maintainability, common coding defects | MegaLinter, ESLint, Prettier, SonarCloud |
| Unit and component tests | Isolated business logic, UI components, API behavior | Jest, React Testing Library, JUnit output |
| Integration tests | API + persistence behavior against a real MongoDB process | Jest, Testcontainers, MongoDB container |
| API functional tests | HTTP contract and endpoint behavior | Playwright API tests, Supertest |
| BDD / acceptance tests | Business-readable scenarios and acceptance behavior | Cucumber / playwright-bdd |
| Browser E2E | Complete user journeys across the web stack | Playwright, Page Objects, API-assisted setup |
| Cross-browser | Browser-engine differences | Chromium, Firefox, WebKit |
| Visual regression | Unintended UI appearance changes | Playwright snapshots, Percy |
| API property / schema tests | Unexpected inputs, edge cases, schema and invariant violations | Schemathesis against generated OpenAPI |
| Security | Vulnerable dependencies, filesystem and image vulnerabilities, application security controls | npm audit, Trivy, Playwright security tests |
| Mutation testing | Whether tests detect realistic code defects | Stryker |
| Performance | API latency/capacity and browser experience under load | k6 API and browser scenarios |
| Mobile unit / E2E | Mobile logic and real user flows on platform runtimes | Jest, WebdriverIO, Appium, XCUITest, UiAutomator2 |
| Production verification | Deployed routing, browser/device behavior, visual and performance regressions | Vercel, BrowserStack, Percy, k6 |
| Release integrity | Whether a release is based on the commit that passed CI and dependencies have valid signatures | GitHub Actions, npm audit signatures, semantic-release |

## 2. Pull request and CI pipeline

The primary workflow is `.github/workflows/ci.yml`. It is the central quality orchestration workflow. Its jobs are deliberately split so independent checks can execute concurrently and so reports can be collected even when an upstream test fails.

### 2.1 Static analysis — MegaLinter

MegaLinter runs independently, without waiting for tests. This gives early feedback on source and repository hygiene. The workflow uses the JavaScript flavor and validates changed code according to its configuration.

**Quality value:** catches maintainability and consistency problems before they become runtime defects. It complements tests; it does not prove that behavior is correct.

### 2.2 Backend unit tests

The backend job installs the server workspace dependencies and runs:

- `npm run coverage`
- Jest test suites selected by the server package scripts (`index.test.js` and `db.test.js`)
- JUnit output for CI/reporting and coverage output for downstream analysis
- A check that the mobile vendored shared package is synchronized with `packages/shared`

**Quality value:** validates API/domain logic in isolation and helps detect regressions quickly. The shared-package consistency check also prevents the mobile app from silently testing or shipping a stale copy of shared code.

### 2.3 Frontend unit and component tests

The frontend job runs Jest through `npm run test:unit`, with coverage and JUnit output. The repository uses React Testing Library for component-level behavior.

**Quality value:** verifies UI logic and component interactions without requiring a full browser journey. These tests are faster and more diagnostic than E2E tests, and should carry most of the fine-grained component assertions.

### 2.4 Backend integration tests

The backend integration job depends on backend unit tests and runs `npm run test:int`. The server test dependencies include Testcontainers MongoDB and MongoDB Memory Server; the integration test suite is intended to exercise persistence behavior using an isolated database environment rather than relying only on mocks.

**Quality value:** catches defects at the boundary between the Express/Mongoose application and MongoDB, including query, serialization, persistence, and lifecycle issues that unit tests with mocked repositories can miss.

**Important distinction:** this is backend/database integration coverage. It is not the same as a complete deployment-level integration test of every external service.

### 2.5 Security — dependency and filesystem scanning

The main CI workflow runs:

- A repository npm audit script, configured to fail for high/critical advisories, with documented exceptions for advisories that have no patched release.
- Trivy filesystem scanning for HIGH and CRITICAL vulnerabilities, ignoring unfixed findings and explicitly excluding selected directories.
- Separate Trivy scans of the built frontend and API container images.

These jobs are separate from functional tests and run after the relevant unit-test prerequisites.

**Quality value:** checks known vulnerable dependencies and packages in both source/dependency trees and the actual container images that are built for deployment. Scanning the image matters because the runtime image can contain operating-system packages and layers that are not represented by application-level tests.

**Scope caveat:** vulnerability scanning is not a penetration test, threat model, secrets audit, or proof that application authorization is correct. The dedicated Playwright security tests described below provide a different type of protection.

### 2.6 Mutation testing — Stryker

Stryker mutation testing is configured for both backend and frontend. The workflow first runs a baseline test suite, then mutates production code and checks whether tests fail as expected. Reports are uploaded as artifacts.

**Quality value:** challenges the effectiveness of the tests rather than merely counting executed lines. For example, a test may execute a conditional branch but still pass if the condition is accidentally inverted. A surviving mutant can reveal an assertion gap.

**Pipeline behavior:** mutation jobs are intentionally not included as dependencies of the report-publishing fan-in. They are treated as informational quality signals and do not delay report publishing or the overall blocking path. Do not interpret a green blocking CI result as proof that mutation testing passed.

### 2.7 API functional tests, BDD and browser compatibility

The miscellaneous test job starts the web app, API, and MongoDB with Docker Compose, then runs:

- Playwright API tests (`npm run test:api`)
- BDD scenarios (`npm run test:bdd`)
- Cross-browser tests across Chromium, Firefox, and WebKit
- Visual snapshot tests in a Dockerized Playwright environment

The test steps use `continue-on-error` so later suites and artifact collection can still execute. The job must still report failure when one of the recorded test steps fails; the purpose is diagnostic completeness, not silently accepting failed tests.

**Quality value:**
- API tests verify HTTP behavior through the deployed-in-test API boundary.
- BDD scenarios express acceptance behavior in business-readable Given/When/Then form.
- Cross-browser checks expose browser-engine-specific issues.
- Visual snapshots detect unexpected layout, styling, and rendering changes.

### 2.8 API property-based testing — Schemathesis

The property-testing job starts the API and MongoDB, then runs Schemathesis against the live OpenAPI document at `/openapi.json`. It enables the examples, coverage, and fuzzing phases and runs the configured checks.

**Quality value:** generates many requests from the API schema, including edge cases that hand-written examples may not anticipate. It is especially useful for validating input handling, response shape, status codes, and invariants across a broad input space.

This is complementary to hand-authored API tests: examples encode known business expectations, while property-based testing explores combinations and boundary conditions.

### 2.9 Sharded Playwright E2E tests

The main E2E suite is split into four Playwright shards. Each shard starts an isolated Docker Compose application stack and runs its assigned fraction of the E2E suite. Visual tests are excluded from this sharded run because they are handled separately.

**Quality value:** exercises complete user workflows through the running frontend and backend while reducing wall-clock time through parallel execution. Isolated stacks reduce cross-shard state interference.

The repository's hybrid E2E approach can use API calls for fast test-data setup and reserve UI interactions for behavior that genuinely needs browser verification. This avoids spending most of the E2E runtime navigating setup screens while retaining confidence in the user-facing journey.

### 2.10 Performance tests in CI

Two k6 jobs exercise the local CI environment:

- API performance smoke tests against the API + MongoDB.
- Browser-based UI performance smoke tests against the full stack.

**Quality value:** catches severe performance regressions and basic responsiveness problems before deployment. These smoke tests are not equivalent to a capacity benchmark or a long-running soak test.

### 2.11 Ephemeral preview E2E

For pull requests, the workflow can deploy a Vercel Preview and run the Playwright production-style E2E suite against the generated preview URL.

This job depends on the core test and security jobs. The Vercel deployment and test steps are conditional on the required Vercel credentials being configured.

**Quality value:** validates the integrated application in a deployment environment, including build/runtime configuration and routing that may differ from local Docker Compose.

**Important:** if the Vercel token and related secrets are absent, this preview validation is skipped. A skipped credential-dependent job is not a passing test result.

## 3. Mobile quality pipeline

The mobile workflow is `.github/workflows/mobile-e2e.yml`. It is separately orchestrated because native builds, simulators, and device automation require platform-specific runners.

### 3.1 Mobile dependency security and static analysis

The workflow runs npm audit for the mobile project, Trivy filesystem scanning, and ESLint.

**Quality value:** checks the mobile dependency tree for known vulnerabilities and applies static code-quality rules independently of the web workspace.

### 3.2 Mobile unit tests and coverage

Jest runs the mobile unit tests and uploads coverage and Allure results.

**Quality value:** validates mobile-specific logic and components without requiring a native simulator. This is the fast feedback layer for the React Native codebase.

### 3.3 Mobile SonarCloud analysis

The mobile unit coverage artifact is supplied to a SonarCloud scan configured for the mobile source and test files.

**Quality value:** gives the mobile codebase a static-analysis and coverage view instead of treating mobile as an unmeasured extension of the web application.

### 3.4 Native builds and platform E2E

The workflow builds an Android binary and uses it in an Android emulator with Appium + WebdriverIO + UiAutomator2. The Android E2E job depends on mobile unit tests, static analysis, and the Android build.

The iOS build and simulator E2E are currently gated behind manual workflow dispatch. The iOS job uses a macOS runner, an iOS Simulator, Appium, and the XCUITest driver. This is an explicit operational constraint in the workflow, not evidence that iOS E2E runs on every pull request.

**Quality value:** tests the compiled native application and platform-specific interactions, not just React Native components in a JavaScript test environment. Android and iOS automation can reveal permission, navigation, native rendering, and platform integration problems that unit tests cannot.

## 4. Scheduled and production-oriented quality checks

The main CI workflow also defines checks that are not equivalent to the per-PR blocking test set.

### 4.1 Production E2E on BrowserStack

The production E2E job runs on the configured schedule and on pushes to `main`. It executes Playwright against the live Vercel deployment through BrowserStack browser/device combinations.

**Quality value:** verifies the deployed system using external browser infrastructure. This helps detect problems involving real browser versions, device configurations, CDN/routing behavior, and production-only configuration.

The separate `.github/workflows/browserstack.yml` workflow also supports manual execution and chains BrowserStack E2E, optional Percy visual checks, and production k6 tests. It requires BrowserStack credentials; Percy requires its token.

### 4.2 Production visual regression

Percy visual regression runs after production E2E in the scheduled/main path, when the Percy token is available.

**Quality value:** checks the appearance of the deployed application and can catch visual drift that functional assertions do not detect.

### 4.3 Production performance

Production API and browser UI load checks run on the scheduled/main path in the primary CI workflow. They are deliberately configured with low virtual-user levels and conservative request pacing to avoid treating a public production deployment like an unrestricted load-test target.

**Quality value:** provides a recurring signal for production latency and user-facing performance regressions. It is a controlled production check, not a stress test intended to find the maximum capacity of the service.

## 5. Reporting, coverage and quality visibility

The pipeline collects test output as artifacts and merges results in the report-publishing job.

- JUnit XML makes test results consumable by CI reporting tools.
- Allure result files from different test jobs are collected and merged into a unified report.
- Playwright blob reports from the four shards are merged into a single HTML report.
- Coverage data from backend, frontend, and E2E execution is collected for visibility and downstream analysis.
- SonarCloud receives merged backend/frontend unit coverage and runs a Quality Gate.
- Stryker mutation reports are retained as separate artifacts.
- k6, Schemathesis, Trivy, Appium, and failure diagnostics are uploaded for investigation.
- Coveralls and SonarCloud badges expose quality signals from the repository's reporting integrations.

### Coverage is not the same as confidence

Coverage answers which instrumented code was executed. It does not show whether assertions would detect an incorrect result. This repository addresses that limitation with mutation testing, API property testing, integration testing, and end-to-end behavior checks.

The repository contains an 80% line/function/branch coverage check script (`coverage:check`). The CI unit-test commands collect coverage, and SonarCloud receives coverage artifacts. The presence of the standalone threshold script should not, by itself, be read as proof that every CI job enforces that threshold; verify the active Jest/NYC configuration and workflow invocation when treating a percentage as a release gate.

## 6. Release pipeline and supply-chain integrity

The release workflow listens for completion of the CI workflow on `main` and proceeds only when that workflow conclusion is successful. It checks out the exact commit SHA that passed CI, installs dependencies, verifies registry signatures and provenance attestations with `npm audit signatures`, and runs semantic-release.

**Quality value:** release automation is tied to the tested commit rather than whichever commit happens to be at the branch head later. Signature verification adds a supply-chain integrity check beyond vulnerability scanning.

## 7. How the layers work together

A simplified view of the quality flow:

```text
Pull request / push to main
          |
          +--> MegaLinter / static analysis
          |
          +--> Backend unit tests ------> Backend integration tests
          |                                      |
          +--> Frontend unit tests               +--> Schemathesis
          |                                      |
          +--> Dependency + filesystem security |
          +--> Frontend/API image security       |
          +--> Mutation testing (informational)  |
          |                                      |
          +--> API + BDD + cross-browser + visual
          +--> 4-shard Playwright E2E
          +--> k6 API + UI smoke
          |                                      |
          +--------------------------------------+
                              |
                   PR: optional Vercel Preview E2E
                   main/schedule: production E2E,
                   BrowserStack, Percy and k6
                              |
                     Merge reports / artifacts
                              |
              Successful CI on main -> Release
                              |
                    npm signature verification
```

The mobile workflow adds its own static, dependency, unit, build, and platform E2E path. Android E2E is automated on its configured workflow triggers; iOS E2E is currently manual-dispatch only.

## 8. What this pipeline gives the project

Taken together, the pipeline provides defense in depth:

1. **Fast defect detection:** linting and unit tests find local issues early.
2. **Real integration confidence:** API/database integration tests verify persistence behavior against MongoDB rather than relying exclusively on mocks.
3. **Contract robustness:** Schemathesis explores schema-derived inputs and edge cases.
4. **User-journey confidence:** Playwright and BDD verify the web application through real HTTP and browser boundaries.
5. **Browser and visual confidence:** cross-browser execution and visual regression cover rendering differences and UI drift.
6. **Security hygiene:** dependency and container scans identify known vulnerabilities, while application security tests exercise defensive behavior.
7. **Test-suite effectiveness:** mutation testing challenges whether assertions detect faults.
8. **Performance awareness:** k6 smoke and controlled production load checks detect meaningful regressions.
9. **Mobile platform confidence:** native builds and Appium E2E cover Android and manually triggered iOS simulator journeys.
10. **Release traceability:** release runs only after successful CI and verifies dependency signatures.

No single layer guarantees quality. Confidence comes from overlapping evidence, with each test type targeting a different failure mode.

## 9. Gaps and recommendations

The current setup is broad and demonstrates many strong practices. The following items are worth making explicit or strengthening if the goal is a dependable production release gate.

### 9.1 Make required checks and optional checks unmistakable

Document the exact branch-protection required status checks. Keep credential-dependent jobs visibly marked as skipped when secrets are unavailable, and avoid interpreting skipped jobs as successful verification. Decide explicitly whether mutation testing should remain informational or become a scheduled/release gate.

### 9.2 Enforce coverage thresholds in the actual CI path

The repository has an 80% coverage-check script. Ensure the backend, frontend, and any intended E2E coverage thresholds are invoked by CI (or enforce a clear SonarCloud new-code gate). Prefer per-package and changed-code thresholds over a single aggregate number that can hide weak areas.

### 9.3 Add explicit authorization and abuse-case coverage

Keep application-level security tests distinct from vulnerability scanning. Ensure tests cover authentication and authorization boundaries, invalid/missing credentials, role or ownership checks where applicable, rate limiting, CORS/CSRF behavior where relevant, input validation, and safe error responses. Add negative tests for each security control so a control being configured is not mistaken for a control being effective.

### 9.4 Add secret and configuration scanning

Dependency and filesystem scans do not replace secret detection or infrastructure/configuration checks. Consider a dedicated secret scanner and IaC / Dockerfile misconfiguration scanning, with documented suppressions and ownership.

### 9.5 Make performance budgets explicit

Define measurable thresholds for API latency percentiles, error rate, throughput, and browser Core Web Vitals. Keep PR smoke checks short and deterministic; run larger load, stress, and soak tests in a controlled non-production environment. Production tests should remain rate-limited and authorized.

### 9.6 Expand mobile platform coverage

If iOS regressions are release-critical, make iOS simulator E2E a required scheduled or release check once macOS runner availability is reliable. Consider a small real-device matrix in BrowserStack or another device farm to complement simulator testing.

### 9.7 Improve test reliability observability

Track flaky-test rate, retries, duration trends, shard balance, and failure categories. Treat retries as diagnostic evidence, not as a way to turn unstable tests green without investigation. Retain traces, screenshots, videos, Appium logs, and emulator logcat for failed runs.

### 9.8 Add explicit accessibility and resilience checks

Consider automated accessibility assertions (for example, accessible names, keyboard navigation, focus behavior, and contrast checks) and resilience tests for API/database failure, timeouts, retries, and degraded dependencies. These are not implied by ordinary happy-path E2E tests.

## 10. Repository entry points

- Main CI: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)
- Mobile CI: [`.github/workflows/mobile-e2e.yml`](../.github/workflows/mobile-e2e.yml)
- BrowserStack workflow: [`.github/workflows/browserstack.yml`](../.github/workflows/browserstack.yml)
- Release workflow: [`.github/workflows/release.yml`](../.github/workflows/release.yml)
- Backend test scripts: [`server/package.json`](../server/package.json)
- Root test scripts: [`package.json`](../package.json)
- API schema testing configuration: [`schemathesis.toml`](../schemathesis.toml)

---

**Bottom line:** this project demonstrates a full-stack Quality Engineering pipeline that goes beyond “run unit tests and deploy.” It combines static analysis, multiple test levels, security scanning, test-suite effectiveness checks, performance validation, mobile automation, production verification, and release integrity. Its strongest characteristic is the use of complementary quality signals; its most important operational discipline is to clearly distinguish mandatory CI gates from scheduled, manual, and secret-dependent checks.
