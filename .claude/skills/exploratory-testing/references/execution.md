# Execution

## Session-based testing

Run the charter as one or more **sessions**, highest risk first. Each session uses this sheet. Keep it in your
working notes, and put the debrief in the report.

```
Session S1 · Mission: REQ-1 background color, focus on async/error paths · Areas: F D T · Time box: ~30 actions
Notes:   (what you did, what you saw, in order)
Debrief: (what was covered, what wasn't, bugs, new questions, confidence)
```

Follow the charter, and also follow anomalies. When something looks odd, spend a few extra probes on it before
going back. If an anomaly opens a new area, note it as a new charter item instead of letting the session drift.

## Judging a result

1. **Wait for a stable state before asserting.** Wait for the network to go idle and for animations and
   transitions to finish. For computed styles, read twice 300 ms apart and require equal values (harness:
   `session.waitForStable(selector, prop)`). _Lesson from 2026-11-28: a 0.4 s background transition caused
   false failures._
2. **Check the oracle before calling a failure.** Re-read the requirement or code that the expected value came
   from. If your expectation was wrong, record an **expectation error**, not a bug. _Lesson from 2026-11-28:
   expected white text on Red, but the code uses dark text on purpose, at 4.9:1 contrast._
3. Compare the actual result with the expected one, and record both.

## Reproduce before you report

- Reproduce every suspected bug **at least twice**, each time in a **fresh browser context**. In MCP mode, that
  means `browser_close`, then installing the guard again, then retrying. Record the frequency, e.g. `2/2` or
  `3/5`.
- Not reproducible (0/2): **don't** report it as a bug. Report it as **intermittent** with its rate, and record
  the conditions you tried.
- Cut the steps down to the shortest sequence that still fails.

## Classification

| Class                  | Needs                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| **Bug**                | An oracle, at least 2 reproductions, exact steps, evidence (screenshot + console/network excerpt) |
| **Intermittent**       | A reproduction rate and the conditions                                                            |
| **Observation**        | Something that looks wrong but has no clear oracle, or is low-confidence                          |
| **Expectation error**  | Your expected value was wrong. Note the corrected oracle                                          |
| **Blocked/Not tested** | The reason: read-only production, budget, out of scope, environment                               |

## Evidence

For every failure, capture:

- a screenshot (`shots/<case-id>.png`)
- the relevant console messages (`browser_console_messages`)
- the relevant network requests (`browser_network_requests`), including the status and timing of the call at
  fault

For a "pass", keep the actual value you saw, so the report shows what was observed and not only a ✅.

## Simulating failures (all environments, required on production)

Use routes that fulfil or abort in the browser and never touch the server:

- **500:** `page.route('**/api/colors/Red', r => r.fulfill({ status: 500, body: '{}' }))`
- **Slow response:** `r => new Promise(res => setTimeout(res, 1500)).then(() => r.continue())`. This is only
  allowed for `GET`s the guard permits.
- **Malformed data:** fulfil with a bad body
- **Network drop:** `r.abort('internetdisconnected')`
- **Empty list:** fulfil `GET /api/colors` with `[]`

In MCP mode, install these with `browser_run_code_unsafe`. The guard wraps them, so a `continue()` can still
never write to production.
