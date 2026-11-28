# Exploratory Tester Agent — Design

Status: draft v3, awaiting approval · Date: 2026-11-28

## Intent

A reusable Claude Code agent that takes a project's requirements, derives positive, negative and edge test cases
using recognised test-design techniques, and uses them as a charter while exploring a **local build** of the app
in a real browser. It explores the way a skilled human tester does: it clicks, types and reads the page, follows
anomalies, and reports only what the evidence supports. The output is a report that a person reads and acts on.

## Rules (set by the repo owner)

1. **Local build only.** The agent never touches production: no browsing, no reads, no `curl`.
2. **No complex scripts.** The agent drives the browser through the Playwright MCP tools (navigate, click,
   type, snapshot, screenshot, console and network logs). It doesn't write or run generated code.
3. **It may change the local environment on purpose:** stop and start the API, change local data through the
   app, and reseed. It must always leave the stack running and reseeded at the end.

## Goals

- Accept requirements as a `.feature` file, a markdown/text doc, a Jira issue key, or free text.
- Prioritise testing by risk, and design cases with standard techniques, traced back to requirements.
- Explore in the browser using session-based test management, with disciplined oracles and reproduction.
- Cover the quality dimensions: accessibility, passive security, performance, i18n, responsive layout and
  console/network health.
- Produce a standard report: defects with severity and priority, coverage, residual risk, confidence and
  evidence.
- Offer two opt-in follow-ups: turn chosen cases into tests in `e2e/`, or file bugs in Jira.

## Non-goals

- Any non-local target (production, preview or staging).
- Running in CI or on a schedule.
- Writing tests or filing Jira issues without the user's yes.
- Mobile app (`mobile/`) exploration, or load testing (k6 covers that).

## Anti-goals

- Touching production in any way.
- Exploration through generated scripts instead of real interaction.
- A report padded with false positives, a "pass" without evidence, or silence about what wasn't tested.
- Leaving the local stack stopped or with test data in it.

## Approaches

| Option                                           | Trade-off                                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| **A. Dedicated agent + Playwright MCP (chosen)** | Real step-by-step exploration that reacts to what it sees; isolated context.              |
| B. Skill in the main conversation                | Steerable mid-run, but long sessions flood the main context; the user asked for an agent. |
| C. Agent writing Playwright scripts per probe    | **Rejected:** the user doesn't want the agent generating scripts.                         |

**Changed from v2:** v2 explored production behind a code-enforced read-only guard, using generated guard code,
a scripted harness and an API allowlist. The repo owner rejected that approach. v3 removes all of it.
Production safety now comes from the browser being unable to reach anything except the local app.

## Design

### Files

```
.claude/agents/exploratory-tester.md            # agent: rules inline + workflow
.claude/skills/exploratory-testing/
  SKILL.md                                      # index: when to load which playbook
  references/environment.md                     # local stack: start, health check, stop/start API, reseed
  references/test-design.md                     # risk analysis, techniques, SFDIPOT, oracles
  references/execution.md                       # sessions, stable state, reproduction, classification
  references/quality-dimensions.md              # a11y, passive security, performance, i18n, responsive
  references/report-template.md                 # report + defect template, scales, self-check
.mcp.json                                       # Playwright MCP, --allowed-origins http://localhost:3000 only
CLAUDE.md                                       # usage section
```

### 1. Local-only enforcement (configuration, not scripts)

- `.mcp.json` starts the Playwright MCP server with `--allowed-origins http://localhost:3000`, which blocks other
  origins in normal requests. Playwright MCP documents this as a guard rail, not a security boundary (it does not
  cover redirects); the app has no external redirects, and the agent stops if a navigation leaves `localhost`.
- The agent refuses any target that isn't `http://localhost:3000` and says why. It doesn't fall back to another
  URL.
- The agent's `tools` list leaves out `browser_run_code_unsafe` and has no network tools.
- **Hard boundary:** the cloud environment for this repo no longer allows the production host (network egress
  block). On a developer machine there is no egress block; the agent rules and the browser filter apply.
- The playbooks contain no production URLs.

### 2. Local environment control (`references/environment.md`)

These are fixed, documented commands. The agent runs them as given and doesn't write new scripts.

| Purpose      | Default command (Docker Compose)                             |
| ------------ | ------------------------------------------------------------ |
| Start stack  | `docker compose up -d web`                                   |
| Health check | `curl -sf http://localhost:3000/api/colors`                  |
| Stop API     | `docker compose stop api`                                    |
| Start API    | `docker compose start api`                                   |
| Reseed       | `docker compose restart api` (the server reseeds on startup) |

- If the stack isn't reachable and can't be started, that's a blocker. Report it and stop.
- The caller can override the commands in the prompt, e.g. when the stack runs outside Docker.
- **End-of-run rule:** start the API if it's stopped, reseed, run the health check, and record the result in the
  report.

### 3. Test design (`references/test-design.md`)

