---
name: exploratory-testing
description: Playbooks and guarded tooling for requirement-driven exploratory testing of the web app, used by the exploratory-tester agent. Covers environment classification and the production read-only guard, risk-based test design (positive, negative and edge cases), session-based execution, quality dimensions (a11y, passive security, performance, i18n, responsive) and the standard report. Use when exploring the live app against requirements, or when asked to run exploratory tests.
---

# Exploratory testing

Load the reference for the step you are on. Don't load them all at once.

| Step                                        | Load                                           |
| ------------------------------------------- | ---------------------------------------------- |
| Before **any** browser action               | `references/guardrails.md` (always, every run) |
| Turning requirements into a charter         | `references/test-design.md`                    |
| Running sessions, judging results, bugs     | `references/execution.md`                      |
| Checking a11y, security, performance, i18n  | `references/quality-dimensions.md`             |
| Writing the report and the final self-check | `references/report-template.md`                |

## Tooling (in `scripts/`)

| File              | Use                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `config.json`     | Host → environment rules, the production read-only API allowlist, limits                             |
| `mcp-guard.js`    | `node .claude/skills/exploratory-testing/scripts/mcp-guard.js <url>` writes the MCP-mode guard file  |
| `safe-browser.js` | `launchSafe({ baseUrl, outDir })` for harness mode (scripted probes with the guard enforced in code) |
| `policy.js`       | `classifyTarget(url, loadConfig())` tells you the environment                                        |

Guard tests: `npm run test:explore-harness`. A failing guard test means **no production run** until it's fixed.
