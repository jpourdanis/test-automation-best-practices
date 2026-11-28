# Exploratory Tester Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Claude Code exploratory-testing agent with production-grade guardrails: a code-enforced read-only
policy, risk-based test design, disciplined execution, and a standard report.

**Architecture:** A short agent file carries the non-negotiable rules. A skill folder holds the on-demand
playbooks plus a small Node harness. The harness has a pure `policy.js` (classification, request allowlist,
budgets) and a `safe-browser.js` Playwright wrapper that applies that policy to every request. MCP mode reuses
the same policy through a generated `browser_run_code_unsafe` snippet, or falls back to harness mode.

**Tech Stack:** Node 22 (CommonJS), Playwright 1.65 (`playwright`), `@playwright/mcp@0.0.86`, Jest 30, axe-core
(already in `node_modules`).

**Spec:** `docs/superpowers/specs/2026-11-28-exploratory-tester-agent-design.md`

## Global Constraints

- Production is strictly read-only. Only `GET`/`HEAD`/`OPTIONS` reach the target, and API calls must also match
  `readOnlyOperations`.
- Unknown host → classified `production`.
- Limits: `maxActions` 300, `minApiIntervalMs` 1000 (production API only), `fiveXXStopThreshold` 3.
- Severity S1–S4, priority P1–P4.
- Active security probes only when the environment is `local`.
- Reports go to `reports/exploratory/YYYY-MM-DD-<topic>/` (`report.md`, `shots/`, `actions.jsonl`). The folder
  is gitignored.
- Prettier: `semi: false`, `singleQuote: true`, `printWidth: 120`.
- **Nothing is pushed until the user has tried the agent locally and says so** (user instruction, 2026-11-28).
  Commit locally only.

## Review Focus

1. **Probe routes bypassing the guard:** a probe's `page.route` handler calls `route.continue()` on a `POST` to
   production. Playwright runs page routes before context routes, so `continue()` would skip the guard. The guard
   must still abort it. → Task 2 test `blocks continue() of a mutating request from a probe route`.
