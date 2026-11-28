# Report template

Write the report to `reports/exploratory/YYYY-MM-DD-<topic>/report.md`, with `shots/` alongside (and
`actions.jsonl` in harness mode). Fill in every section. If a section is empty, write "None" and say why.

```markdown
# Exploratory Test Report — <topic>

**Requirement source:** <file / Jira key / text> · **Date:** <date> · **Mode:** MCP | harness

## Summary

<N> cases: <pass> pass · <fail> fail · <info> info · <not tested> not tested. <B> bugs (<S1..S4 counts>).
Top risks: <1–3 lines>.
**Confidence:** High | Medium | Low, because <coverage reached, reproduction rates, what's missing>.

## Environment

URL · **classification: local | preview | production** · commit · browser and viewport · data at start ·
guard: installed (MCP) or harness

## Risk assessment

| REQ | Title | Likelihood | Impact | Score | Order |

## Charter and results

Per REQ: SFDIPOT areas, then
| ID | Type | Technique | Case | Expected (oracle) | Actual | Result |
Result is one of ✅ pass · ❌ fail · ⚠️ observation · ℹ️ info · ⛔ not tested

## Defects

### B<n> — <title> (S<1-4> / P<1-4>)

- **Requirement:** REQ-n · **Frequency:** x/y · **Environment:** <class, browser, viewport, locale>
- **Preconditions:** …
- **Steps:** 1. … 2. …
- **Expected:** … (oracle: REQ | CODE | STD | HICCUPPS-x)
- **Actual:** …
- **Evidence:** shots/<id>.png · console: … · network: …
- **Likely cause:** <file:line, if known> · **Suggested test:** <spec and approach>

## Observations

## Expectation errors

## Quality dimensions

Accessibility · Security (passive) · Performance (values vs thresholds) · i18n · Responsive · Health

## Ambiguity log

Questions for the product owner.

## Not tested and residual risk

| Area | Reason (e.g. production is read-only, budget, out of scope) | Risk | How to cover |

## Guard log

Blocked requests (method path → reason), and confirmation that no write reached the target.

## Suggested follow-ups (opt-in)

1. Automate: <case IDs> → <spec file>
2. File in Jira: <bug IDs>, linked to <key>
```

## Scales

**Severity** (impact on users):

- **S1 Critical:** data loss or corruption, a security vulnerability, a total outage
- **S2 Major:** a core flow is broken with no workaround, or an accessibility blocker
- **S3 Moderate:** broken with a workaround, degraded behaviour, a misleading state
- **S4 Minor:** cosmetic, wording, polish

**Priority** (urgency to fix, which you set separately):

- **P1:** fix now
- **P2:** next release
- **P3:** planned
- **P4:** when convenient

## Self-check (run before returning, and fix or downgrade anything that fails)

- [ ] Every **Bug** has an oracle, at least 2 reproductions, exact steps and evidence. If not, downgrade it.
- [ ] Every ✅ has a recorded actual value.
- [ ] Every requirement has positive, negative and edge cases, or a stated reason why not.
- [ ] "Not tested and residual risk" lists every write flow skipped on production, and every deferred
      requirement.
- [ ] **No write reached the target on production.** Check the MCP block log or `actions.jsonl`. No mutating
      request appears as reaching the network, and no data changed: compare `GET /api/colors` before and after.
- [ ] No secret values, no real personal data, and no off-origin requests in the report.
- [ ] The confidence level matches the coverage and reproduction evidence.
