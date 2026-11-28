# Exploratory Tester Agent — Design

Status: draft, awaiting approval · Date: 2026-11-28

## Intent

A reusable Claude Code agent that takes a project's requirements, derives positive and negative test cases from
them, and uses those cases as a charter while exploring the live app in a real browser — following the plan, but
also chasing anything unexpected along the way, as a human exploratory tester would. The output is a report a
person reads and acts on.

## Goals

- Accept requirements as: a `.feature` file, a markdown/text doc, a Jira issue key, or free text in the prompt.
- Produce a charter: for each requirement, positive cases, negative cases, and edge/boundary cases, each with an
  id, steps and expected result.
- Explore the running app via browser control, executing the charter and recording unscripted observations.
- Write a report with per-case results, evidence (screenshots), bugs with repro steps and severity, and
  suggested follow-ups.
- End by offering two opt-in follow-ups: turn chosen cases into automated tests in `e2e/`, or file bugs in Jira.

## Non-goals

- Running in CI or on a schedule.
- Automatically writing tests or filing Jira issues without the user saying yes.
- Mobile app (`mobile/`) exploration.

## Anti-goals

- A report padded with false positives — every bug must have concrete repro steps and evidence, and anything the
  agent isn't sure about goes under "Observations", not "Bugs".
- Exploring anything other than the target app (no production, no third-party sites) or destructive actions
  against shared data.

## Approaches

| Option                                                   | Trade-off                                                                                     |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **A. Dedicated agent + Playwright MCP (chosen)**         | Real step-by-step exploration that reacts to what it sees; isolated context; one new dev dep. |
| B. Skill in the main conversation                        | Steerable mid-run, but long sessions flood the main context; user asked for an agent.        |
| C. Agent writing throwaway Playwright scripts per probe  | No new deps, reuses fixtures; clunky one-script-per-probe, slow to react to surprises.        |

Chosen: **A**, with C's approach as the agent's fallback when browser tools aren't available.

## Design

### Files

- `.claude/agents/exploratory-tester.md` — the agent definition (frontmatter: name, description, tools; body:
  workflow and rules below).
- `.mcp.json` — registers the Playwright MCP server: `npx @playwright/mcp@0.0.86 --headless --isolated`
  (exact version pinned).
- `CLAUDE.md` — a short "Exploratory testing agent" section on how to invoke it.

### Tools granted to the agent

Read, Grep, Glob, Bash, Write, the Playwright MCP browser tools, and Atlassian read tools (to read a Jira issue as
input). No Jira write tools and no Edit on `e2e/` — follow-ups are done by the main conversation after the user
agrees, because a subagent can't ask the user mid-run.

### Workflow (agent body)

1. **Gather requirements** from the input; if it's a Jira key, read the issue; if it's a feature file, treat each
   scenario/story as a requirement. Skim the relevant `src/` code to learn real selectors and behaviours.
2. **Write the charter** — a table per requirement: `ID | Type (positive/negative/edge) | Steps | Expected`.
   Negative cases cover invalid input, failed/slow API, missing data, wrong order of actions, rapid repeats.
3. **Prepare the environment** — target `BASE_URL` (default `http://localhost:3000`); if unreachable, start the
   stack with `docker compose up -d` and wait for it. Only ever navigate to the target origin.
4. **Explore** — execute each case in the browser, screenshot key states, and note anything unexpected (console
   errors, failed requests, layout breakage, a11y issues, inconsistent text/i18n). Follow a promising anomaly with
   a few extra probes before returning to the charter. Time-box: roughly 30 browser actions per requirement unless
   the prompt says otherwise.
5. **Report** to `reports/exploratory/YYYY-MM-DD-<topic>.md` (screenshots in a sibling folder). `reports/` is
   already gitignored, so reports stay local unless the user chooses to keep one.
6. **Return** a short summary to the caller: pass/fail counts, bugs found, report path, and the two opt-in
   follow-ups (automate cases X, Y / file bugs B1, B2).

### Report sections

Summary · Environment (URL, commit, browser) · Charter with results (✅/❌/⚠️ per case) · Bugs (title, severity,
repro steps, expected vs actual, evidence) · Observations (unscripted, uncertain) · Suggested follow-ups.

### Fallback

If the Playwright MCP tools aren't available, the agent writes small throwaway scripts with `require('playwright')`
under the report folder, runs them with `node`, and notes in the report that exploration was scripted.

## Left to the builder

- Verify the Playwright MCP server finds a browser in both local and cloud setups (it may need
  `--executable-path` in the cloud container); keep committed config portable.
- Exact wording of the agent prompt and the report template.
- Smoke-test the agent once against `e2e/features/home.feature` and include that sample run's summary in the
  hand-off.
