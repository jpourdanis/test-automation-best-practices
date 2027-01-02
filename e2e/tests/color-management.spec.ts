import type { Page, Route } from '@playwright/test'
import { test, expect } from '../baseFixtures'
import { elTranslations, esTranslations } from '@color-app/shared'

const INITIAL_COLORS = [
  { name: 'Turquoise', hex: '#1abc9c' },
  { name: 'Red', hex: '#e74c3c' },
  { name: 'Yellow', hex: '#f1c40f' }
]

/**
 * Mock the GET /api/colors list endpoint with the given array.
 * Any prior route registration for the same pattern is overridden per Playwright's last-match rule.
 */
async function mockColorList(page: Page, colors = INITIAL_COLORS) {
  await page.route('**/api/colors', async (route: Route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(colors) })
    } else {
      await route.continue()
    }
  })
}

/**
 * Test Suite: Color Management (Add & Delete)
 *
 * Uses Playwright route mocking to exercise the full add/delete UI flow
 * without mutating a real database.
 */
test.describe('Color Management — Add & Delete', () => {
  test.beforeEach(async ({ page }) => {
    await mockColorList(page)
  })

  // ── chips & active state ─────────────────────────────────────────────────

  test('shows a chip for each color with a swatch, name, and edit button', async ({ homePage, page }) => {
    await homePage.goto()

    for (const color of INITIAL_COLORS) {
      await expect(page.getByRole('button', { name: `Change background to ${color.name}`, exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: `Edit color: ${color.name}`, exact: true })).toBeVisible()
    }
  })

  test('first color chip is active on load (aria-pressed=true)', async ({ homePage, page }) => {
    await homePage.goto()
    const firstBtn = page.getByRole('button', { name: 'Change background to Turquoise', exact: true })
    await expect(firstBtn).toHaveAttribute('aria-pressed', 'true')
  })

  test('clicking a chip makes it active', async ({ homePage, page }) => {
    await page.route('**/api/colors/Red', async (route: Route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ name: 'Red', hex: '#e74c3c' })
      })
    })
    await homePage.goto()

    await homePage.clickColorButton('Red')

    await expect(page.getByRole('button', { name: 'Change background to Red', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await expect(homePage.header).toHaveCSS('background-color', 'rgb(231, 76, 60)')
  })

  test('clicking a chip ignores colors whose name only contains the label', async ({ homePage, page }) => {
    await mockColorList(page, [
      { name: 'Dark Red', hex: '#8b0000' },
      { name: 'Red Velvet', hex: '#990012' },
      { name: 'Red', hex: '#e74c3c' }
    ])
    await page.route('**/api/colors/Red', (route) => route.fulfill({ json: { name: 'Red', hex: '#e74c3c' } }))
    await homePage.goto()

    await homePage.clickColorButton('Red')
    await expect(homePage.currentColorText).toContainText('#e74c3c')
  })

  // ── add color picker ─────────────────────────────────────────────────────

  test('clicking "+ Add color" opens the picker modal', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.openColorPicker()

    await expect(homePage.picker.card).toBeVisible()
    await expect(page.locator('.wheel-canvas')).toBeVisible()
    await expect(homePage.picker.nameInput).toBeVisible()
  })

  test('Cancel button closes the picker', async ({ homePage }) => {
    await homePage.goto()
    await homePage.openColorPicker()
    await homePage.picker.cancelBtn.click()
    await expect(homePage.picker.card).not.toBeVisible()
  })

  test('close (×) button closes the picker', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.openColorPicker()
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(homePage.picker.card).not.toBeVisible()
  })

  test('clicking the backdrop closes the picker', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.openColorPicker()
    // Click in the backdrop area (outside the card) using the backdrop element directly
    await page.locator('.picker-backdrop').click({ position: { x: 5, y: 5 } })
    await expect(homePage.picker.card).not.toBeVisible()
  })

  // ── add color: success ───────────────────────────────────────────────────

  test('successfully adds a new color and shows its chip', async ({ homePage, page }) => {
    const OCEAN = { name: 'Ocean', hex: '#0077be' }
    const updatedList = [...INITIAL_COLORS, OCEAN]

    let getCallCount = 0
    await page.route('**/api/colors', async (route: Route) => {
      const method = route.request().method()
      if (method === 'POST') {
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(OCEAN) })
      } else {
        getCallCount++
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(getCallCount === 1 ? INITIAL_COLORS : updatedList)
        })
      }
    })

    await homePage.goto()
    await homePage.openColorPicker()
    await homePage.picker.nameInput.fill('Ocean')
    await homePage.picker.submitBtn.click()

    await expect(homePage.picker.card).not.toBeVisible()
    await expect(page.getByRole('button', { name: 'Change background to Ocean', exact: true })).toBeVisible()
    // background should switch to the new color
    await expect(homePage.header).toHaveCSS('background-color', 'rgb(0, 119, 190)')
  })

  // ── add color: validation errors ─────────────────────────────────────────

  test('shows client-side "Name is required" when submitting empty name', async ({ homePage }) => {
    await homePage.goto()
    await homePage.openColorPicker()
    await homePage.picker.submitBtn.click()
    await expect(homePage.picker.card.getByText('Name is required')).toBeVisible()
  })

  test('shows client-side validation error for invalid name chars', async ({ homePage }) => {
    await homePage.goto()
    await homePage.openColorPicker()
    await homePage.picker.nameInput.fill('!!!invalid')
    await homePage.picker.submitBtn.click()
    await expect(homePage.picker.card.getByText('Letters, numbers and spaces only')).toBeVisible()
  })

  // ── add color: server errors ─────────────────────────────────────────────

  test('shows 409 duplicate error from server inside the picker', async ({ homePage, page }) => {
    await page.route('**/api/colors', async (route: Route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 409,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Color "Unique" already exists' })
        })
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(INITIAL_COLORS) })
      }
    })

    await homePage.goto()
    await homePage.openColorPicker()
    await homePage.picker.nameInput.fill('Unique')
    await homePage.picker.submitBtn.click()

    await expect(homePage.picker.card.getByRole('alert')).toContainText('Color "Unique" already exists')
    // picker stays open so the user can correct the name
    await expect(homePage.picker.card).toBeVisible()
  })

  test('shows server-error message on 500 inside the picker', async ({ homePage, page }) => {
    await page.route('**/api/colors', async (route: Route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({}) })
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(INITIAL_COLORS) })
      }
    })

    await homePage.goto()
    await homePage.openColorPicker()
    await homePage.picker.nameInput.fill('Unique')
    await homePage.picker.submitBtn.click()

    await expect(homePage.picker.card.getByRole('alert')).toContainText('Server error. Please try again.')
  })

  // ── edit color ───────────────────────────────────────────────────────────

  test('renames a color and keeps its hex', async ({ homePage, page }) => {
    const renamed = { name: 'Crimson', hex: '#e74c3c' }
    let saved = false
    let sent: unknown
    await page.route('**/api/colors', async (route: Route) => {
      const list = saved ? INITIAL_COLORS.map((c) => (c.name === 'Red' ? renamed : c)) : INITIAL_COLORS
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(list) })
    })
    await page.route('**/api/colors/Red', async (route: Route) => {
      sent = route.request().postDataJSON()
      saved = true
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(renamed) })
    })

    await homePage.goto()
    await homePage.clickEditChip('Red')
    await expect(homePage.picker.hexInput).toHaveValue('#e74c3c')
    await homePage.picker.nameInput.fill('Crimson')
    await homePage.picker.saveBtn.click()

    await expect(homePage.picker.card).not.toBeVisible()
    await expect(page.getByRole('button', { name: 'Change background to Crimson', exact: true })).toBeVisible()
    expect(sent).toEqual(renamed)
  })

  test('rejects renaming to another existing name', async ({ homePage }) => {
    await homePage.goto()
    await homePage.clickEditChip('Red')
    await homePage.picker.nameInput.fill('Yellow')
    await homePage.picker.saveBtn.click()
    await expect(homePage.picker.card.getByText('"Yellow" already exists')).toBeVisible()
  })

  test('cancelling an edit changes nothing', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.clickEditChip('Red')
    await homePage.picker.nameInput.fill('Crimson')
    await homePage.picker.cancelBtn.click()

    await expect(homePage.picker.card).not.toBeVisible()
    await expect(page.getByRole('button', { name: 'Change background to Red', exact: true })).toBeVisible()
  })

  test('cancelling a delete returns to the edit dialog with the draft', async ({ homePage }) => {
    await homePage.goto()
    await homePage.clickEditChip('Red')
    await homePage.picker.nameInput.fill('Crimson')
    const deleteBtn = homePage.page.getByRole('button', { name: 'Delete color', exact: true })
    await deleteBtn.click()
    await homePage.confirmDialog.cancelBtn.click()

    await expect(homePage.confirmDialog.card).not.toBeVisible()
    await expect(homePage.picker.card).toBeVisible()
    await expect(homePage.picker.nameInput).toHaveValue('Crimson')
    // Keyboard users return to where they were.
    await expect(deleteBtn).toBeFocused()
  })

  test('a network failure while deleting is reported in the chosen language', async ({ homePage, page }) => {
    await page.route('**/api/colors/Red', (route: Route) => route.abort())
    await homePage.goto()
    await page.locator('.language-selector select').selectOption('es')
    await page.locator('.chip-edit').nth(1).click()
    await page.locator('.picker-delete').click()
    await page.locator('.confirm-card .btn-danger').click()

    await expect(page.locator('.confirm-card').getByRole('alert')).toContainText(esTranslations.errors.deleteNetwork)
  })

  for (const size of [
    { width: 375, height: 667 },
    { width: 667, height: 375 }
  ]) {
    test(`edit dialog shows its buttons without scrolling at ${size.width}x${size.height}`, async ({
      homePage,
      page
    }) => {
      await page.setViewportSize(size)
      await homePage.goto()
      await homePage.clickEditChip('Red')

      for (const name of ['Delete color', 'Cancel', 'Save']) {
        await expect(page.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 })
      }
    })
  }

  // ── delete color ─────────────────────────────────────────────────────────

  test('Delete color in the edit dialog opens confirm dialog with color name', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.openDeleteConfirm('Red')

    await expect(homePage.confirmDialog.card).toBeVisible()
    await expect(page.getByText('Delete color?')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete', exact: true })).toBeVisible()
    await expect(homePage.confirmDialog.cancelBtn).toBeVisible()
  })

  test('cancel in confirm dialog closes it without deleting', async ({ homePage }) => {
    await homePage.goto()
    await homePage.openDeleteConfirm('Red')
    await homePage.confirmDialog.cancelBtn.click()

    await expect(homePage.confirmDialog.card).not.toBeVisible()
    await expect(homePage.redBtn).toBeVisible()
  })

  test('Escape key closes the confirm dialog', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.openDeleteConfirm('Red')
    await page.keyboard.press('Escape')
    await expect(homePage.confirmDialog.card).not.toBeVisible()
  })

  test('pressing Enter while focused on Cancel closes confirm dialog without deleting', async ({ homePage, page }) => {
    let deleteCallCount = 0
    await page.route('**/api/colors/Red', async (route: Route) => {
      if (route.request().method() === 'DELETE') {
        deleteCallCount++
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'deleted' })
        })
      } else {
        await route.continue()
      }
    })

    await test.step('Arrange: open confirm dialog and verify safe initial focus on Cancel', async () => {
      await homePage.goto()
      await homePage.openDeleteConfirm('Red')
      await expect(homePage.confirmDialog.card).toBeVisible()
      await expect(homePage.confirmDialog.cancelBtn).toBeFocused()
    })

    await test.step('Act: press Enter while Cancel is focused', async () => {
      await page.keyboard.press('Enter')
    })

    await test.step('Assert: dialog closes, no DELETE is sent, and Red remains visible', async () => {
      await expect(homePage.confirmDialog.card).not.toBeVisible()
      expect(deleteCallCount).toBe(0)
      await expect(homePage.redBtn).toBeVisible()
    })
  })

  test('pressing Enter while focused on Delete confirms deletion once', async ({ homePage, page }) => {
    const remaining = [INITIAL_COLORS[0], INITIAL_COLORS[2]]
    let deleteCallCount = 0

    await page.route('**/api/colors/Red', async (route: Route) => {
      if (route.request().method() === 'DELETE') {
        deleteCallCount++
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'deleted' })
        })
      } else {
        await route.continue()
      }
    })

    let getCallCount = 0
    await page.route('**/api/colors', async (route: Route) => {
      getCallCount++
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(getCallCount === 1 ? INITIAL_COLORS : remaining)
      })
    })

    await test.step('Arrange: open confirm dialog and move focus to Delete', async () => {
      await homePage.goto()
      await homePage.openDeleteConfirm('Red')
      await expect(homePage.confirmDialog.card).toBeVisible()
      await homePage.confirmDialog.deleteBtn.focus()
      await expect(homePage.confirmDialog.deleteBtn).toBeFocused()
    })

    await test.step('Act: press Enter on Delete button', async () => {
      await page.keyboard.press('Enter')
    })

    await test.step('Assert: dialog closes, DELETE runs exactly once, and Red chip is removed', async () => {
      await expect(homePage.confirmDialog.card).not.toBeVisible()
      expect(deleteCallCount).toBe(1)
      await expect(page.getByRole('button', { name: 'Change background to Red', exact: true })).not.toBeVisible()
    })
  })

  test('successful delete removes the chip', async ({ homePage, page }) => {
    const remaining = [INITIAL_COLORS[0], INITIAL_COLORS[2]]

    await page.route('**/api/colors/Red', async (route: Route) => {
      if (route.request().method() === 'DELETE') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'deleted' })
        })
      } else {
        await route.continue()
      }
    })
    // After delete, GET /api/colors returns two colors
    let callCount = 0
    await page.route('**/api/colors', async (route: Route) => {
      callCount++
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(callCount === 1 ? INITIAL_COLORS : remaining)
      })
    })

    await homePage.goto()
    await homePage.deleteColor('Red')

    await expect(homePage.confirmDialog.card).not.toBeVisible()
    await expect(page.getByRole('button', { name: 'Change background to Red', exact: true })).not.toBeVisible()
    await expect(homePage.turquoiseBtn).toBeVisible()
    await expect(homePage.yellowBtn).toBeVisible()
  })

  test('deleting the active color switches background to the first remaining', async ({ homePage, page }) => {
    const remaining = [INITIAL_COLORS[1], INITIAL_COLORS[2]] // Red, Yellow

    await page.route('**/api/colors/Turquoise', async (route: Route) => {
      if (route.request().method() === 'DELETE') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'deleted' })
        })
      } else {
        await route.continue()
      }
    })
    let callCount = 0
    await page.route('**/api/colors', async (route: Route) => {
      callCount++
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(callCount === 1 ? INITIAL_COLORS : remaining)
      })
    })

    await homePage.goto()
    // Turquoise is active by default
    await expect(homePage.header).toHaveCSS('background-color', 'rgb(26, 188, 156)')

    await homePage.deleteColor('Turquoise')

    // Background switches to Red (first remaining)
    await expect(homePage.header).toHaveCSS('background-color', 'rgb(231, 76, 60)')
  })

  test('delete API error shows alert banner', async ({ homePage, page }) => {
    await page.route('**/api/colors/Red', async (route: Route) => {
      if (route.request().method() === 'DELETE') {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'DB error' })
        })
      } else {
        await route.continue()
      }
    })

    await homePage.goto()
    await homePage.openDeleteConfirm('Red')
    await homePage.confirmDialog.deleteBtn.click()

    await expect(page.getByRole('alert')).toContainText('Server error. Please try again.')
  })

  test('a long color name keeps its edit button on a phone screen', async ({ homePage, page }) => {
    const name = 'W'.repeat(24)
    await page.route('**/api/colors', (route: Route) => route.fulfill({ json: [{ name, hex: '#123456' }] }))
    await page.setViewportSize({ width: 375, height: 667 })

    await homePage.goto()

    await expect(page.getByRole('button', { name: `Edit color: ${name}` })).toBeInViewport({ ratio: 1 })
  })

  // ── translated errors ────────────────────────────────────────────────────

  for (const [code, locale] of [
    ['es', esTranslations],
    ['el', elTranslations]
  ] as const) {
    test(`error messages follow the language (${code})`, async ({ homePage, page }) => {
      await page.route('**/api/colors/Yellow', (route: Route) => route.fulfill({ status: 500, json: {} }))
      await page.route('**/api/colors/Red', (route: Route) => route.fulfill({ status: 500, json: { error: 'x' } }))
      await homePage.goto()
      await homePage.yellowBtn.click()
      const banner = page.locator('.App-header .error-message')
      await expect(banner).toHaveText('Failed to load color: Yellow')

      // The message already on screen is translated too, color name included.
      await page.locator('.language-selector select').selectOption(code)
      await expect(banner).toHaveText(locale.errors.loadColor.replace('{{name}}', locale.colors.yellow))

      await page.locator('.chip-edit').nth(1).click()
      await page.locator('.picker-delete').click()
      await page.locator('.confirm-card .btn-danger').click()
      await expect(page.locator('.confirm-card').getByRole('alert')).toContainText(locale.errors.server)
    })

    test(`a failed list load is reported in the language (${code})`, async ({ homePage, page }) => {
      await page.route('**/api/colors', (route: Route) => route.fulfill({ status: 500, json: {} }))
      await homePage.goto()
      await page.locator('.language-selector select').selectOption(code)
      await expect(page.locator('.App-header .error-message')).toContainText(locale.errors.loadColors)
      await expect(page.getByRole('button', { name: locale.retry, exact: true })).toBeVisible()
    })
  }

  // ── keyboard focus ───────────────────────────────────────────────────────

  const focusIsIn = (page: Page, selector: string) =>
    page.evaluate((s) => !!document.activeElement?.closest(s), selector)

  for (const opener of ['+ Add color', 'Edit color: Red']) {
    test(`focus stays in the dialog opened with "${opener}" and returns to it`, async ({ homePage, page }) => {
      await homePage.goto()
      const button = page.getByRole('button', { name: opener, exact: true })
      await button.focus()
      await page.keyboard.press('Enter')
      await expect.poll(() => focusIsIn(page, '.picker-card')).toBe(true)

      for (const key of ['Tab', 'Shift+Tab']) {
        for (let i = 0; i < 10; i++) {
          await page.keyboard.press(key)
          expect(await focusIsIn(page, '.picker-card')).toBe(true)
        }
      }

      await page.keyboard.press('Escape')
      await expect(button).toBeFocused()
    })
  }

  test('focus stays in the delete confirmation', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.openDeleteConfirm('Red')
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab')
      expect(await focusIsIn(page, '.confirm-card')).toBe(true)
    }
  })
})
