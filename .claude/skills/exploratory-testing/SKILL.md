---
name: exploratory-testing
description: Playbooks for requirement-driven exploratory testing of the local build of the web app (http://localhost:3000 only), used by the exploratory-tester agent. Covers the local environment commands, risk-based test design (positive, negative and edge cases), session-based execution through browser interaction, quality dimensions (a11y, passive security, performance, i18n, responsive) and the standard report. Use when exploring the app against requirements, or when asked to run exploratory tests.
---

# Exploratory testing

Explore by interacting with the app (navigate, click, type, read snapshots, screenshots and console/network
logs), the way a human tester does. Don't write or run generated scripts.

Load the reference for the step you are on. Don't load them all at once.

| Step                                        | Load                               |
| ------------------------------------------- | ---------------------------------- |
| Before any browser action, and at the end   | `references/environment.md`        |
| Turning requirements into a charter         | `references/test-design.md`        |
| Running sessions, judging results, bugs     | `references/execution.md`          |
| Checking a11y, security, performance, i18n  | `references/quality-dimensions.md` |
| Writing the report and the final self-check | `references/report-template.md`    |
