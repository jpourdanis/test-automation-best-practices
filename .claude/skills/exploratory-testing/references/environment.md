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
| Mark time    | `date -u +%Y-%m-%dT%H:%M:%SZ` — run just before Start stack, Start API or Reseed, and keep the output as `T` |
| Seed done    | `docker compose logs --since T api` — must contain `Database seeded with default colors` (only lines written after `T` count) |
| Headers      | `curl -sI http://localhost:3000` (response headers, for the passive security check) |

The seed data is Turquoise `#1abc9c`, Red `#e74c3c` and Yellow `#f1c40f`.

## Rules

- **Blocker:** if the health check fails, run "Start stack" once, then retry the health check every 5 s for up
  to 120 s. If it still fails, stop and report the blocker. Never switch to another URL.
- **Deliberate changes are allowed:** stopping or starting the API, and changing data through the app (adding,
  deleting, duplicates). Note each change in the report's "Environment changes" section as you make it.
- **Synthetic data only:** use names like `qa test <n>` (names allow only letters, numbers and spaces, so a
  hyphenated name would fail validation instead of testing creation). Never real personal data or credentials.
- **Wait for readiness after Start stack, Start API or Reseed:** the server accepts requests before it finishes
  reseeding (it deletes, then re-inserts the seed colors), so a health check alone can pass just before the data is
  wiped. Run "Mark time" just before the command. Ready means both: "Seed done" finds the seed line written after
  `T`, and the health check returns the seed data. Retry every 5 s for up to 120 s. If it's still not ready, stop
  and report a blocker. Use the same wait between reproduction attempts.
- **At the start of a run, when the stack is already up:** run "Mark time", run Reseed, then wait for readiness as
  above, but only if the data is already the seed data (next rule). That way a half-finished startup from before
  the run can't change data under you.
- **Start only from the seed data:** record the health-check output as "data at start". If it isn't exactly the
  seed data (for example someone added colors), **stop before any case and report it**, listing the colors found.
  Don't reseed: that would delete data you didn't create. The caller decides whether to reseed and run again.
- **End-of-run rule (always, even after a stop condition):** if the run passed the start check, run Start API,
  then "Mark time" and Reseed, then wait for readiness. The output must equal the seed data, which is what the run
  started from. Record the result in the report. If it can't be restored within 120 s, say so as the first line of
  your summary. If the run stopped at the start check, change nothing.
