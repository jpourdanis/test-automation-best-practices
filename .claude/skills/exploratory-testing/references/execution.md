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

1. **Wait for a stable state before asserting.** Use `browser_wait_for` (for text to appear or disappear, or a
   short time) until the UI has settled, and let transitions finish (about 0.5 s) before reading a value from a
   snapshot or screenshot. _Lesson from 2026-11-28: a 0.4 s background transition caused false failures._
2. **Check the oracle before calling a failure.** Re-read the requirement or code that the expected value came
   from. If your expectation was wrong, record an **expectation error**, not a bug. _Lesson from 2026-11-28:
   expected white text on Red, but the code uses dark text on purpose, at 4.9:1 contrast._
3. Compare the actual result with the expected one, and record both.

## Reproduce before you report

- Reproduce every suspected bug **at least twice**, each time in a **fresh browser**: `browser_close`, then
  `browser_navigate` again. Restore any environment change between attempts (Start API, Reseed) so each attempt
  starts clean. Record the frequency, e.g. `2/2` or `3/5`.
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
| **Blocked/Not tested** | The reason: needs network simulation, budget, out of scope, environment                           |

## Evidence

For every failure, capture:

- a screenshot: pass `browser_take_screenshot` the full path from the repo root,
  `reports/exploratory/YYYY-MM-DD-<topic>/shots/<case-id>.png`, so it lands beside `report.md`
- the relevant console messages (`browser_console_messages`)
- the relevant network requests: list them with `browser_network_requests`, then open the call at fault with
  `browser_network_request` (by its index) for its status, headers and timing

For a "pass", keep the actual value you saw, so the report shows what was observed and not only a ✅.
