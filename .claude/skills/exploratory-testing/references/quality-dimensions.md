# Quality dimensions

Check these on each **distinct state** the charter reaches, such as loaded, error, dialog open and each locale.
Not just the first page. Use the MCP browser tools only, with no generated code.

## Accessibility (WCAG 2.2 AA)

- **Keyboard only** (`browser_press_key`: Tab, Shift+Tab, Enter, Space, Escape):
  - every control can be reached and works
  - the focus order is logical, with no keyboard trap
  - Escape closes dialogs, and focus goes back to the control that opened it
- **Visible focus:** take a screenshot with focus on each kind of control.
- **Names, roles and states** (`browser_snapshot`, which is the accessibility tree):
  - every control has an accessible name
  - buttons are buttons
  - `pressed`/`expanded`/`live` states match what's on screen
- **Contrast:** at least 4.5:1 for text, and 3:1 for large text (≥ 24 px, or ≥ 18.66 px bold) and for UI
  components. Take colours from the code (CSS, or `readableOn()` in `packages/shared/src/color/`) and compute the
  ratio. If the colours can't be pinned down, report it as an observation with a screenshot.
- **Automated rule scans** (axe): `e2e/tests/a11y.spec.ts` scans the loaded page and each locale with all rules,
  and the page after a color change for `color-contrast` only (other rules in that state are ⛔ not tested). It does **not** scan the open color picker, the delete dialog or error states. Mention
  the spec in the report, list automated scans of those other states as ⛔ not tested, and don't try to replicate
  axe yourself.

## Security (passive)

- **Headers:** the "Headers" command in `environment.md` (localhost only). Check for:
  - `Content-Security-Policy`
  - `Strict-Transport-Security` (expected to be absent on local HTTP, so note it as "verify on deploy")
  - `X-Content-Type-Options: nosniff`
  - frame protection
  - `Referrer-Policy`

  Note that the dev server and the production server may send different headers.

- **Console** (`browser_console_messages`): no tokens or keys printed, and no stack traces leaking internals.
- **Page:** no secrets in visible text or the snapshot. Report where you found one, but never its value. External
  links with `target=_blank` have `rel="noopener"` (visible in the snapshot or code).
- **Error messages** shown to users don't reveal internals (hostnames, database errors, stack traces).
- Input handling: try special characters, very long strings, and HTML-like text such as `<b>x</b>` in forms.
  Check they're rejected or shown as plain text, never rendered as markup.

## Performance (observational)

- `browser_network_requests` lists the calls (failed requests, duplicate calls for one action); open a call with
  `browser_network_request` (by its index) to read its timing, and flag any API call slower than 1 s.
- Visible jank, layout shifts, or a slow first render seen in screenshots.
- One slow reading is an observation, not a bug. Core Web Vitals scoring is left to the k6 and Lighthouse tooling.

## Internationalisation

- Switch to every supported locale (EN, ES, EL) with the language selector.
- Check static and **dynamic** text: error messages, the current-color label, dialogs.
- Look for untranslated strings and text that overflows or gets cut off.
- The page `lang` attribute isn't visible in snapshots and can't be read without running JS. Check that the code sets
  it on language change (`src/App.tsx`, `changeLanguage`), and report the runtime check as ⛔ not tested.

## Responsive

`browser_resize` to **375×700** (mobile), **768×1024** (tablet) and **1280×800** (desktop). For each, check:

- no horizontal scroll
- every control is reachable and at least 24×24 px
- nothing overlaps

## Health

On every happy path:

- no console errors
- no failed requests
- no uncaught exceptions

When the API is stopped on purpose, errors are expected. Record them as evidence, not as health failures.
