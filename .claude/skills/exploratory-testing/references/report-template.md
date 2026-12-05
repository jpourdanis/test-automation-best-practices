# Report template

Write the report to `reports/exploratory/YYYY-MM-DD-<topic>/report.md`, with screenshots in `shots/` alongside.
Fill in every section. If a section is empty, write "None" and say why.

```markdown
# Exploratory Test Report — <topic>

**Requirement source:** <file / Jira key / text> · **Date:** <date> · **Target:** http://localhost:3000 (local build)

## Summary

<N> cases: <pass> pass · <fail> fail · <obs> observation · <info> info · <not tested> not tested (these add up to N). <B> bugs (<S1..S4 counts>).
Top risks: <1–3 lines>.
**Confidence:** High | Medium | Low, because <coverage reached, reproduction rates, what's missing>.

## Environment

URL · commit · how the stack runs (Docker Compose / other) · browser and viewport · data at start

## Risk assessment

| REQ | Title | Likelihood | Impact | Score | Order |
| --- | ----- | ---------- | ------ | ----- | ----- |

## Charter and results

Per REQ: SFDIPOT areas, then
| ID | Type | Technique | Case | Expected (oracle) | Actual | Result |
| -- | ---- | --------- | ---- | ----------------- | ------ | ------ |
Result is one of ✅ pass · ❌ fail · ⚠️ observation · ℹ️ info · ⛔ not tested
Case IDs are unique across the whole report: prefix them with the requirement, e.g. `R1-P1`, `R2-N1`.

## Defects

### B<n> — <title> (S<1-4> / P<1-4>)

- **Requirement:** REQ-n · **Cases:** R<n>-<id>, … · **Frequency:** x/y · **Environment:** <browser, viewport, locale>
- **Preconditions:** …
- **Steps:** 1. … 2. …
- **Expected:** … (oracle: REQ | CODE | STD | HICCUPPS-x)
- **Actual:** …
- **Evidence:** shots/<id>.png · console: … · network: …
- **Likely cause:** <file:line, if known> · **Suggested test:** <spec and approach>

## Observations

## Expectation errors

## Quality dimensions

Accessibility · Security (passive) · Performance · i18n · Responsive · Health

## Ambiguity log

Questions for the product owner.

## Not tested and residual risk

| Area | Reason (e.g. needs network simulation, budget, out of scope) | Risk | How to cover |
| ---- | ------------------------------------------------------------ | ---- | ------------ |

## Environment changes made and restored

| When | Change (e.g. API stopped, 3 colors deleted) | Restored by | Verified |
| ---- | ------------------------------------------- | ----------- | -------- |

Data at end: <health-check output> → matches seed: yes/no

## Suggested follow-ups (opt-in)

1. Automate: <case IDs> → <spec file>
2. File in Jira: <bug IDs>, linked to <key>
```

When you name a spec for "How to cover" or "Automate", base it on the matching reference in
`.claude/skills/playwright-best-practices/`. Read only the one you need, and only to name the pattern. Don't
write the spec.

| Gap | Reference |
| --- | --- |
| Slow, failing or out-of-order responses | `advanced/network-advanced.md` |
| axe scans of states the a11y spec misses | `testing-patterns/accessibility.md` |
| XSS, injection, CSP and other security checks | `testing-patterns/security-testing.md` |
| Locale switching and translated text | `testing-patterns/i18n.md` |
| Viewports, devices and touch | `advanced/mobile-testing.md` |
| Intermittent findings | `debugging/flaky-tests.md` |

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
- [ ] Case IDs are unique across the report, and every bug lists the case IDs that found it.
- [ ] Every ✅ has a recorded actual value.
- [ ] Every requirement has positive, negative and edge cases, or a stated reason why not.
- [ ] "Not tested and residual risk" lists every case that needs network simulation, and every deferred
      requirement.
- [ ] **Only `http://localhost:3000` was visited.** Network evidence shows no other origin, and no other host was
      `curl`ed.
- [ ] **No generated scripts** were written or run: only browser interaction tools and the fixed environment
      commands.
- [ ] **The environment is restored:** the API is running, reseeded, and the health check equals the seed data.
- [ ] No secret values and no real personal data in the report.
- [ ] The confidence level matches the coverage and reproduction evidence.
