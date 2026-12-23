# AI QA Factory — MCP Connectors

This project connects its AI QA agents to the delivery stack through [`.mcp.json`](../.mcp.json) using the Model Context Protocol (MCP). No secrets or tokens are ever stored in git.

## Connector Mesh

| Server       | Transport | Endpoint / Package                                           | Stack Role                                                            | Auth Mechanism                             |
| ------------ | --------- | ------------------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------ |
| `playwright` | `stdio`   | `@playwright/mcp@0.0.86` (locked to `http://localhost:3000`) | Live DOM accessibility tree, exploratory sessions, bug reproduction   | Local process (no credentials)             |
| `github`     | `http`    | `https://api.githubcopilot.com/mcp/`                         | Code diffs, PRs, Issues, GitHub Actions CI run logs & failure history | Fine-grained PAT via `${GITHUB_MCP_PAT}`   |
| `atlassian`  | `http`    | `https://mcp.atlassian.com/v2/mcp` (Atlassian Rovo MCP v2)   | **Confluence** (requirements / PRDs) & **Jira** (bug tracking / ACs)  | Browser OAuth 2.1 (per-user RBAC enforced) |

## Setup & Authentication

### 1. Playwright MCP (Local Execution)

Install the Playwright MCP Chromium binary once locally:

```bash
docker compose up -d web
npx @playwright/mcp@0.0.86 install-browser chromium
```

The server is restricted to `--allowed-origins http://localhost:3000`. Never point agents at production.

### 2. GitHub MCP (Git, PRs & GitHub Actions CI)

1. Create a **fine-grained Personal Access Token** scoped only to `jpourdanis/test-automation-best-practices` with minimum permissions:
   - **Read-only (recommended default):** `Contents: Read`, `Issues: Read`, `Pull requests: Read`, `Actions: Read`.
   - **Draft PR creation (Phase 3):** upgrade `Contents` and `Pull requests` to `Read and write` only when ready for agent-authored draft PRs.
2. Export it in your shell (never commit it to `.env` or `.mcp.json`):

   ```bash
   export GITHUB_MCP_PAT="github_pat_..."
   ```

3. `.mcp.json` sets `X-MCP-Toolsets: repos,issues,pull_requests,actions` to limit loaded tool schemas and avoid context bloat. To enforce strict read-only mode at the server level, change the URL to `https://api.githubcopilot.com/mcp/x/all/readonly` or add `"X-MCP-Readonly": "true"`.

> **Alternative (OAuth / GitHub Enterprise Server):** Run the official Docker image `ghcr.io/github/github-mcp-server` locally with `GITHUB_READ_ONLY=1` if you prefer browser OAuth or target GHES.

### 3. Atlassian MCP (Jira + Confluence)

1. Approve the `atlassian` server from `.mcp.json` when your MCP client prompts.
2. Run `/mcp` inside Claude Code (or your MCP client's connector menu) and complete the **OAuth 2.1** sign-in with your Atlassian Cloud account.
3. Each engineer authenticates with their own Atlassian permissions — Jira project access and Confluence space access are enforced server-side.
4. Set `JIRA_BASE_URL` so Allure `@jira:` tags in [`playwright.config.ts`](../playwright.config.ts) resolve to your real Jira instance:
   - **GitHub Actions CI:** add a repository variable `JIRA_BASE_URL` (for example `https://your-company.atlassian.net`) — [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) maps `vars.JIRA_BASE_URL` into the job environment automatically.
   - **Local runs:** export it in your shell before running Playwright (e.g., `export JIRA_BASE_URL="https://your-company.atlassian.net"`), since `playwright.config.ts` does not auto-load `.env`.

> **Alternative (Jira / Confluence Server & Data Center):** Atlassian's hosted `/v2/mcp` endpoint supports Atlassian Cloud only. For Server/Data Center, replace the `atlassian` entry in your local override with the self-hosted `ghcr.io/sooperset/mcp-atlassian` Docker container using personal access tokens.

## Human-in-the-Loop Governance Matrix

Every connector follows a strict **autonomous reads, gated writes** policy:

| Connector    | Autonomous (Read)                                                   | Human Gate Required (Write)                                         | Prohibited                                     |
| ------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| `playwright` | Navigate `localhost:3000`, snapshot a11y tree, read console/network | Local stack restart / reseed (always restored at end of run)        | Visiting production or external origins        |
| `github`     | Read diffs, PRs, issues, OpenAPI specs, GitHub Actions failure logs | Opening draft PRs, posting review/triage comments                   | Merging PRs, pushing to `main`, deleting files |
| `atlassian`  | Read Confluence PRDs/pages, search & read Jira issues via JQL       | Filing Jira bugs, posting RCA/gap comments, updating Confluence ACs | Auto-closing/deleting Jira issues silently     |
