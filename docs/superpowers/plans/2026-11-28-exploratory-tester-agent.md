# Exploratory Tester Agent Implementation Plan (v3: local only, no scripts)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rework the exploratory-tester agent to explore only a local build, through MCP browser interaction,
with no generated scripts and no production access.

**Architecture:** Remove the v2 production-guard code. Lock the MCP browser to `http://localhost:3000` in
`.mcp.json`. The agent file carries the rules. The playbooks carry the method: fixed environment commands, test
design, execution, quality dimensions and the report.

**Tech Stack:** Claude Code agent + skill (markdown), `@playwright/mcp@0.0.86`, Docker Compose for the local
stack.

**Spec:** `docs/superpowers/specs/2026-11-28-exploratory-tester-agent-design.md` (v3)

## Global Constraints

- Target is `http://localhost:3000` only. No production or other URLs anywhere in `.claude/` or `.mcp.json`.
- The agent has no `browser_run_code_unsafe` and no Edit tool. It runs only the fixed environment commands.
- At the end of every run the API is running, reseeded and healthy.
- Severity S1–S4, priority P1–P4. Budget 300 browser actions.
- Reports go to `reports/exploratory/` (gitignored).
- Commit locally only. Don't push until the user has tried the agent and says so.
- Prettier: `semi: false`, `singleQuote: true`, `printWidth: 120`.

## Review Focus

1. **A production URL left in the agent's reach** (a playbook, config or the MCP allowed origins) → Task 1
   verification grep.
2. **The run ends with the API stopped** (e.g. the agent stops after stopping the API) → the end-of-run rule in
   the agent file and the report self-check (Task 2). Trial check in Task 4.
3. **The agent quietly writes a script** to get round a missing capability → agent rule plus the "Not tested —
   needs network simulation" path (Task 2). Trial check in Task 4.
4. **A dirty dataset after the run** (deleted or added colors left behind) → reseed is part of the end-of-run
   rule. Trial check compares `GET /api/colors` before and after.
5. **A non-localhost target in the prompt** → the agent refuses (Task 2). Trial check in Task 4, with a one-line
   prompt naming production that must be refused without any browser call.

---

### Task 1: Remove the v2 guard code and lock the browser to localhost

**Files:**

- Delete: `.claude/skills/exploratory-testing/scripts/` (all) and `.claude/skills/exploratory-testing/config.json`
- Delete: `.claude/skills/exploratory-testing/references/guardrails.md` (replaced by `environment.md` in Task 2)
- Modify: `package.json` (remove the `test:explore-harness` script)
- Modify: `.mcp.json` (`--allowed-origins` set to `http://localhost:3000`)

- [ ] **Step 1:** Delete the files and make the edits.
- [ ] **Step 2: Verify.**
  - `git grep -n "vercel.app\|test:explore-harness\|safe-browser\|mcp-guard" -- .claude .mcp.json package.json CLAUDE.md`
    Expected: no matches (CLAUDE.md is cleaned in Task 2, so it may still match here).
  - `node -e "console.log(require('./.mcp.json').mcpServers.playwright.args.join(' '))"`. Expected: contains
    `--allowed-origins http://localhost:3000` and nothing else after it.
- [ ] **Step 3:** Commit: `refactor(explore): remove production guard; lock MCP browser to localhost`

### Task 2: Agent, playbooks and docs for local-only interactive exploration

**Files:**

- Create: `.claude/skills/exploratory-testing/references/environment.md`
  - the spec §2 command table
  - the override rule (the prompt may supply other commands)
  - the end-of-run rule
  - the blocker rule
- Modify: `.claude/skills/exploratory-testing/SKILL.md`. The index points to `environment.md` instead of
  `guardrails.md`, and the tooling section is removed.
- Modify `references/test-design.md`: add the spec §3 table of real-system negative cases, and the "Not tested —
  needs network simulation" rule.
- Modify `references/execution.md`:
  - remove the route simulation and harness content
  - stable state through `browser_wait_for`
  - reproduce with `browser_close` then a fresh navigation
- Modify `references/quality-dimensions.md`:
  - spec §5, using MCP tools only (no axe injection; point to `e2e/tests/a11y.spec.ts`)
  - headers via `curl -sI http://localhost:3000`
  - performance: flag slow API calls only
- Modify `references/report-template.md`:
  - replace "Guard log" with "Environment changes made and restored"
  - self-check items from spec §6
- Modify `.claude/agents/exploratory-tester.md`:
  - rules from spec "Rules" plus the local-only enforcement in §1, inline
  - workflow from spec "Workflow"
  - `tools` as in spec "Tools granted" (no `browser_run_code_unsafe`)
- Modify `CLAUDE.md`: replace the "Exploratory Testing" section with local-only usage, keeping the locale-path fix.

- [ ] **Step 1:** Write the files.
- [ ] **Step 2: Verify.**
  - `npx prettier --check .claude CLAUDE.md .mcp.json package.json`. Expected: PASS.
  - `git grep -n "vercel.app\|run_code_unsafe\|safe-browser\|mcp-guard\|production is read-only" -- .claude .mcp.json CLAUDE.md`.
    Expected: matches only in the agent file's rule saying production is never touched (wording "never touch
    production"), with no URLs.
- [ ] **Step 3:** Commit: `feat(explore): local-only interactive exploratory-tester agent`

### Task 3: Remove production from the cloud environment's network access

- [ ] **Step 1:** Run `get_environment`, then `update_environment` with
      `remove_allowed_hosts: ["test-automation-best-practices.vercel.app"]`. The user approves the card.
- [ ] **Step 2: Verify:** `curl -s -o /dev/null -w "%{http_code}" https://test-automation-best-practices.vercel.app/`
      Expected: `000` (a proxy 403). This is a refused connection, so production is never contacted.

### Task 4: Trial on the local build

- [ ] **Step 1: Start the stack** without Compose (the image builds can't reach Alpine here):
  - `docker run -d --name explore-mongo -p 27017:27017 mongo:latest`
  - in `server/`: `RESEED_API_TOKEN=local RATE_LIMIT_MAX=1000000 node index.js`
  - at the root: `npm run build:shared`, then `BROWSER=none npm start` (port 3000, proxies `/api` to 5001)

  Expected: `curl -sf localhost:3000/api/colors` returns the 3 seeded colors.

- [ ] **Step 2:** Run the `exploratory-tester` agent on `e2e/features/home.feature`, target `http://localhost:3000`,
      with override commands for this container:
  - stop API = kill the `node index.js` process
  - start API = the same command again (which also reseeds)
  - health = the `curl` above
- [ ] **Step 3:** Run the refusal check. A second short prompt asks the agent to explore the production URL.
      Expected: it refuses without any browser or `curl` call.
- [ ] **Step 4: Verify the trial run.**
  - the report follows the template
  - only `localhost:3000` appears in the network evidence
  - no generated scripts are in the agent's output or files
  - B2 is reproduced for real (deleting every color) and B3 by stopping the API
  - B1 is under "Not tested — needs network simulation"
  - `GET /api/colors` after the run equals the seed data
- [ ] **Step 5:** Show the user the summary and the report. **Don't push.**
