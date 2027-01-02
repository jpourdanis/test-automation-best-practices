import { test, expect } from '../baseFixtures'
import AxeBuilder from '@axe-core/playwright'
import { playAudit } from 'playwright-lighthouse'
import { enTranslations, esTranslations, elTranslations } from '@color-app/shared'
import { convertHexToRGB } from '../helper'

/**
 * Test Suite: Accessibility Tests
 *
 * This suite demonstrates how to use @axe-core/playwright to run accessibility
 * audits against the DOM. It ensures that the application complies with
 * accessibility WCAG guidelines.
 */
test.describe('Accessibility Tests', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto()
    await homePage.clickColorButton('Turquoise')
    await expect(homePage.currentColorText).toContainText('#1abc9c')
  })

  /**
   * Test: Automatically detectable accessibility issues
   *
   * Scans the initial page state for any accessibility violations, ensuring
   * that elements like headings, ARIA tags, and contrast are compliant.
   */
  test('should not have any automatically detectable accessibility issues', async ({ homePage, page }) => {
    // Wait for the main elements to render
    await expect(homePage.header).toBeVisible()

    // Run Axe to check for accessibility violations
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()

    // Verify there are no violations
    expect(accessibilityScanResults.violations).toEqual([])
  })

  /**
   * Test: Accessibility after state change
   *
   * Verifies that the application remains accessible after user interactions,
   * specifically ensuring that color contrast ratios remain valid when the
   * background color changes dynamically.
   */
  test('should maintain accessibility after state change (color update)', async ({ homePage, page }) => {
    // Change color to verify contrast and other rules still pass
    await homePage.clickColorButton('Yellow')

    // Wait for the color change to apply (indicated by the text changing)
    await expect(homePage.currentColorText).toContainText('#f1c40f')

    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()

    // We specifically check contrast rules after a background color change
    const contrastViolations = accessibilityScanResults.violations.filter((v) => v.id === 'color-contrast')
    expect(contrastViolations).toEqual([])
  })

  /**
   * Test: Accessibility Score via Google Lighthouse
   *
   * Runs a full Lighthouse accessibility audit on the page. Unlike Axe,
   * Lighthouse provides a weighted score (from 0 to 100) based on multiple
   * accessibility categories. We enforce a high bar (threshold > 90) to
   * guarantee premium compliance.
   */
  test('should meet the accessibility threshold using Google Lighthouse', async ({ homePage, page }) => {
    test.skip(
      process.env.BROWSERSTACK === 'true',
      'Lighthouse audits are non-deterministic on BrowserStack cloud browsers'
    )
    // Wait for the main elements to render
    await expect(homePage.header).toBeVisible()

    // Run the Lighthouse audit
    await playAudit({
      page: page,
      thresholds: {
        accessibility: 90
      },
      port: 9222 + (process.env.TEST_WORKER_INDEX ? Number.parseInt(process.env.TEST_WORKER_INDEX) : 0)
    })
  })
})

/**
 * Test Suite: Accessibility of every state a user reaches
 *
 * The header text color is computed from the background, so each palette needs its
 * own scan. The API is mocked with one color, which the app then shows on first render.
 */
test.describe('Accessibility by state', () => {
  const palettes = [
    { name: 'Red', hex: '#e74c3c' },
    { name: 'Turquoise', hex: '#1abc9c' },
    { name: 'Yellow', hex: '#f1c40f' },
    { name: 'White', hex: '#ffffff' },
    { name: 'Navy', hex: '#000080' },
    // Close to the point where the text switches between dark and light
    { name: 'Dark side of mid gray', hex: '#747474' },
    { name: 'Light side of mid gray', hex: '#777777' }
  ]
  const viewports = [
    { label: 'desktop', width: 1280, height: 720 },
    // Smaller text here, so the stricter 4.5:1 contrast limit applies to all of it
    { label: 'phone', width: 375, height: 667 }
  ]

  test.beforeEach(async ({ page }) => {
    // Axe must not measure colors half-way through a transition
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  for (const viewport of viewports) {
    for (const color of palettes) {
      test(`first render on ${color.name} passes axe (${viewport.label})`, async ({ homePage, page }) => {
        await page.setViewportSize(viewport)
        await page.route('**/api/colors', (route) => route.fulfill({ json: [color] }))
        await homePage.goto()

        const { red, green, blue } = convertHexToRGB(color.hex)
        await expect(homePage.header).toHaveCSS('background-color', `rgb(${red}, ${green}, ${blue})`)

        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      })
    }
  }

  test('edit dialog passes axe, also with invalid input', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.clickEditChip('Red')
    await expect(homePage.picker.card).toBeVisible()
    // The app honours the reduced-motion setting, so there is no fade-in to scan half-way
    await expect(homePage.picker.card).toHaveCSS('animation-name', 'none')
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

    await homePage.picker.nameInput.fill('')
    await homePage.picker.saveBtn.click()
    await expect(homePage.picker.fieldErrors).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })

  // Two tests on purpose. Firefox 159 crashes the page when an element's ariaLabelledByElements is
  // read from both Playwright's isolated world (the `name` option) and the page's own (axe).
  test('delete confirmation is announced by its title', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.openDeleteConfirm('Red')
    await expect(page.getByRole('alertdialog', { name: enTranslations.confirmTitle })).toBeVisible()
    await expect(homePage.confirmDialog.cancelBtn).toBeFocused()
  })

  test('delete confirmation passes axe', async ({ homePage, page }) => {
    await homePage.goto()
    await homePage.openDeleteConfirm('Red')
    await expect(homePage.confirmDialog.card).toBeVisible()
    await expect(homePage.confirmDialog.card).toHaveCSS('animation-name', 'none')

    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
})

/**
 * Test Suite: i18n Accessibility Tests
 *
 * Demonstrates best practices for handling multiple languages without
 * relying on brittle DOM manipulation locators. By importing the language
 * JSON directly, we can use resilient user-centric locators.
 */
test.describe('i18n Accessibility Tests', () => {
  const languages = [
    { code: 'en', i18n: enTranslations },
    { code: 'es', i18n: esTranslations },
    { code: 'el', i18n: elTranslations }
  ]

  test.beforeEach(async ({ homePage }) => {
    await homePage.goto()
    await homePage.clickColorButton('Turquoise')
    await expect(homePage.currentColorText).toContainText('#1abc9c')
  })

  for (const lang of languages) {
    test(`should maintain accessibility in ${lang.code} language and verify resilient locators`, async ({ page }) => {
      // Change the language. Default is English, so the label starts as English.
      const languageDropdown = page.getByRole('combobox', {
        name: enTranslations.languageSelector
      })
      await languageDropdown.selectOption(lang.code)

      // Verify page layout using dynamic, translation-aware accessibility locators!
      // This is the clean, resilient way over falling back to CSS selectors.
      await expect(page.getByRole('heading', { name: lang.i18n.title })).toBeVisible()
      await expect(
        page.getByRole('button', { name: `${lang.i18n.changeColor} ${lang.i18n.colors.turquoise}` })
      ).toBeVisible()
      await expect(page.getByRole('button', { name: `${lang.i18n.changeColor} ${lang.i18n.colors.red}` })).toBeVisible()
      await expect(
        page.getByRole('button', { name: `${lang.i18n.changeColor} ${lang.i18n.colors.yellow}` })
      ).toBeVisible()

      // Run Axe to check for accessibility violations in the translated state
      const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
      expect(accessibilityScanResults.violations).toEqual([])
    })
  }
})
