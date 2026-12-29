[← Back to README](../README.md)

# Architecture, OpenAPI & Project Structure

Full-stack system details, REST API endpoints, OpenAPI specification generation, and the complete repository directory layout.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Docker Compose                           │
│                                                                 │
│  ┌─────────────┐    ┌──────────────────┐    ┌───────────────┐  │
│  │  Frontend   │───▶│   Backend API    │───▶│    MongoDB    │  │
│  │  React 19   │    │   Express 5      │    │   (colorsdb)  │  │
│  │  Port 3000  │    │   Port 5001      │    │   Port 27017  │  │
│  └─────────────┘    └──────────────────┘    └───────────────┘  │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │   Playwright  ──▶  app:3000    k6  ──▶  api:5001        │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

**Frontend** (`src/`) — React 19 + TypeScript color-picker. On load it fetches `/api/colors`, renders each as a button, and updates the header background color on click. Colors can be added, edited and deleted (delete is inside the edit dialog, behind a confirmation). Dialogs keep keyboard focus and return it when they close, and error messages follow the selected language (EN / ES / EL). Built with Vite; the E2E image is instrumented with `vite-plugin-istanbul` (`INSTRUMENT_COVERAGE=1`) for coverage collection.

**Backend** (`server/`) — Express 5 REST API. Zod validates every request body. Mongoose persists to MongoDB. Swagger serves the OpenAPI spec at `/api-docs`. Seeds three default colors (Turquoise, Red, Yellow) on startup.

**API endpoints:**

| Method   | Endpoint            | Description                |
| -------- | ------------------- | -------------------------- |
| `GET`    | `/api/colors`       | List all colors            |
| `GET`    | `/api/colors/:name` | Get a single color by name |
| `POST`   | `/api/colors`       | Create a new color         |
| `PUT`    | `/api/colors/:name` | Update an existing color   |
| `DELETE` | `/api/colors/:name` | Delete a color             |

The **mobile app** connects to the same Express 5 backend — locally via `EXPO_PUBLIC_API_URL=http://localhost:5001`, and in production via the Vercel deployment.

---

## OpenAPI Specification

`server/openapi.json` is generated. Don't edit it by hand.

```
packages/shared/src/schemas/color.ts   Zod schemas (request validation rules)
        |  z.toJSONSchema()
        v
server/openapi.js                      buildOpenApiSpec(): adds paths, responses, docs
        |
        +--> server/index.js           served live at /openapi.json and /api-docs
        |
        +--> server/scripts/generate-openapi.js
                    |  npm run generate:openapi
                    v
             server/openapi.json       committed copy
                    |  npm run generate:client
                    v
             packages/shared/src/api/openapi.d.ts   TypeScript types for the API client
```

**What comes from where**

- **Request bodies** (`Color`, `UpdateColor`) are derived from the Zod schemas, so a validation rule changes in one place.
- **Paths, parameters, responses, descriptions and examples** are written by hand in `server/openapi.js`. A change to a route in `server/index.js` doesn't update them on its own.

**After changing a schema or an endpoint**

```bash
npm run build:shared           # the server reads the built shared package
npm run generate:client        # regenerates openapi.json, then the TypeScript types
npx prettier --write server/openapi.json packages/shared/src/api/openapi.d.ts  # match the committed style
npm run vendor:shared          # refreshes the mobile app's copy of the shared package
npm run contract:openapi:check # formats openapi.json and compares it with git
```

Commit the generated files with the source change. `contract:openapi:check` fails while the regenerated `openapi.json` differs from what is staged or committed, so stage it first.

**Who uses it**

| Consumer                                      | Reads                               |
| --------------------------------------------- | ----------------------------------- |
| Swagger UI and Schemathesis                   | the live `/openapi.json`            |
| Client type generation and the `oasdiff` gate | the committed `server/openapi.json` |

CI checks that `openapi.json` is up to date. It doesn't check `openapi.d.ts`.

---

## Project Structure

