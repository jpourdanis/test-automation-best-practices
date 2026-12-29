import { test, expect } from '../baseFixtures'

/**
 * Test Suite: UI Error Handling Coverage
 *
 * This suite verifies the application's resilience by simulating network failures
 * and edge cases using Playwright's network interception (`page.route`).
 * It ensures that the UI handles API errors gracefully without crashing and
 * provides appropriate feedback (like loading states or console logging).
 */
test.describe('UI Error Handling Coverage', () => {
  /**
   * Test: Network failure on initial colors fetch
   *
   * Simulates a total network failure when the app first tries to load the
   * available colors. The UI must report the failure, stop claiming that it is
   * loading, and recover when the user retries.
   */
  test('should handle fetch colors network failure gracefully', async ({ homePage, page }) => {
    // Fail only the first request, so that the retry succeeds
    await page.route('**/api/colors', (route) => route.abort('failed'), { times: 1 })
    await homePage.goto()

    await expect(page.getByRole('alert')).toContainText('Failed to load colors')
    await expect(page.getByText('Loading colors...')).toBeHidden()

    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(homePage.redBtn).toBeVisible()
    await expect(page.getByRole('alert')).toBeHidden()
    await expect(page.getByText('Loading colors...')).toBeHidden()
  })

  /**
   * Test: Slow response
   *
   * Holds the request open, so the loading state is observed rather than raced.
   */
  test('should show the loading state only while the request is pending', async ({ homePage, page }) => {
    let release: () => void = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route('**/api/colors', async (route) => {
      await held
      await route.fulfill({ json: [{ name: 'Red', hex: '#e74c3c' }] })
    })
    await homePage.goto()
    await expect(page.getByText('Loading colors...')).toBeVisible()

    release()
    await expect(homePage.redBtn).toBeVisible()
    await expect(page.getByText('Loading colors...')).toBeHidden()
  })

  /**
   * Test: Network failure on individual color click
   *
   * Simulates a failure when requesting the hex code for a specific color.
   * Verifies that the application catches the error and logs a descriptive
   * message to the console.
   */
  test('should handle color click network failure gracefully', async ({ homePage, page }) => {
    // Start normally
    await homePage.goto()

    // Abort the specific color fetch
    await page.route('**/api/colors/Turquoise', (route) => route.abort('failed'))

    // We start the request listener before the action
    const requestPromise = page.waitForRequest('**/api/colors/Turquoise')

    // We use the POM locator we recently updated
    await homePage.turquoiseBtn.click()

    // Await the request to ensure it happened
    await requestPromise

    // The app surfaces the error in an alert div instead of console.error
    await expect(page.getByRole('alert')).toContainText('Failed to load color: Turquoise')
  })

  /**
   * Test: Empty API response
   *
   * Mocks a successful API response that returns an empty list of colors.
   * Ensures the UI says so and offers Add, instead of loading forever.
   */
  test('should show the empty state when the API returns no colors', async ({ homePage, page }) => {
    await page.route('**/api/colors', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    )

    await homePage.goto()

    await expect(page.getByText('No colors yet. Add the first one.')).toBeVisible()
    await expect(page.getByText('Loading colors...')).toBeHidden()
    await expect(homePage.addColorBtn).toBeEnabled()
  })
})
