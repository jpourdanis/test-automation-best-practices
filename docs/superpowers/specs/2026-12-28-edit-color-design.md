# Edit a saved color (web): design

Status: awaiting approval.

## Intent
The web app can add and delete colors but not change them, although `PUT /api/colors/:name` exists.
Assumed purpose: a richer demo for the project's testing examples.

## Behavior
- Each color chip gets a pencil button between the name and the ×, labelled "Edit color: <name>".
- It opens the existing color picker, titled "Edit color", with the stored name and hex filled in and a **Save** button.
- Save sends the update, reloads the list and closes the dialog. If the edited color was selected, the background and
  "Current color" follow it. Otherwise the selection does not change.
- If name and hex are both unchanged, Save closes the dialog without a request.
- Cancel, ×, Escape and the backdrop change nothing.

## Rules
- Name and hex validation are the same as for adding. The duplicate check ignores the color being edited.
- The hex stays exactly as stored unless the user changes it (no drift through the picker's HSL conversion).
- Errors show inside the dialog, as for adding: 409 duplicate, 404 "no longer exists" (also reload the list),
  429, 5xx, network.
- New messages go in the shared locales in EN, ES and EL, never hardcoded.
- Renaming Red, Turquoise or Yellow drops its translated label, and the new name shows in every language.

## Not included
Mobile UI, API changes, write protection or demo reset, and the fixes in issue 369.

Note: `PUT` has no authentication or rate limit (issue 369, finding 2). This adds no new API access.

## Approaches
1. **Reuse the color picker in an edit mode (chosen).** Little new code, same validation and look. The component
   gains initial values and mode-dependent title and button text.
2. Separate edit dialog. Independent of the add flow, but duplicates the wheel, fields and validation.
3. Inline editing on the chip. Quick for renames, but has no room for the wheel and needs new validation UI.

## Testing
- Jest: edit mode of the picker, and the app's save and error paths.
- Playwright: rename, recolor, duplicate, cancel and unchanged save, on colors the test creates itself.
- Pact: add a consumer interaction for `PUT` (the web app starts using it).
- Accessibility: the pencil button and the edit dialog pass the existing axe checks.
- Visual: the chips change, so the home snapshots need updating.

## Constraints
- Changing `packages/shared` locales requires `npm run vendor:shared`, committing the tarball and
  `mobile/package-lock.json`.

## Left to the builder
Prop names, icon and styling of the pencil button, locale key names.
