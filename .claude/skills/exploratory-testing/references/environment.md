# Local environment

The only target is the **local build at `http://localhost:3000`**. Production and any other URL are never
visited, read or `curl`ed. How that is enforced:

- **Your rules** (the agent file): refuse any other target, use `curl` only against `localhost`.
- **Browser filter** (`.mcp.json`, `--allowed-origins http://localhost:3000`): blocks other origins in normal
  requests. It is a guard rail, not a security boundary — Playwright MCP documents that it does not cover
  redirects. The app has no external redirects; if you ever see a navigation leave `localhost`, stop and report it.
- **Network egress** (hard boundary where configured): in this repo's cloud environment the production host is
  not reachable at all. On a developer machine there is no such block, so the two layers above apply.

## Fixed commands

Run these exactly as written. Don't write your own scripts. The caller may give replacements in the prompt, e.g.
when the stack runs outside Docker. If so, use those instead.

| Purpose      | Default command (Docker Compose)                                                                                |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Start stack  | `docker compose up -d web` (starts web, api, mongo — not the `playwright` test runner, which would change data) |
| Health check | `curl -sf http://localhost:3000/api/colors`                                                                     |
| Stop API     | `docker compose stop api`                                                                                       |
| Start API    | `docker compose start api`                                                                                      |
| Reseed       | `docker compose restart api` (the server reseeds on startup)                                                    |
| Seed done    | `docker compose logs --no-log-prefix api` — the last `Database seeded with default colors` line must come after the last `Connected to MongoDB` line (that marks the latest API start) |
| Headers      | `curl -sI http://localhost:3000` (response headers, for the passive security check) |

The seed data is Turquoise `#1abc9c`, Red `#e74c3c` and Yellow `#f1c40f`. Record the health-check output as
"data at start".

## Rules

- **Blocker:** if the health check fails, run "Start stack" once, then retry the health check every 5 s for up
  to 120 s. If it still fails, stop and report the blocker. Never switch to another URL.
- **Deliberate changes are allowed:** stopping or starting the API, and changing data through the app (adding,
  deleting, duplicates). Note each change in the report's "Environment changes" section as you make it.
- **Synthetic data only:** use names like `qa test <n>` (names allow only letters, numbers and spaces, so a
  hyphenated name would fail validation instead of testing creation). Never real personal data or credentials.
- **Wait for readiness after Start stack, Start API or Reseed:** the server accepts requests before it finishes
  reseeding (it deletes, then re-inserts the seed colors), so a health check alone can pass just before the data is
  wiped. Ready means both: "Seed done" shows the seed line after the latest `Connected to MongoDB` line (this also
  works when the API was already running before Start stack), and the
  health check returns the seed data. Retry every 5 s for up to 120 s. Only then record "data at start" or run
  cases, and use the same wait between reproduction attempts.
- **End-of-run rule (always, even after a stop condition):** run Start API, then Reseed, then wait for readiness
  as above. The output must equal the seed data. Record the result in the report. If it can't be restored within
  120 s, say so as the first line of your summary.
