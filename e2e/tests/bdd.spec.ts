/* no test cases */
// playwright-bdd requires the first step argument to be an object pattern (fixtures), so `{}` is intentional.

import { createBdd } from 'playwright-bdd'
import type { Page } from '@playwright/test'
import { test, expect } from '../baseFixtures'
import { HomePage } from '../pages/HomePage'

/**
 * BDD Step Definitions
 *
 * This file contains the Given, When, Then step definitions for Cucumber/Gherkin
 * style testing. It uses `playwright-bdd` to map feature file steps to
 * Playwright actions.
 *
 * Step definitions are designed to be reusable across different feature files
 * and abstract the underlying Page Object Model (POM) interactions.
 */
const { Given, When, Then } = createBdd(test)

let homePage: HomePage

/**
 * Given Step: Navigation
 * Ensures the user is on the home page before proceeding with the scenario.
 */
Given('I am on the home page', async ({ page }) => {
  homePage = new HomePage(page)
  await homePage.goto()
})

/**
 * When Step: Interaction
 * Simulates a user clicking a color button.
 */
When('I click the {string} color button', async ({}, color: string) => {
  await homePage.clickColorButton(color)
})

/**
 * Then Step: UI Verification (Text)
 * Asserts that the current color text displayed matches the expected hex code.
 */
Then('the active color text should be {string}', async ({}, hex: string) => {
  await expect(homePage.currentColorText).toContainText(hex)
})

/**
 * Then Step: UI Verification (Style)
 * Asserts that the background color of the header actually changes in the DOM.
 */
Then('the background color should be {string}', async ({}, rgb: string) => {
  await expect(homePage.header).toHaveCSS('background-color', rgb)
})

// ---------------------------------------------------------------------------
// API Error Handling steps (error-handling.feature)
// ---------------------------------------------------------------------------

/**
 * Given Step: Route mock — 500 on GET /api/colors
 * Must be registered before navigation so the mock is active when the page loads.
 */
Given('the API returns a server error for the colors list', async ({ page }) => {
  await page.route('**/api/colors', (route) => route.fulfill({ status: 500 }))
})

/**
 * Given Step: Route mock — empty array on GET /api/colors
 */
Given('the API returns an empty colors list', async ({ page }) => {
  await page.route('**/api/colors', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
  )
})

/**
 * Given Step: Route mock — controlled two-color list so the initial background
 * is always the first entry's hex value (#1abc9c for Turquoise).
 * Must be registered before navigation so it intercepts the initial fetch.
 */
Given(
  'the API returns a colors list with only {string} as {string} and {string} as {string}',
  async ({ page }, name1: string, hex1: string, name2: string, hex2: string) => {
    const body = JSON.stringify([
      { name: name1, hex: hex1 },
      { name: name2, hex: hex2 }
    ])
    await page.route('**/api/colors', (route) => route.fulfill({ status: 200, contentType: 'application/json', body }))
  }
)

/**
 * Given Step: Route mock — 500 on GET /api/colors/:name
 * Registered after navigation so only the specific button click is affected.
 */
Given('the API returns a server error for the {string} color', async ({ page }, color: string) => {
  await page.route(`**/api/colors/${color}`, (route) => route.fulfill({ status: 500 }))
})

/**
 * Then Step: Assert that the .error-message element contains the expected text.
 */
Then('I should see the error message {string}', async ({}, message: string) => {
  await expect(homePage.page.locator('.error-message')).toContainText(message)
})

/**
 * Then Step: Assert that any visible text on the page matches the expected string.
 */
Then('I should see the text {string}', async ({}, text: string) => {
  await expect(homePage.page.getByText(text)).toBeVisible()
})

Then('I should not see the text {string}', async ({}, text: string) => {
  await expect(homePage.page.getByText(text)).toBeHidden()
})

// ---------------------------------------------------------------------------
// Internationalisation steps (i18n.feature)
// ---------------------------------------------------------------------------

/**
 * When Step: Select a language from the language-selector dropdown.
 */
When('I select the language {string}', async ({}, code: string) => {
  await homePage.page.selectOption('select', code)
})

/**
 * Then Step: Assert the page <h1> heading matches the translated title.
 */
Then('the page title should be {string}', async ({}, title: string) => {
  await expect(homePage.page.getByRole('heading', { name: title })).toBeVisible()
})

/**
 * Then Step: Assert that a color button displays the expected translated label.
 * The first argument is the logical color name (used only for readable Gherkin);
 * the second argument is the translated label to look up in the DOM.
 */
Then('the {string} button label should be {string}', async ({}, _color: string, label: string) => {
  await expect(homePage.page.locator('button.chip-main', { hasText: label })).toBeVisible()
})

// ---------------------------------------------------------------------------
// Color picker modal steps (color-picker.feature)
// ---------------------------------------------------------------------------

