# Exploratory Tester Agent — Design

Status: draft v2, awaiting approval · Date: 2026-11-28

## Intent

A reusable Claude Code agent that takes a project's requirements, derives positive, negative and edge test cases
using recognised test-design techniques, and uses them as a charter while exploring the live app in a real browser.
It follows the plan and also chases anything unexpected, as a skilled exploratory tester would. The output is a
report that a person reads and acts on.

The agent must work to production-grade quality-engineering standards. It has to be safe to point at a live
system, rigorous in how it designs and runs tests, and honest in what it reports. Every claim needs evidence,
false positives are kept out, and anything not tested is stated as residual risk.

## Goals

- Accept requirements as a `.feature` file, a markdown/text doc, a Jira issue key, or free text.
- Classify the target environment and enforce safety guardrails technically, not only in the prompt.
- Prioritise testing by risk, and design cases with standard techniques, traced back to requirements.
- Explore in the browser using session-based test management, with disciplined oracles and reproduction.
- Cover the quality dimensions beyond "does it work": accessibility, passive security, performance, i18n and
  responsive layout.
- Produce a standardised report: defects with severity and priority, coverage, residual risk, confidence and
  evidence.
- Offer two opt-in follow-ups: turn chosen cases into tests in `e2e/`, or file bugs in Jira.

## Non-goals

