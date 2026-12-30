# Agent Instructions — AI QA Factory Control Layer

<!-- lean-ctx -->

## lean-ctx

lean-ctx is active — the MCP tools replace native equivalents.
Full rules: LEAN-CTX.md (open on demand — do not auto-load).
<!-- /lean-ctx -->

## Progressive Disclosure Map

Load only the chapter or appendix needed for the current task. Never dump the full repo into context at once.

| Layer          | Location                                           | Load When                                                             |
| -------------- | -------------------------------------------------- | --------------------------------------------------------------------- |
| **Cover**      | `AGENTS.md` (this file), `CLAUDE.md`               | Start of any task — commands, topology, guardrails                    |
| **Connectors** | `.mcp.json`, `qa-factory/connectors.md`            | Connecting Playwright, GitHub, Jira, or Confluence MCP tools          |
| **Chapters**   | `.claude/agents/*.md`, `.claude/skills/*/`         | Executing a specific QA Factory station (explore, automate, triage)   |
| **Appendices** | `qa-factory/contexts/resolved-context.yml`         | Checking live API contract, POM locators, E2E suites, or `@jira:` map |
| **Ticket ctx** | `qa-factory/contexts/service-context.template.yml` | Scoping an active Confluence PRD + Jira ticket                        |
| **Memories**   | `qa-factory/memories/`                             | Before editing tests or challenging requirements — past lessons       |

## 4-Layer Testing Stack

| Layer                    | Engine                                         | Command                                             |
| ------------------------ | ---------------------------------------------- | --------------------------------------------------- |
| **1. Unit & Contract**   | Jest + RTL, Supertest, Stryker, Zod            | `npm run test:unit`, `npm run mutation:frontend`    |
| **2. Integration/API**   | Testcontainers, Playwright API, Schemathesis   | `npm run test:api`, `npm run test:api:schemathesis` |
| **3. Deterministic E2E** | Playwright (`e2e/`), Cucumber BDD, Allure      | `npm test`, `npm run test:bdd`, `npm run lint`      |
| **4. Agentic QA**        | Coding Agent + Playwright/GitHub/Atlassian MCP | `docker compose up -d web` + `.claude/agents/`      |

## Key QA Factory Commands

```bash
docker compose up -d web          # Start local stack (mongo + api + web on http://localhost:3000)
npm run qa:context                # Regenerate qa-factory/contexts/resolved-context.yml
npm run qa:context:check          # Fail if resolved-context.yml is stale (enforced in CI)
npm run lint                      # ESLint + Prettier check
npm test                          # Playwright E2E suite (excludes visual specs)
npm run test:bdd                  # Cucumber / playwright-bdd scenarios
```

## Non-Negotiable Guardrails

1. **Local build only (`http://localhost:3000`).** Never run agentic exploration, scripts, or `curl` against production.
2. **Keep E2E tests separate from app code.** Test agents write only under `e2e/` (or `reports/exploratory/`) so refactors cannot silently weaken assertions.
3. **Human-in-the-loop gates on external writes.** Autonomous reads via GitHub, Jira, and Confluence MCP are allowed; opening PRs, filing/closing Jira issues, or editing Confluence pages always requires explicit human sign-off. Never auto-merge.
4. **No silent self-healing.** Never weaken assertions, add `waitForTimeout`, raise retries, or silently skip broken tests to turn CI green. Document real product bugs with `test.fail()` + issue annotation and file a Jira draft for review.
5. **Synthetic data only.** Never fabricate API contracts, invent unverified selectors (mark `// TODO`), or use real customer PII or secrets.
6. **Evidence before "done".** New or changed Playwright specs must pass `--repeat-each=3`, `npm run lint`, and TypeScript checks before claiming completion.
7. **Sync context on app changes.** After changing `server/openapi.json`, `src/`, `packages/shared/`, `e2e/pages/HomePage.ts`, or `.mcp.json`, run `npm run qa:context` and commit the updated `resolved-context.yml`.