/** Number of POST /api/colors requests seen by the current creation mock. */
let creationRequests = 0
/** Releases the held POST when the creation mock was registered with a delay. */
let releaseCreation: () => void = () => {}

/**
 * Route mock — POST /api/colors answers 201 with the submitted color, and the
 * follow-up GET /api/colors returns the real list plus that color. Nothing is
 * written to the database. With `delayed`, the POST is held until released.
 */
async function mockColorCreation(page: Page, delayed = false) {
  creationRequests = 0
  const gate = delayed ? new Promise<void>((resolve) => (releaseCreation = resolve)) : Promise.resolve()
  let created: { name: string; hex: string } | null = null
  await page.route('**/api/colors', async (route) => {
    if (route.request().method() === 'POST') {
      creationRequests++
      const body = route.request().postDataJSON()
      await gate
      created = { name: body.name, hex: body.hex }
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(created) })
    }
    const res = await route.fetch()
    const list = await res.json()
    return route.fulfill({ response: res, json: created ? [...list, created] : list })
  })
}

/**
 * Given Step: Route mock — creation succeeds without touching the database.
 */
Given('the API accepts new colors', async ({ page }) => {
  await mockColorCreation(page)
})

/**
 * Given Step: Route mock — creation is held in flight until released.
 */
Given('the API delays color creation', async ({ page }) => {
  await mockColorCreation(page, true)
})

/**
 * Given Step: Route mock — POST /api/colors fails with the given status.
 * An empty error string sends a body without an `error` field.
 */
Given(
  'the API rejects color creation with status {int} and error {string}',
  async ({ page }, status: number, error: string) => {
    const body = JSON.stringify(error ? { error } : {})
    await page.route('**/api/colors', (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status, contentType: 'application/json', body })
        : route.continue()
    )
  }
)

/**
 * Given Step: Route mock — POST /api/colors fails at the network level.
 */
Given('the API is unreachable for color creation', async ({ page }) => {
  await page.route('**/api/colors', (route) =>
    route.request().method() === 'POST' ? route.abort('connectionrefused') : route.continue()
  )
})

/**
 * When Step: Open the picker. Uses the class rather than the label so it works in every language.
 */
When('I open the color picker', async () => {
  await homePage.page.locator('.btn-add').click()
})

/**
 * When Step: Close the picker through one of its dismissal paths.
 */
When('I close the color picker with the {string}', async ({}, method: string) => {
  switch (method) {
    case 'close button':
      await homePage.picker.closeBtn.click()
      break
    case 'Cancel button':
      await homePage.picker.cancelBtn.click()
      break
    case 'Escape key':
      await homePage.page.keyboard.press('Escape')
      break
    case 'backdrop':
      await homePage.page.mouse.click(5, 5)
      break
    default:
      throw new Error(`Unknown close method: ${method}`)
  }
})

When('I click inside the color picker card', async () => {
  await homePage.picker.card.click({ position: { x: 10, y: 10 } })
})

When('I enter the color name {string}', async ({}, name: string) => {
  await homePage.picker.nameInput.fill(name)
})

When('I enter the hex value {string}', async ({}, hex: string) => {
  await homePage.picker.hexInput.fill(hex)
})

When('I set the lightness to {int}', async ({}, lightness: number) => {
  await homePage.picker.lightnessSlider.fill(String(lightness))
})

/**
 * When Step: Click the primary picker button. Uses the class so it works in every language.
 */
When('I submit the color picker', async () => {
  await homePage.page.locator('.picker-card .btn-primary').click()
})

When('I press Enter in the color name field', async () => {
  await homePage.picker.nameInput.press('Enter')
})

When('the color creation request completes', async () => {
  releaseCreation()
})

Then('the color picker should be open', async () => {
  await expect(homePage.picker.card).toBeVisible()
})

Then('the color picker should be closed', async () => {
  await expect(homePage.picker.card).toBeHidden()
})

Then('the color picker title should be {string}', async ({}, title: string) => {
  await expect(homePage.picker.title).toHaveText(title)
})

Then('the color name field should be empty', async () => {
  await expect(homePage.picker.nameInput).toHaveValue('')
})

Then('the color name field should contain {int} characters', async ({}, length: number) => {
  expect((await homePage.picker.nameInput.inputValue()).length).toBe(length)
})

Then('the color preview should show {string}', async ({}, hex: string) => {
  await expect(homePage.picker.previewHex).toHaveText(hex)
})

Then('I should see the color picker error {string}', async ({}, message: string) => {
  await expect(homePage.picker.fieldErrors).toHaveText(message)
})

Then('the color picker should show no field errors', async () => {
  await expect(homePage.picker.fieldErrors).toHaveCount(0)
})

/**
 * Then Step: The server error banner also renders an aria-hidden "!" icon, hence toContainText.
 */
Then('I should see the color picker server error {string}', async ({}, message: string) => {
  await expect(homePage.picker.serverError).toContainText(message)
})