- Running in CI or on a schedule.
- Writing tests or filing Jira issues without the user's yes.
- Mobile app (`mobile/`) exploration.
- Load or stress testing (the repo's k6 suite covers that).
- Active security testing on production (injection payloads, fuzzing, auth bypass attempts).

## Anti-goals

- **Any write to production data.** Production is strictly read-only (decided by the repo owner).
- A report padded with false positives, or a "pass" without evidence.
- Hiding what wasn't tested. Silence about coverage reads as "tested".
- Safety that depends only on the model following instructions.

## Approaches

| Option                                                  | Trade-off                                                                                     |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **A. Dedicated agent + Playwright MCP (chosen)**        | Real step-by-step exploration that reacts to what it sees; isolated context; one new dev dep. |
| B. Skill in the main conversation                       | Steerable mid-run, but long sessions flood the main context; the user asked for an agent.     |
| C. Agent writing throwaway Playwright scripts per probe | No new deps, reuses fixtures; clunky one-script-per-probe. Kept as the fallback mode.         |

Chosen: **A**, with C as a fallback mode. The structure (a short agent plus a skill of on-demand playbooks) was
my call: it keeps the agent prompt focused, and each playbook can be updated on its own.

A trial run on 2026-11-28 against production (`reports/exploratory/2026-11-28-home-background-color/`) used
fallback mode. It found 3 real bugs and taught two lessons that are now rules: wait for a stable UI state before
judging (a CSS transition caused false failures), and verify the oracle before calling a failure (an expected
value was wrong).

## Design

### Files

```
.claude/agents/exploratory-tester.md              # agent: workflow + non-negotiable guardrails (inline)
.claude/skills/exploratory-testing/
  SKILL.md                                        # index: when to load which playbook
  config.json                                     # environment classification (hosts → local/preview/production)
  references/guardrails.md                        # safety policy in full
  references/test-design.md                       # risk analysis, techniques, coverage heuristics, oracles
  references/execution.md                         # session-based testing, evidence, reproduction, classification
  references/quality-dimensions.md                # a11y, passive security, performance, i18n, responsive
  references/report-template.md                   # report + defect template, severity/priority scales
  scripts/safe-browser.js                         # fallback-mode harness with the guards enforced in code
  scripts/safe-browser.test.js                    # Jest tests for the guards
.mcp.json                                         # Playwright MCP (already added), plus --allowed-origins
CLAUDE.md                                         # usage section (already added; extended)
```

The **non-negotiable guardrails are written inline in the agent file**, so safety never depends on loading a
playbook. The playbooks carry the detail.

### 1. Safety guardrails

**Environment classification** (`config.json`, checked before any browser action):

- `local`: `localhost`, `127.0.0.1`, `*.local`
- `preview`: hosts matching the configured preview pattern (e.g. `*-jpourdanis-projects.vercel.app`)
- `production`: hosts listed explicitly (e.g. `test-automation-best-practices.vercel.app`)
- **Unknown host → treated as production** (fail-safe). The agent states the classification at the top of the
  run and in the report.

**Target reachability:** the agent starts the local stack (`docker compose up -d`) only when the target is
`local` and is the address that stack serves (`localhost:3000`). Otherwise an unreachable target is reported as a
blocker, and the agent never just waits. _(CodeRabbit finding 1.)_

**Production rules (read-only):**

- No request that changes state. Two layers, both enforced by the harness:
  1. **Method block:** abort any non-`GET`/`HEAD`/`OPTIONS` request to the target.
  2. **Endpoint allowlist:** API requests to the target are allowed only if they match a read-only operation listed
     in `config.json`. That list is generated from `server/openapi.json` (the `GET` operations), and the builder
     reviews it to confirm none of those operations change state. Anything not on the list is aborted, even if it is
     a `GET`. Static assets on the same origin are allowed.
- The agent never runs a mutating `curl`.
- Negative and edge cases that need failures or odd data are simulated with request interception inside the test
  browser. The real server is never touched.
- Flows that need writes (add/delete color) are **marked "not tested — production is read-only"** and listed as
  residual risk, with a suggestion to run them against `local` or `preview`.
- Rate limit: at most 1 request per second to the target from the harness. Default budget of 300 browser actions
  per run (about 30 per requirement), overridable in the prompt.
- **Stop conditions:** 3 consecutive real 5xx responses from production (possible outage, so stop to avoid adding
  load), a guard trip, a navigation to a disallowed origin, or a spent budget. The agent stops, records why, and
  reports.

**All environments:**

- Browsing stays on the target origin (MCP `--allowed-origins` plus a harness check).
- Synthetic data only: no real personal data, and no credentials typed or stored.
- Active security probes (injection strings, malformed payloads sent to the server) only on `local`.
- Audit log: every browser action and network request is written to `actions.jsonl` in the report folder.

**How it's enforced:**

- **Fallback mode:** `safe-browser.js` enforces the rules in code, and unit tests cover them.
- **MCP mode:** the builder verifies a technical mechanism for blocking mutating requests in Playwright MCP 0.0.86
  (e.g. an init/config route hook or a code-run tool). **If none exists, production runs use fallback mode.** The
  read-only rule must never rest on the prompt alone.

_(CodeRabbit finding 2 is covered by classification plus the fail-safe default.)_

### 2. Test design (`references/test-design.md`)

- **Risk-based prioritisation:** score each requirement by likelihood × impact (1–3 each). Test the highest
  first. Low-risk items can be deferred, but only explicitly.
- **Techniques** (pick per requirement, and name the one used for each case): equivalence partitioning, boundary
  value analysis, decision tables, state-transition, pairwise for option combinations, and error guessing (from a
  list of common web failure modes: races, empty or huge data, slow or failed network, double submits, stale
  state, reload/back navigation).
- **Coverage heuristic:** SFDIPOT (Structure, Function, Data, Interfaces, Platform, Operations, Time). The charter
  shows which areas each requirement touches.
- **Oracles:** each expected result names its source (the requirement, the code, a standard such as WCAG, or a
  consistency heuristic from HICCUPPS). With no oracle, a deviation is an observation, not a bug.
- **Traceability:** `REQ-n → case IDs → results`, kept in the report.
- **Ambiguity log:** gaps or contradictions in the requirements are listed as questions for the product owner,
  never silently assumed.

### 3. Execution discipline (`references/execution.md`)

- **Session-based:** each session has a charter (mission, areas, time box) and session notes, with a debrief
  written into the report.
- **Stable state before judging:** wait for network idle and for animations and transitions to finish (two equal
  reads of the computed value) before any assertion.
- **Verify the oracle before calling a failure:** re-read the requirement or code that the expected value came
  from. Expectation errors are reported as such.
- **Reproduce every bug at least twice** in a fresh browser context, and record the frequency (e.g. 2/2, 3/5).
  Anything that doesn't reproduce is filed as intermittent with its rate, never as a confirmed bug.
- **Classification:** Bug (reproduced, with oracle and evidence) · Observation (possible issue, oracle unclear) ·
  Expectation error · Blocked/Not tested (with the reason).
- **Evidence:** screenshot for every failure, console and network excerpt, and the exact steps.

### 4. Quality dimensions (`references/quality-dimensions.md`)

- **Accessibility:** axe-core (from `node_modules`, injected, so no external fetch) on each distinct state,
  keyboard-only operation, visible focus, accessible names, colour contrast (WCAG 2.2 AA).
- **Security (passive):** response headers (CSP, HSTS, X-Content-Type-Options, frame protection), mixed content,
  secrets or tokens in the console, source maps, storage or HTML, and error messages leaking internals.
- **Performance (observational):** LCP, CLS, INP and TTFB through `PerformanceObserver`, plus slow API responses.
  Reported against Core Web Vitals "good" thresholds, and not treated as load testing.
- **i18n:** every supported locale (EN/ES/EL), untranslated strings, text overflow, `lang` attribute.
- **Responsive:** mobile (375), tablet (768), desktop (1280). No horizontal scroll, and controls stay reachable.
- **Health:** console errors and failed requests on the happy paths.

### 5. Reporting (`references/report-template.md`)

The report is written to `reports/exploratory/YYYY-MM-DD-<topic>/report.md`, with `shots/` and `actions.jsonl`
alongside. That folder is gitignored.

Sections: Summary (counts, top risks, **confidence level** with reasons) · Environment (URL, classification,
commit, browser, data at start) · Risk assessment · Charter and results, with traceability · Defects ·
Observations · Expectation errors · Quality dimensions · Ambiguity log · **Not tested and residual risk** ·
Suggested follow-ups.

Each defect records: ID, title, severity, priority, frequency, environment, preconditions, steps, expected
(with its oracle source), actual, evidence, likely cause (if known), and the linked requirement.

- **Severity** (impact): S1 Critical (data loss, security, total outage) · S2 Major (core flow broken, no
  workaround) · S3 Moderate (broken with a workaround, or degraded) · S4 Minor (cosmetic).
- **Priority** (urgency) is set separately: P1–P4.

**Self-check before returning:** every Bug has an oracle, at least two reproductions, steps and evidence. Every
"pass" has a recorded observation. Not-tested items are listed. No production write happened (checked against
`actions.jsonl`). If any check fails, the agent fixes the report or downgrades the claim.

### Workflow (agent body)

1. Classify the environment and apply its guardrails. Check the target is reachable (see above).
2. Gather requirements (feature file, doc, Jira issue via read-only Atlassian tools, or text). Write the ambiguity
   log.
3. Do the risk assessment, then the charter (techniques, SFDIPOT areas, oracles, traceability).
4. Run sessions in risk order within the budget, following the execution discipline. Check quality dimensions
   per distinct state.
5. Reproduce and classify the findings.
6. Write the report and run the self-check.
7. Return a short summary to the caller: counts, top defects, confidence, report path, and the opt-in follow-ups.

### Tools granted to the agent

Read, Grep, Glob, Bash, Write, the Playwright MCP browser tools, and Atlassian **read** tools. It gets no Jira
write tools and no Edit on `e2e/`. The follow-ups are done by the main conversation after the user agrees,
because a subagent can't ask the user mid-run.

### Fallback mode

`safe-browser.js` gives the agent a guarded Playwright launch:

- uses the session's HTTPS proxy when one is set
- blocks mutating requests and enforces the allowed origin
- applies the rate limit and action budget
- writes to the audit log
- provides helpers for stable-state waits, axe injection and Web Vitals

The agent writes its probe scripts against this harness. The report states which mode was used.

## Left to the builder

- Verify the MCP-mode mechanism for blocking mutating requests (see "How it's enforced"). If there's none,
  production must use fallback mode.
- Exact `--allowed-origins` value in `.mcp.json` (local and production origins), and how per-run targets outside
  that list are handled. A suggestion: such targets use fallback mode, where the origin is set per run.
- Exact wording of the agent prompt and playbooks. They can be adapted from the sections above.
- Re-run the 2026-11-28 `home.feature` exploration with the finished agent and include its summary in the
  hand-off. The run must reproduce B1–B3 or explain why not.
