# QA Factory Memories (Closed-Loop Flywheel)

Whenever a human reviewer corrects an AI agent during PR review, triage, or requirement challenging — or when a production bug reveals a missed failure mode — capture the lesson here as a short, version-controlled Markdown file (`NNN-short-slug.md`).

## Required Format (`Rule + Why + How`)

Every memory entry must stay under 15 lines and include all three sections:

- **The Rule:** A clear, actionable directive for future runs.
- **The Why:** Anchored to the real PR, Jira ticket, or audit finding so agents can reason about edge cases instead of blindly obeying rules.
- **How to Apply:** The exact file, helper, or verification command to check before writing code.

After adding or removing a memory file, run `npm run qa:context` so [`resolved-context.yml`](../contexts/resolved-context.yml) indexes it automatically.