Then('the color picker server error should not be shown', async () => {
  await expect(homePage.picker.serverError).toHaveCount(0)
})

Then('the {string} color chip should be visible', async ({}, name: string) => {
  // A regular expression: a plain string would ignore case, so "Red" would pass for "RED".
  await expect(homePage.page.locator('button.chip-main', { hasText: new RegExp(`^${name}$`) })).toBeVisible()
})

Then('the color picker submit button should show {string} and be disabled', async ({}, label: string) => {
  const submit = homePage.page.locator('.picker-card .btn-primary')
  await expect(submit).toHaveText(label)
  await expect(submit).toBeDisabled()
})

Then('the color picker Cancel button should be disabled', async () => {
  await expect(homePage.picker.cancelBtn).toBeDisabled()
})

/**
 * Then Step: Counts intercepted POSTs. The request is held open, so there is no
 * network-idle signal; a short settle lets any duplicate submissions arrive.
 */
Then('{int} color creation request(s) should have been sent', async ({}, count: number) => {
  await homePage.page.waitForTimeout(500)
  expect(creationRequests).toBe(count)
})

Then('focus should be inside the color picker', async () => {
  await expect.poll(() => homePage.page.evaluate(() => !!document.activeElement?.closest('.picker-card'))).toBe(true)
})

// ---------------------------------------------------------------------------
// Edit color steps (edit-color.feature)
// ---------------------------------------------------------------------------

/** Number of PUT /api/colors/:name requests seen by the edit mock. */
let updateRequests = 0

const DEFAULT_COLORS = [
  { name: 'Turquoise', hex: '#1abc9c' },
  { name: 'Red', hex: '#e74c3c' },
  { name: 'Yellow', hex: '#f1c40f' }
]

/**
 * Given Step: Route mock — an in-memory copy of the default colors serves the
 * list, updates and deletions, so scenarios never touch the shared database.
 */
Given('the API holds the default colors and accepts changes', async ({ page }) => {
  updateRequests = 0
  let colors = DEFAULT_COLORS.map((c) => ({ ...c }))
  await page.route('**/api/colors', (route) => route.fulfill({ json: colors }))
  await page.route('**/api/colors/*', (route) => {
    const method = route.request().method()
    const name = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop() ?? '')
    if (method === 'PUT') {
      updateRequests++
      const body = route.request().postDataJSON()
      colors = colors.map((c) => (c.name === name ? body : c))
      return route.fulfill({ json: body })
    }
    if (method === 'DELETE') {
      colors = colors.filter((c) => c.name !== name)
      return route.fulfill({ json: { message: `Color "${name}" deleted successfully` } })
    }
    return route.fulfill({ json: colors.find((c) => c.name === name) })
  })
})

/** Overrides the edit mock for one method; other requests fall through to it. */
async function rejectColorRequests(page: Page, method: 'PUT' | 'DELETE', status: number) {
  await page.route('**/api/colors/*', (route) =>
    route.request().method() === method ? route.fulfill({ status, json: {} }) : route.fallback()
  )
}

Given('the API rejects color updates with status {int}', async ({ page }, status: number) => {
  await rejectColorRequests(page, 'PUT', status)
})

Given('the API rejects color deletion with status {int}', async ({ page }, status: number) => {
  await rejectColorRequests(page, 'DELETE', status)
})

/**
 * When Step: Open a color from its chip. Uses classes so it works in every language.
 */
When('I edit the {string} color', async ({}, label: string) => {
  const main = homePage.page.locator('.chip-main', { hasText: new RegExp(`^${label}$`) })
  await homePage.page.locator('.color-chip').filter({ has: main }).locator('.chip-edit').click()
})

When('I ask to delete the color', async () => {
  await homePage.page.locator('.picker-delete').click()
})

When('I confirm the deletion', async () => {
  await homePage.confirmDialog.card.locator('.btn-danger').click()
})

When('I cancel the deletion', async () => {
  await homePage.confirmDialog.cancelBtn.click()
})

Then('the delete confirmation should be closed', async () => {
  await expect(homePage.confirmDialog.card).toBeHidden()
})

Then('I should see the delete error {string}', async ({}, message: string) => {
  await expect(homePage.confirmDialog.card.getByRole('alert')).toContainText(message)
})

Then('the color name field should contain {string}', async ({}, name: string) => {
  await expect(homePage.picker.nameInput).toHaveValue(name)
})

Then('the hex field should contain {string}', async ({}, hex: string) => {
  await expect(homePage.picker.hexInput).toHaveValue(hex)
})

Then('the {string} color chip should not be visible', async ({}, name: string) => {
  await expect(homePage.page.locator('.chip-main', { hasText: new RegExp(`^${name}$`) })).toHaveCount(0)
})

Then('{int} color update requests should have been sent', async ({}, count: number) => {
  // The dialog is closed or has refused the input, so any request has already left.
  expect(updateRequests).toBe(count)
})
