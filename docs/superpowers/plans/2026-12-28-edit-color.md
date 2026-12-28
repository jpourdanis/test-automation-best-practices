# Edit Color Implementation Plan

**Goal:** edit a saved color's name or hex from the web app.
**Spec:** `docs/superpowers/specs/2026-12-28-edit-color-design.md` (approved)
**Architecture:** `ColorPicker` gains an optional `initial` color; `App` holds `editTarget` and calls `apiClient.updateColor`.
**Execution:** inline, test first.

## Global constraints

- No API changes. New strings in EN, ES, EL in `packages/shared/src/locales`, then `npm run vendor:shared`.

## Review focus

Untouched hex stays identical; case-only rename of itself; 404 after concurrent delete; editing the selected color;
double submit while saving.

## Task 1: picker edit mode

`ColorPicker` prop `initial?: { name: string; hex: string }`. Prefills fields, keeps `initial.hex` until the wheel,
slider or hex field changes, ignores `initial.name` in the duplicate check, shows edit title and Save.
Tests: `src/ColorPicker.test.tsx`.

## Task 2: app flow

Pencil button `aria-label="Edit color: <name>"` on each chip. Unchanged save sends nothing. 200 reloads the list and
follows the selection; 404 reloads and reports; 409, 429, 5xx and network errors show in the dialog.
Tests: `src/App.test.tsx`.

## Task 3: locales, E2E, contract

Shared locale keys, vendored tarball, `e2e/tests/color-management.spec.ts` cases, Pact `PUT` interaction, snapshots.
