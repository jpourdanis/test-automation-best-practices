# Test design

The output of this step is a **charter**: requirements, ranked by risk, each with cases that name the technique
used, the SFDIPOT areas covered and the oracle for every expected result.

## 1. Requirements and the ambiguity log

- Give each requirement an ID (`REQ-1`, …). For a `.feature` file, each Scenario (or Scenario Outline) is one
  requirement. Keep its `@jira` tag.
- Read the code that implements it (`src/`, `server/`), so you know real selectors, states and error paths.
- Every gap, contradiction or unstated rule goes in the **ambiguity log** as a question for the product owner.
  Examples: "What should happen when there are no colors?" or "Should the selection survive a reload?" Never
  assume an answer and test against it as if it were fact. Without an oracle, a deviation is an
  **observation**, not a bug.

## 2. Risk-based prioritisation

Score each requirement as **likelihood × impact**, each on a 1–3 scale:

- **Likelihood:** how complex the code is, whether it changed recently, how many external dependencies it has,
  and whether there are known weak spots (async state, network handling).
- **Impact:** how many users it affects, whether it's a core flow, data integrity, legal or accessibility
  exposure.

Test in descending score. You may defer requirements with a score of 1–2, but only explicitly, under "Not
tested and residual risk".

## 3. Techniques: pick per requirement and name it for every case

| Technique                | Use when                           | Color-app example                                                         |
| ------------------------ | ---------------------------------- | ------------------------------------------------------------------------- |
| Equivalence partitioning | Inputs or states fall into classes | Color list: empty / one / many. Hex: valid / invalid / missing            |
| Boundary value analysis  | Ordered ranges or limits           | Name length 0, 1, max, max+1. List of 0 and 1 items                       |
| Decision table           | Several conditions combine         | Delete active vs. inactive color × list left empty vs. not                |
| State transition         | Behaviour depends on history       | Loading → loaded → error → retry. Selected A → click B while A is pending |
| Pairwise                 | Many option combinations           | Language (EN/ES/EL) × viewport (375/768/1280) × color                     |
| Error guessing           | Known web failure modes            | See the list below                                                        |

**Error-guessing list** (check every requirement against it):

- races and out-of-order responses
- empty, huge or malformed data
- slow, failed or dropped network
- double submits and rapid repeats
- stale state after another client changes data
- reload and back navigation (there is no forward tool, so list forward navigation as ⛔ not tested)
- keyboard-only use
- untranslated or overflowing text
- zoom to 200% (no browser tool can zoom, so list it as ⛔ "Not tested — needs browser zoom" with a suggested
  spec)

## 3a. Negative cases on the real local system

There's no request mocking. Produce failures with the real stack, using the fixed commands in
`environment.md`:

| Failure                  | How                                                                 |
| ------------------------ | ------------------------------------------------------------------- |
| API down                 | Stop API, then interact (and load the page fresh), then Start API   |
| Empty data               | Delete every item through the app, then reload                      |
| Duplicates               | Add a name that already exists                                      |
| Invalid input            | Submit invalid values: empty, too long, bad hex, special characters |
| Concurrent change        | Change data in a second tab (`browser_tabs`), then act in the first |
| Rapid repeats            | Double-click, or repeat an action quickly                           |
| Reload and back          | `browser_navigate` to the same URL, or `browser_navigate_back`      |

Cases that would need **network simulation** (slow, out-of-order or malformed responses) can't be produced this
way. List them under "Not tested — needs network simulation", with a suggested Playwright spec using
`page.route()` (see `e2e/tests/network-mocking.spec.ts` and
`.claude/skills/playwright-best-practices/advanced/network-advanced.md`). Don't write scripts to get round this.

## 4. Coverage heuristic: SFDIPOT

For each requirement, mark the areas the cases cover. Any area left blank is either deliberately out of scope
or a gap.

- **S**tructure: components and the DOM it relies on
- **F**unction: what it does, both positive and negative
- **D**ata: inputs, outputs, persistence, boundaries
- **I**nterfaces: the API, the UI, the keyboard
- **P**latform: browser, viewport, locale
- **O**perations: real usage patterns, slow networks
- **T**ime: ordering, races, timeouts, reloads

## 5. Oracles

Every expected result names its source:

- `REQ` (the requirement text)
- `CODE` (what the implementation clearly intends)
- `STD` (a standard such as WCAG 2.2 AA or Core Web Vitals)
- `HICCUPPS`: consistency with History, Image, Comparable products, Claims, User expectations, Product,
  Purpose, Statutes

A case with no oracle is exploration. Record what happens, and file anything odd as an observation.

## 6. Charter format

```
REQ-1 Change background color (@jira:UI-456) · risk 3×3=9 · SFDIPOT: F D I T P
| ID    | Type     | Technique         | Steps                               | Expected (oracle)                         |
| R1-P1 | positive | EP               | Click Turquoise after Red           | text #1abc9c; bg turquoise in screenshot (REQ) |
| R1-N1 | negative | error guessing   | Stop API, click Red                 | alert shown, bg unchanged in screenshot (CODE) |
| R1-E1 | edge     | state transition | Click Red (slow) then Yellow        | Yellow wins: last click wins (HICCUPPS-U) |
```

Each requirement gets at least one positive, one negative and one edge case. Traceability is the `REQ-n → IDs`
mapping, and it carries through to the report.
