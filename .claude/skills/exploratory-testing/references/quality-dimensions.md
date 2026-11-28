# Quality dimensions

Check these on each **distinct state** the charter reaches, such as loaded, error, dialog open and each locale.
Not just the first page.

## Accessibility (WCAG 2.2 AA)

- **axe-core:** load it from `node_modules`, never a CDN, because the guard blocks off-origin requests. In
  harness mode use `session.runAxe()`. In MCP mode:
  `browser_run_code_unsafe` with
  `async (page) => { await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' }); return page.evaluate(() => axe.run(document, { resultTypes: ['violations'] }).then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))) }`.
- **Keyboard only:**
  - every control can be reached with Tab and works with Enter or Space
  - the focus order is logical, with no keyboard trap
  - Escape closes dialogs, and focus goes back to the control that opened it
- **Visible focus** on every interactive element.
- **Names and roles:** every control has an accessible name, buttons are buttons, and `aria-pressed`/`aria-live`
  are used correctly (check with `browser_snapshot`).
- **Contrast:** at least 4.5:1 for text, and 3:1 for large text (≥ 24 px, or ≥ 18.66 px bold) and for UI
  components.

## Security (passive only, active probes on `local` only)

- **Response headers** (`curl -sI <url>` is allowed, because it's a read):
  - `Content-Security-Policy`
  - `Strict-Transport-Security`
  - `X-Content-Type-Options: nosniff`
  - frame protection (`X-Frame-Options` or CSP `frame-ancestors`)
  - `Referrer-Policy`
- Mixed content: no `http:` subresources on an `https:` page.
- Secrets: look for tokens or keys in the console, `localStorage`/`sessionStorage`, the HTML or public source
  maps. Report where you found one, but **never** its value.
- Error messages: they shouldn't leak stack traces, internal hostnames or database errors.
- External links with `target=_blank` have `rel="noopener"`.

## Performance (observational, not load testing)

Measure after the page settles (harness `session.webVitals()`, or read `PerformanceObserver` entries with
`browser_evaluate`). Compare against Core Web Vitals "good" thresholds:

| Metric | Good     |
| ------ | -------- |
| LCP    | ≤ 2.5 s  |
| CLS    | ≤ 0.1    |
| INP    | ≤ 200 ms |
| TTFB   | ≤ 0.8 s  |

Also note any API call slower than 1 s (`browser_network_requests`). Report a single measurement as a single
sample. One slow reading is an observation, not a bug.

## Internationalisation

- Switch to every supported locale (EN, ES, EL). Look for untranslated strings, text that overflows or gets cut
  off, and a correct `<html lang>`.
- Dynamic text (error messages, the current-color label) is translated too, not only static labels.

## Responsive

Check three viewports: **375×700** (mobile), **768×1024** (tablet) and **1280×800** (desktop).

- no horizontal scroll
- every control is reachable and at least 24×24 px (WCAG 2.5.8)
- nothing overlaps

## Health

On every happy path:

- no console errors
- no failed requests, except the ones the guard blocked, which are expected
- no uncaught exceptions
