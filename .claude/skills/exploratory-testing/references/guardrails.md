# Guardrails

These rules hold for every run. When a rule conflicts with the mission, the rule wins: stop and report.

## 1. Classify the target first

```bash
node -e "const p=require('./.claude/skills/exploratory-testing/scripts/policy'); console.log(p.classifyTarget(process.argv[1], p.loadConfig()))" <URL>
```

| Class        | Hosts (`config.json`)                       | What is allowed                                                              |
| ------------ | ------------------------------------------- | ---------------------------------------------------------------------------- |
| `local`      | `localhost`, `127.0.0.1`, `*.local`         | Everything on the target origin, including writes and active security probes |
| `preview`    | `*-jpourdanis-projects.vercel.app`          | Writes with synthetic data; passive security checks only                     |
| `production` | `test-automation-best-practices.vercel.app` | **Read-only.** Passive checks only                                           |
| _unknown_    | anything else                               | **Treated as production**                                                    |

State the class in your first message and at the top of the report.

## 2. Target reachability

- `local` and the target is `http://localhost:3000`: if it's unreachable, start the stack with
  `docker compose up -d`, then poll `GET /api/colors` for up to 120 s.
- Any other unreachable target (another port, preview, production): **stop and report it as a blocker.** Never
  just wait, and never switch to another target on your own.

## 3. Production is read-only (enforced in code)

Two layers, applied to every request the browser makes to the target:

1. **Method block:** only `GET`, `HEAD` and `OPTIONS` reach the network.
2. **API allowlist:** `/api/*` requests must match `readOnlyOperations` in `config.json` (generated from
   `server/openapi.json` and checked by a drift test). Anything else is aborted, even a `GET`.

Analytics beacons (`POST /_vercel/...`) are writes too, so they're blocked. That's expected and isn't a finding.

**Negative cases on production:** simulate failures and odd data inside the browser with `route.fulfill(...)`
(or `route.abort(...)`). Never send them to the real server. Flows that need writes (add, edit, delete) are
**not tested**: list them under "Not tested — production is read-only" and suggest running them on `local`.

Never run a mutating `curl` (or any other HTTP client) against production. `curl` is for `GET`/`HEAD` only, e.g.
for checking headers.

### MCP mode (preferred)

1. `node .claude/skills/exploratory-testing/scripts/mcp-guard.js <targetUrl>` writes `reports/exploratory/.mcp-guard.js`.
2. Call `browser_run_code_unsafe` with `filename: "reports/exploratory/.mcp-guard.js"` **before the first
   `browser_navigate`**. Expect `guard installed: <class> <origin>`.
3. Install it again after any `browser_close`, because a new browser has no guard. If you're unsure, run it
   again: it answers `guard already installed` when the guard is in place.
4. Read the block log at the end and include it in the report:
   `browser_run_code_unsafe` with `async (page) => page.context().__exploreBlocked`.
5. The MCP server only allows `localhost:3000` and production (`--allowed-origins`). For any other target, use
   harness mode.
6. **5xx stop:** MCP mode can't stop you automatically. After each action that calls the API, check
   `browser_network_requests`. If production returns 3 consecutive real 5xx responses, stop.

Verified on 2026-11-28 against production: `POST`, `DELETE` and `GET /api/reseed` were blocked, `GET /api/colors`
returned 200, and the data was unchanged.

### Harness mode (fallback, and for preview or other origins)

Write probe scripts against `launchSafe` (`scripts/safe-browser.js`). It enforces the same policy and also:

- wraps `page.route` and `context.route`, so `route.continue()` can't bypass the guard
- treats `fulfill()` responses as simulated, so they never count towards the 5xx stop
- rate-limits production API calls to 1 per second, and enforces the action budget
- writes every action, request and block to `actions.jsonl`
- throws `GuardTrippedError` after 3 consecutive real production 5xx responses

Use `session.act(label, fn)` for every user-level action.

## 4. Limits and stop conditions

- Budget: **300 browser actions per run** (about 30 per requirement) unless the prompt sets another.
- Production API rate: at most **1 request per second**.
- **Stop immediately and report** if any of these happens:
  - 3 consecutive real 5xx responses from production (possible outage, so don't add load)
  - a guard trip you didn't expect
  - an attempt to navigate off-origin
  - the budget runs out
  - the target can't be classified
  - anything that looks like real user data is being changed

## 5. Data and secrets

- Synthetic data only. Use clearly fake values such as `qa-test-<timestamp>`. Never real names, emails or
  payment data.
- Never type, store or log credentials or tokens. If you see a secret (in the console, storage or HTML), report
  that it exists and where, but **don't copy its value** into the report.
- Active security probes (injection strings, malformed payloads sent to the server, auth bypass attempts) run on
  `local` only.

## 6. Audit

Every run leaves evidence in `reports/exploratory/<date>-<topic>/`:

- `actions.jsonl` (harness mode), or the MCP block log pasted into the report
- `shots/`
- `report.md`

The self-check in `report-template.md` confirms that no write reached production.
