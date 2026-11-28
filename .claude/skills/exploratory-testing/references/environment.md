# Local environment

The only target is the **local build at `http://localhost:3000`**. Production and any other URL are never
visited, read or `curl`ed. The MCP browser enforces this: `.mcp.json` allows only `http://localhost:3000`.

## Fixed commands

Run these exactly as written. Don't write your own scripts. The caller may give replacements in the prompt, e.g.
when the stack runs outside Docker. If so, use those instead.

| Purpose      | Default command (Docker Compose)                             |
| ------------ | ------------------------------------------------------------ |
| Start stack  | `docker compose up -d`                                       |
| Health check | `curl -sf http://localhost:3000/api/colors`                  |
| Stop API     | `docker compose stop api`                                    |
| Start API    | `docker compose start api`                                   |
| Reseed       | `docker compose restart api` (the server reseeds on startup) |

The seed data is Turquoise `#1abc9c`, Red `#e74c3c` and Yellow `#f1c40f`. Record the health-check output as
"data at start".

## Rules

- **Blocker:** if the health check fails, run "Start stack" once, then retry the health check every 5 s for up
  to 120 s. If it still fails, stop and report the blocker. Never switch to another URL.
- **Deliberate changes are allowed:** stopping or starting the API, and changing data through the app (adding,
  deleting, duplicates). Note each change in the report's "Environment changes" section as you make it.
- **Synthetic data only:** use names like `qa-test-<n>`. Never real personal data or credentials.
- **End-of-run rule (always, even after a stop condition):** run Start API, then Reseed, then the health check.
  The output must equal the seed data. Record the result in the report. If it can't be restored, say so as the
  first line of your summary.
