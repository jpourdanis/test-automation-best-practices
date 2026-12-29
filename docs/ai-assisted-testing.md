[← Back to README](../README.md)

# AI-Assisted Test Automation

Project context files, vendored best-practices skills, explore-then-automate agents, and guardrails for AI-generated tests.

---

AI coding agents can speed up writing, refactoring and debugging tests, but only when they work from the same standards a senior engineer would. This repository gives agents that context explicitly (project instructions and a vendored best-practices skill) while keeping a human reviewer and the test suite as the final judges.

## 1. Project Context Files

| File          | Read by                                       | Purpose                                                                                                    |
| ------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `CLAUDE.md`   | Claude Code                                   | Architecture, commands, key config files and env vars, so the agent runs the right scripts in the monorepo |
| `AGENTS.md`   | Codex, Cursor and other AGENTS.md-aware tools | Shared, tool-agnostic agent instructions                                                                   |
| `LEAN-CTX.md` | lean-ctx MCP server                           | Context-compression tool rules, loaded on demand                                                           |

Keep these files short and factual, and update them in the same PR as the code they describe. Stale instructions are worse than none.

## 2. Skills — Packaged Best Practices

`.claude/skills/playwright-best-practices/` vendors the MIT-licensed [currents-dev/playwright-best-practices](https://github.com/currents-dev/playwright-best-practices-skill) skill. `SKILL.md` is a routing index: Claude Code reads its `description` to decide when the skill applies, then opens only the reference files relevant to the task (for example `core/locators.md` when fixing selectors or `debugging/flaky-tests.md` when chasing a flake).

```
.claude/skills/playwright-best-practices/
├── SKILL.md               # Entry point: activity → reference-file routing + validation loop
├── core/                  # Locators, assertions & waiting, POM, fixtures, config, tags
├── testing-patterns/      # API, visual, a11y, security, i18n, forms, ...
├── advanced/              # Auth, network mocking, clock mocking, multi-user
├── debugging/             # Flaky tests, console errors, trace viewer
├── infrastructure-ci-cd/  # GitHub Actions, sharding, coverage, reporting
└── ...                    # Architecture, frameworks, browser APIs
```

**Using it**

- **Automatically:** Claude Code loads the skill whenever you ask for Playwright work (writing tests, fixing flakes, reviewing config).
- **Explicitly:** `/playwright-best-practices analyze the existing e2e suite and suggest changes`
- **Check it's registered:** run `/skills` in Claude Code.

**Adding or updating skills**

- Create `.claude/skills/<name>/SKILL.md` with `name` and `description` frontmatter, then commit it so everyone who clones the repo gets the same skill.
- Vendor (copy) skills rather than symlinking them, so they work in fresh clones and in CI.
- To update a vendored skill, copy the new upstream version over it and review the diff like any other dependency bump.

## 3. Agents

The recommended loop for AI-assisted test work with Claude Code:

1. **Analyze:** ask the agent to audit the suite against the skill. Findings should cite `file:line` and the reference file they come from.
2. **Plan:** group the findings into small, independent PRs (for example flakiness → locators/POM → config/CI).
3. **Implement:** one PR at a time.
4. **Validate:** follow the skill's Test Validation Loop. Run `npx playwright test --reporter=list`, then `--repeat-each=5` on the changed tests, plus `npm run lint` and the unit tests.
5. **Review:** a human reviews the diff. CI gates (coverage, mutation testing, Allure flaky detection) have the final word.

### Project agents: explore, then automate

Two project subagents in `.claude/agents/` split the work so that **exploring the app and writing scripts never happen in the same agent**. Both work only against the local build at `http://localhost:3000` and never touch production.

| Agent                | What it does                                                                                                                                                                                                                                                                       | Preloaded skill             | Writes to                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------- |
| `exploratory-tester` | Designs risk-ranked positive, negative and edge cases from requirements, explores the app by real browser interaction through the Playwright MCP server (no scripts), checks a11y, passive security, performance, i18n and responsive layout, and writes an evidence-backed report | `exploratory-testing`       | `reports/exploratory/<date>-<topic>/` (gitignored) |
| `test-automator`     | Turns the report's "Automate" cases into Playwright tests that follow the repo's conventions (`baseFixtures`, `HomePage` POM, web-first assertions), runs them three times for flakiness, and runs lint and type checks                                                            | `playwright-best-practices` | `e2e/` only                                        |

Each agent preloads its skill through the `skills:` frontmatter field, so the playbook is in context from the start, and it opens the skill's reference files only when a step needs them.

**Prerequisites**

```bash
docker compose up -d web                              # web + api + mongo (not plain `up`, which also starts the test runner)
npx @playwright/mcp@0.0.86 install-browser chromium   # once, for the exploratory tester's browser
```

Approve the project's `playwright` MCP server (`.mcp.json`) when Claude Code prompts for it. It restricts the browser to `http://localhost:3000`.

**Example: from requirement to regression test**

1. **Explore** a feature against its requirements, from a `.feature` file, a doc, a Jira key or plain text:

   ```text
   > Use the exploratory-tester agent on e2e/features/home.feature
   > Use the exploratory-tester agent on PROJ-123, focusing on deleting colors
   > Use the exploratory-tester agent on "a user can add a color with a name of up to 30 characters"
   ```

   The agent returns a short summary (bugs as `B<n> · severity/priority · title`, residual risk, confidence) and the report path, for example `reports/exploratory/2026-12-05-home/report.md`. Its "Suggested follow-ups" list which cases are worth automating.

2. **Review** the report. Decide which cases to automate and which bugs to file. Nothing is automated or filed without your say-so.

3. **Automate** the cases you agreed to:

   ```text
   > Use the test-automator agent on reports/exploratory/2026-12-05-home/report.md
   > Use the test-automator agent on reports/exploratory/2026-12-05-home/report.md, cases P2, N1 and E3 only
   ```

   The agent adds tests in the right place (for example error paths in `error-handling.spec.ts`, simulated slow or failing responses in `network-mocking.spec.ts`, Gherkin scenarios in `e2e/features/`) and returns a table of case → test → status. A case that documents a known bug becomes a `test.fail()` test annotated with its `B<n>` ID, so the suite stays green until the fix lands and then flags the test to be updated.

4. **Review the diff and open a PR.** The automator leaves its changes uncommitted, and CI runs the full gate set (coverage, mutation testing, Allure flaky detection).

**What each agent won't do**

- `exploratory-tester` writes no scripts, injects no JavaScript and doesn't change tests, code or config. It may stop the local API and reseed to test failure paths, and it always restores the seed data at the end.
- `test-automator` doesn't explore the app, change application code, `playwright.config.ts`, CI or snapshots, or weaken an assertion to make a test pass. It doesn't commit, push or file issues.

## 4. Guardrails for AI-Generated Tests

- **Review every diff.** Treat agent output like a PR from a new team member.
- **Don't let "fixes" weaken tests.** Reject changes that loosen assertions, add `waitForTimeout`, raise timeouts or retries, or add `test.skip` to make CI green. The skill lists all of these as anti-patterns.
- **Never accept snapshot updates blindly.** Review visual diffs in the HTML report before running `--update-snapshots`.
- **Evidence before "done".** Require the agent to run the tests and show the output before it claims success.
- **Keep secrets out of prompts.** Never paste tokens, `.env` contents or other credentials into an agent session.
- **Let the gates catch hollow tests.** Mutation testing (Stryker) and the coverage thresholds catch tests that pass but assert nothing, a common failure mode of generated tests.

---

[← Back to README](../README.md) · Previous: [Mobile App & E2E Testing](./mobile-testing.md) · Next: [Architecture, OpenAPI & Project Structure](./architecture-and-api.md)