```
e2e/
├── features/            # Gherkin BDD scenarios (home, error-handling, i18n)
├── pages/
│   └── HomePage.ts      # Page Object Model
├── tests/               # 14 Playwright test suites
│   ├── a11y.spec.ts
│   ├── api.spec.ts
│   ├── coverage.spec.ts
│   ├── data-driven.spec.ts
│   ├── error-handling.spec.ts
│   ├── hybrid.spec.ts
│   ├── network-mocking.spec.ts
│   ├── pom-refactored.spec.ts
│   ├── random-data.spec.ts
│   ├── security.spec.ts
│   ├── visual.spec.ts
│   └── ...
├── baseFixtures.ts      # Coverage collection, POM fixtures, Allure BDD mapper
└── global-setup.ts      # Global initialization
contract/
├── consumer/            # Pact tests: what the web and mobile apps expect
├── provider/            # Verification against the real API and MongoDB
├── oasdiff-ignore.txt   # Approved breaking API changes
├── oasdiff-self-test/   # Fixture specs proving the gate rejects a breaking change
└── pact.config.js       # Consumer/provider names and pact output path
render.yaml              # Render Blueprint for the Pact Broker
performance/
├── api-performance.spec.ts
└── ui-performance.spec.ts
server/
├── index.js             # Express API + Zod validation + MongoDB seed
├── openapi.js           # OpenAPI 3 spec built from the shared Zod schemas
├── index.test.js        # Jest + Supertest unit tests
├── index.int.test.js    # Integration tests (Testcontainers)
└── stryker.config.json  # Mutation testing config
src/
├── App.tsx              # React entry point
├── ColorPicker.tsx      # Color wheel + HSL picker modal
├── ConfirmDialog.tsx    # Accessible confirmation dialog
└── locales/             # i18n JSON (en, es, el)
mobile/
├── .eas/workflows/
│   ├── create-development-builds.yml   # EAS parallel iOS + Android dev builds
│   └── create-production-builds.yml    # EAS parallel iOS + Android production builds
├── e2e/
│   ├── pageObjects/
│   │   └── ColorPickerScreen.ts        # Platform-aware POM (iOS accessibility ID / Android UiSelector)
│   ├── tests/
│   │   └── colorPicker.test.ts         # WebdriverIO + Appium E2E test suite
│   ├── wdio.ios.conf.ts                # iOS config (XCUITest, iPhone 16, iOS 18.5)
│   └── wdio.android.conf.ts            # Android config (UiAutomator2, Pixel 6, API 35)
├── src/
│   ├── api/client.ts                   # API client (wraps shared package, resolves base URL)
│   ├── components/
│   │   ├── ColorPickerInner.tsx        # HSL slider component
│   │   ├── ColorPickerInner.test.tsx
│   │   ├── ColorPickerModal.tsx        # Add-color modal with name validation
│   │   ├── ColorPickerModal.test.tsx
│   │   ├── ConfirmDialog.tsx           # Delete confirmation modal
│   │   └── ConfirmDialog.test.tsx
│   └── i18n.ts                         # i18next init (EN / ES / EL via shared package)
├── App.tsx                             # Root component (colors list, picker, confirm, i18n)
├── index.ts                            # Expo entry point (registers root component)
├── app.json                            # Expo config (bundle IDs, EAS project ID, API URL)
├── eas.json                            # EAS build profiles (development/simulator/preview/production)
├── jest.config.js                      # Jest preset, coverage config, JUnit reporter
├── metro.config.js                     # Metro bundler (monorepo watch folders, React pin)
└── tsconfig.json                       # TypeScript config (extends expo base, strict)
packages/shared/                        # Monorepo shared package (@color-app/shared)
│   ├── createApiClient                 # Shared API client factory (web + mobile)
│   ├── STRICT_NAME_REGEX               # Color name validation (same rule on both surfaces)
│   ├── color/                          # HSL/RGB/hex conversions + WCAG readableOn (web, mobile, E2E)
│   └── locales/                        # EN / ES / EL translation files
.github/workflows/
├── ci.yml               # Full CI/CD pipeline
├── release.yml          # semantic-release — runs on push to main
└── dependabot.yml       # Automated dependency updates
.releaserc.json          # semantic-release plugin chain & branch config
.claude/skills/
├── playwright-best-practices/  # Vendored Claude Code skill (see AI-Assisted Test Automation)
└── exploratory-testing/        # Playbooks for the exploratory-tester agent
.claude/agents/
├── exploratory-tester.md       # Explores the local build, writes a report (no scripts)
└── test-automator.md           # Turns the report's "Automate" cases into e2e/ tests
CLAUDE.md                # Project instructions for Claude Code
AGENTS.md                # Tool-agnostic AI agent instructions
```

---

[← Back to README](../README.md) · Previous: [AI-Assisted Test Automation](./ai-assisted-testing.md)