2. **Same-origin analytics beacons:** on production, Vercel Analytics/Speed Insights send `POST /_vercel/...`.
   These must be aborted (they're writes) and logged, without failing the run. → Task 2 test
   `aborts same-origin POST beacons and logs them`.
3. **Rate limit throttling page load:** the 1 request/second limit must apply only to production `/api/`
   requests, not static assets, or pages take minutes to load. → Task 1 test `rate limit applies only to api
   paths on production`.
4. **Allowlist drift:** a new `GET` route added to `server/openapi.json` without being reviewed. The drift test
   fails until `config.json` lists it. → Task 1 test `readOnlyOperations matches GET operations in openapi.json`.
5. **Path-template edge cases:** `/api/colors/Dark%20Blue`, a trailing slash, and query strings must match
   `GET /api/colors/{name}`. `/api/colors/a/b` must not. → Task 1 test `matchOperation`.

---

### Task 1: Policy module and config

**Files:**

- Create: `.claude/skills/exploratory-testing/config.json`
- Create: `.claude/skills/exploratory-testing/scripts/policy.js`
- Create: `.claude/skills/exploratory-testing/scripts/policy.test.js`
- Create: `.claude/skills/exploratory-testing/scripts/jest.config.js` (`testEnvironment: 'node'`, `rootDir: __dirname`)
- Modify: `package.json` scripts: `"test:explore-harness": "jest --config .claude/skills/exploratory-testing/scripts/jest.config.js"`

**Interfaces (Produces):**

- `config.json`:
  `{ environments: { local: { hosts: ["localhost","127.0.0.1"], suffixes: [".local"] }, preview: { suffixes: ["-jpourdanis-projects.vercel.app"] }, production: { hosts: ["test-automation-best-practices.vercel.app"] } }, readOnlyOperations: ["GET /api/colors","GET /api/colors/{name}"], limits: { maxActions: 300, minApiIntervalMs: 1000, fiveXXStopThreshold: 3 } }`
- `loadConfig(path?: string): Config` (defaults to the sibling `config.json`)
- `classifyTarget(url: string, config: Config): 'local' | 'preview' | 'production'`
- `matchOperation(method: string, pathname: string, ops: string[]): boolean`
- `checkRequest({ method, url }, { env, targetOrigin, config }): { allowed: boolean, reason: string }`. Reasons:
  `'ok'`, `'off-origin'`, `'mutating-method'`, `'not-allowlisted'`.
- `createBudget(max: number): { spend(n?: number): void /* throws BudgetExceededError */, remaining(): number }`
- `createFiveXXTracker(threshold: number): { record(status: number): boolean /* true = tripped */ }`
- `needsApiThrottle({ url }, { env }): boolean` (production and pathname starts with `/api/`)
- `class BudgetExceededError extends Error`, `class GuardTrippedError extends Error`

- [ ] **Step 1: Write failing tests** in `policy.test.js`:
  - `classifyTarget`: `http://localhost:3000` → `local`; `https://x-abc-jpourdanis-projects.vercel.app` → `preview`;
    `https://test-automation-best-practices.vercel.app` → `production`; `https://example.com` → `production`.
  - `matchOperation`: true for `GET /api/colors`, `GET /api/colors/Red`, `GET /api/colors/Dark%20Blue`,
    `GET /api/colors/Red/`, `GET /api/colors?x=1`; false for `GET /api/colors/a/b`, `POST /api/colors`,
    `GET /api/reseed`.
  - `checkRequest` on production: `POST /api/colors` → `mutating-method`; `GET /api/reseed` → `not-allowlisted`;
    `GET /static/js/main.js` → `ok`; `GET https://evil.example/x` → `off-origin`; `HEAD /` → `ok`. On local:
    `POST /api/colors` → `ok`, and off-origin is still blocked.
  - `createBudget(2)`: two `spend()` calls pass, the third throws `BudgetExceededError`.
  - `createFiveXXTracker(3)`: `[500, 502, 200, 500, 503, 504]` trips on the last value only (a 2xx resets the
    count).
  - `rate limit applies only to api paths on production`: `needsApiThrottle` is true for production `/api/colors`
    and false for production `/static/x.js` and local `/api/colors`.
  - `readOnlyOperations matches GET operations in openapi.json`: read `server/openapi.json` and assert the set
    of `GET <path>` entries equals `config.readOnlyOperations`.
- [ ] **Step 2:** Run `npm run test:explore-harness`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `policy.js` to match the interfaces. For `matchOperation`, convert `{param}` to
  `[^/]+`, strip the query and a trailing slash, and use an anchored regex.
- [ ] **Step 4:** Run `npm run test:explore-harness`. Expected: all PASS. Check that Jest discovers tests under
  `.claude/`. If it doesn't, set `roots: [__dirname]` and `haste: { enableSymlinks: false }`, or adjust
  `testPathIgnorePatterns`.
- [ ] **Step 5:** Commit: `feat(explore): add read-only policy module and config`

### Task 2: Guarded browser harness

**Files:**

- Create: `.claude/skills/exploratory-testing/scripts/safe-browser.js`
- Create: `.claude/skills/exploratory-testing/scripts/safe-browser.test.js`

**Interfaces:**

- Consumes: everything from Task 1.
- Produces:
  `launchSafe({ baseUrl: string, outDir: string, config?: Config, maxActions?: number, viewport?: {width,height} }): Promise<Session>`.
  `Session` contains:
  - `env`, `page`, `context`, `browser`
  - `act(label: string, fn: () => Promise<T>): Promise<T>` (spends budget and logs the action)
  - `waitForStable(selector: string, cssProp: string): Promise<string>` (two equal reads 300 ms apart, up to 20
    tries)
  - `runAxe(): Promise<AxeResults>` (injects `node_modules/axe-core/axe.min.js` with `addScriptTag({ content })`)
  - `webVitals(): Promise<{ lcp, cls, inp, ttfb }>`
  - `screenshot(id: string): Promise<string>`
  - `blocked(): Array<{ method, url, reason }>`
  - `close(): Promise<void>`

  The audit log `outDir/actions.jsonl` records one JSON object per line:
  `{ ts, type: 'action'|'request'|'blocked'|'stop', ... }`.
- The proxy comes from `process.env.HTTPS_PROXY` when set.
- **Guard placement:** wrap `page.route` and `context.route`, so every handler receives a `Route` proxy whose
  `continue()` and `fallback()` run `checkRequest` first. A denied request is `abort('blockedbyclient')` and
  logged. `fulfill()` and `abort()` pass through unchanged. A base `context.route('**/*')` applies the same check
  to unrouted requests. The route wrapper is the single choke point: every path to the network goes through
  `checkRequest`.
- On a production API response with status ≥ 500, call `fiveXX.record`. When it trips, log a `stop` entry and
  make the next `act()` throw `GuardTrippedError`.

- [ ] **Step 1: Write failing tests** in `safe-browser.test.js`. The tests start a local `http` server on a
  random port that serves an HTML page with buttons that call `fetch('/api/colors', {method:'POST'})`, plus a
  `GET /api/colors` that returns `[]` and counts hits per method. Pass a config whose `production.hosts`
  contains `127.0.0.1`, so the server is treated as production. Tests:
  - `aborts mutating fetch on production`: click → the server's POST count stays 0, and `blocked()` has one
    `mutating-method` entry.
  - `blocks continue() of a mutating request from a probe route`:
    `page.route('**/api/colors', r => r.continue())`, then click → POST count 0.
  - `allows fulfill() from a probe route` (simulated responses still work): fulfill the POST with 201 → the
    page sees 201 and the server count is 0.
  - `aborts same-origin POST beacons and logs them`: the page sends
    `navigator.sendBeacon('/_vercel/insights/view')` → `actions.jsonl` has a `blocked` entry, and the run
    continues.
  - `stops after three production 5xx`: the server returns 500 three times → the next `act()` rejects with
    `GuardTrippedError`.
  - `act() enforces the budget`: `maxActions: 1` → the second `act` rejects with `BudgetExceededError`.
  - `local env allows POST`: with the default config (`127.0.0.1` → local), POST count is 1.
- [ ] **Step 2:** Run `npm run test:explore-harness`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `safe-browser.js` to match the interfaces. Rate-limit through a promise chain keyed
  on `needsApiThrottle`.
- [ ] **Step 4:** Run `npm run test:explore-harness`. Expected: all PASS.
- [ ] **Step 5:** Commit: `feat(explore): add guarded Playwright harness`

### Task 3: MCP-mode guard

**Files:**

- Create: `.claude/skills/exploratory-testing/scripts/mcp-guard.js`
- Modify: `.claude/skills/exploratory-testing/scripts/policy.test.js` (add tests)
- Modify: `.mcp.json` (add `--allowed-origins` with
  `http://localhost:3000;https://test-automation-best-practices.vercel.app`)

**Interfaces:**

- Produces: CLI `node mcp-guard.js <targetUrl>`, which prints a JS function body for
  `mcp__playwright__browser_run_code_unsafe`. The body installs `page.context().route('**/*', …)` with the
  policy (env, origin, `readOnlyOperations`) serialised inline, because the snippet can't `require` the policy
  module.
- `buildMcpGuard(targetUrl: string, config: Config): string`.

- [ ] **Step 1: Write failing tests:**
  - `buildMcpGuard` output contains the target origin, the serialised `readOnlyOperations` and `'mutating-method'`.
  - Run the generated code with `new Function('page', code)` against a Task 2-style test server in
    production mode → the POST count stays 0.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement `buildMcpGuard` by reusing the regex logic from `policy.js`. Serialise
  `matchOperation` and `checkRequest` with `Function.prototype.toString` so the two copies can't drift.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5: Live check in this session.** Call `browser_run_code_unsafe` with the guard for production. Then
  use `browser_evaluate` to `fetch('/api/colors', {method:'POST', body:'{}'})` and expect a network error. Also
  check that `GET /api/colors` still succeeds. Record the result in `references/guardrails.md`. **If the check
  fails**, document "production → harness mode only" there instead.
- [ ] **Step 6:** Commit: `feat(explore): add MCP-mode request guard`

### Task 4: Playbooks

**Files:** Create under `.claude/skills/exploratory-testing/`:

- `SKILL.md`: frontmatter (`name: exploratory-testing`, a `description` for when to use it), followed by an
  index of when to load each reference.
- `references/guardrails.md`: spec §1 in full, plus how to apply it in MCP mode (Task 3) and in harness mode.
- `references/test-design.md`: spec §2, with a short worked example for each technique using the color app.
- `references/execution.md`: spec §3, including the session sheet format (mission, areas, time box, notes,
  debrief).
- `references/quality-dimensions.md`: spec §4, with the exact thresholds: LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms,
  TTFB ≤ 0.8 s, and WCAG 2.2 AA contrast 4.5:1 for text (3:1 for large text and UI).
- `references/report-template.md`: spec §5, as a fill-in template plus the self-check list.

- [ ] **Step 1:** Write the files. Content comes from the spec sections named above. Keep each file under about
  200 lines.
- [ ] **Step 2:** Run `npx prettier --check .claude`. Expected: PASS.
- [ ] **Step 3:** Commit: `docs(explore): add exploratory testing playbooks`

### Task 5: Agent definition and docs

**Files:**

- Create: `.claude/agents/exploratory-tester.md`
- Modify: `CLAUDE.md` (extend the "Exploratory Testing" section: how to invoke the agent, harness test
  command, and fix the locale path to `packages/shared/src/locales/` in the two places it appears)

**Agent frontmatter:** `name: exploratory-tester`, a `description` for when to delegate to it, and
`tools: Read, Grep, Glob, Bash, Write, mcp__playwright__*, mcp__Atlassian_MCP__getJiraIssue, mcp__Atlassian_MCP__searchJiraIssuesUsingJql`.

**Body:** the workflow (spec "Workflow", steps 1–7). The **non-negotiable guardrails** go inline: classify
first; production is read-only through the Task 3 guard or harness mode; unknown host means production; stop
conditions; synthetic data only; no active probes outside local. Then which reference to load at each step, and
the return-summary format.

- [ ] **Step 1:** Write the agent file and the CLAUDE.md changes.
- [ ] **Step 2:** Run `npx prettier --check .claude CLAUDE.md` and `npm run test:explore-harness`. Expected: PASS.
- [ ] **Step 3:** Commit: `feat(explore): add exploratory-tester agent`

### Task 6: Acceptance run (local try-out for the user)

- [ ] **Step 1:** Run the agent on `e2e/features/home.feature` against production. Use the Agent tool with
  `subagent_type: exploratory-tester` if it's loaded; otherwise use a general-purpose agent primed with the
  agent file.
- [ ] **Step 2:** Verify the run:
  - the report follows `report-template.md`
  - `actions.jsonl` has no request with a mutating method that reached the network
  - B1 (race), B2 (empty list) and B3 (error plus loading) are reproduced, or there's an explanation why not
  - add/delete flows are listed under "Not tested — production is read-only"
- [ ] **Step 3:** Show the user the summary and report. **Do not push.** Wait for their go-ahead.