- Requirement IDs and an ambiguity log (questions, never assumptions).
- Risk = likelihood × impact (1–3 each). Test in descending order, and defer only explicitly.
- Name a technique for each case: equivalence partitioning, boundary values, decision tables, state transition,
  pairwise, and error guessing against a list of common web failure modes.
- SFDIPOT coverage for each requirement.
- Every expected result names its oracle (REQ, CODE, STD or HICCUPPS).
- Each requirement gets at least one positive, one negative and one edge case.

**Negative cases use the real local system:**

| Failure           | How                                         |
| ----------------- | ------------------------------------------- |
| API down          | Stop the API, interact, then start it again |
| Empty data        | Delete every item through the app           |
| Duplicates        | Add an existing name                        |
| Invalid input     | Submit invalid values in the forms          |
| Concurrent change | Change data in a second tab                 |
| Rapid repeats     | Double-click, or repeat quickly             |
| Reload and back   | Reload, or use back and forward             |

Cases that would need network simulation (slow or out-of-order responses) are listed as "Not tested — needs
network simulation", with a suggested Playwright spec.

### 4. Execution (`references/execution.md`)

- Session sheets (mission, areas, time box, notes, debrief). Default budget: 300 browser actions per run.
- Wait for a stable state before judging: wait for the text or element with `browser_wait_for`, and wait for
  transitions to finish before reading a value.
- Check the oracle before calling a failure.
- Reproduce every bug at least twice in a fresh browser (`browser_close`, then navigate again), with the
  frequency recorded.
- Classification: bug, intermittent, observation, expectation error, blocked/not tested.
- Evidence: a screenshot, plus console and network excerpts, for each failure.

### 5. Quality dimensions (`references/quality-dimensions.md`)

All checked with the standard MCP tools, without generated code:

- **Accessibility:**
  - keyboard-only operation (`browser_press_key`)
  - visible focus (screenshots)
  - names and roles (`browser_snapshot`, the accessibility tree)
  - contrast, judged from screenshots against WCAG 2.2 AA (4.5:1 text, 3:1 large text and UI). Exact values
    come from the code's colours, and borderline cases are reported as observations.
  - Automated axe scans stay in `e2e/tests/a11y.spec.ts`. The report points to it.
- **Security (passive):**
  - response headers, via `curl -sI http://localhost:3000`
  - mixed content and console errors
  - secrets visible in the page or console (location only, never the value)
  - error messages that leak internals
- **Performance (observational):** slow API calls from `browser_network_requests` (> 1 s), and visible jank.
  Core Web Vitals scoring is left to the existing k6 and Lighthouse tooling.
- **i18n:** every locale (EN, ES, EL), including dynamic text such as error messages.
- **Responsive:** 375, 768 and 1280 px, via `browser_resize`.
- **Health:** console errors and failed requests on the happy paths.

### 6. Reporting (`references/report-template.md`)

Written to `reports/exploratory/YYYY-MM-DD-<topic>/report.md` with `shots/` alongside (gitignored). Sections:

- Summary, with a confidence level
- Environment: local URL, commit, browser, data at start and end
- Risk assessment
- Charter and results, with traceability
- Defects
- Observations
- Expectation errors
- Quality dimensions
- Ambiguity log
- Not tested and residual risk
- Environment changes made and restored
- Suggested follow-ups

Each defect records: severity S1–S4, priority P1–P4, frequency, steps, expected (with its oracle), actual,
evidence, likely cause, linked requirement.

**Self-check before returning:**

- every bug has an oracle, at least two reproductions and evidence
- every pass has an observed value
- gaps are listed
- only `localhost:3000` was visited
- the stack is running and reseeded

### Workflow (agent body)

1. Confirm the target is `http://localhost:3000`, or refuse. Start the stack if needed and run the health check.
2. Read the requirements and the code that implements them. Assign requirement IDs and start the ambiguity log.
3. Do the risk assessment, then the charter.
4. Run the sessions in risk order, including the quality dimensions.
5. Reproduce and classify the findings.
6. Restore the environment (API running, reseeded, healthy).
7. Write the report and run the self-check.
8. Return a summary to the caller in under 25 lines.

### Tools granted to the agent

- `Read`, `Grep`, `Glob`
- `Bash`, for the fixed environment commands and `curl` against `localhost` only
- `Write`, for the report only
- Playwright MCP interaction tools, except `browser_run_code_unsafe`
- Atlassian read tools

It gets no Edit tool, so it can't change the repo.

## Left to the builder

- Remove the v2 artefacts from the branch: the harness, the guard, the policy, their tests, `config.json` and the
  `test:explore-harness` script.
- Running the trial in this cloud container: Docker image builds can't reach Alpine mirrors here, so the trial
  runs the stack without Compose (MongoDB in Docker, the API with `node`, the frontend with `npm start`) and
  passes the matching stop, start and reseed commands in the prompt.
- Re-run `home.feature` on the local build. The run should reproduce B2 (empty list) for real by deleting every
  color, and B3 (error plus loading) by stopping the API. B1 (race) is expected under "Not tested — needs
  network simulation".
