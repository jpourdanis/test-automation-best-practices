import { test, expect } from '../baseFixtures'
import { faker } from '@faker-js/faker'

/**
 * Test Suite: Hybrid E2E Testing
 *
 * This suite demonstrates how to use a hybrid testing approach. Instead of
 * relying entirely on the UI (which is slow and brittle) to set up test state,
 * we use direct backend API calls to quickly inject state, then use the UI
 * for the actual validations. This ensures fast execution and test isolation.
 */
test.describe('Hybrid E2E Testing', () => {
  let createdColorName: string | null = null

  test.afterEach(async ({ request }) => {
    if (createdColorName) {
      await request.delete(`/api/colors/${encodeURIComponent(createdColorName)}`).catch(() => {})
      createdColorName = null
    }
  })

  test('should create color via API and verify through UI', async ({ homePage, page, request }) => {
    const uniqueName = faker.string.alphanumeric(15)
    const newColor = { name: uniqueName, hex: '#8e44ad' }
    createdColorName = newColor.name

    // 1. Arrange - Use the API to set up the system's state before the test
    const createResponse = await request.post('/api/colors', {
      data: newColor
    })
    expect(createResponse.status()).toBe(201)

    // 2. Act - Navigate to the UI which will now fetch the new state
    await homePage.goto()

    // Since the dynamically-created color name isn't in en.json, labelFor()
    // returns the raw color name directly (t returns '' for unknown keys).
    const customBtn = page.getByRole('button', { name: `Change background to ${newColor.name}`, exact: true })

    // We use Playwright's waitForResponse to avoid static waits natively,
    // ensuring fast and deterministic execution.
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/colors/${newColor.name}`) && resp.status() === 200
    )
    await customBtn.click()
    await responsePromise

    // 3. Assert - Verify the behavior entirely via the UI layer
    await expect(homePage.currentColorText).toContainText(newColor.hex)

    // Check raw CSS to ensure correct visual rendering from DOM level
    await expect(homePage.header).toHaveCSS('background-color', 'rgb(142, 68, 173)')
  })

  test('pressing Enter on Cancel in ConfirmDialog does not delete persisted color', async ({
    homePage,
    page,
    request
  }) => {
    const uniqueName = `Cerulean ${faker.string.alphanumeric(8)}`
    const syntheticColor = { name: uniqueName, hex: '#007ba7' }
    createdColorName = syntheticColor.name

    const deleteRequests: string[] = []
    page.on('request', (req) => {
      if (req.method() === 'DELETE' && req.url().includes('/api/colors/')) {
        deleteRequests.push(req.url())
      }
    })

    await test.step('Arrange: seed synthetic color via API and open ConfirmDialog', async () => {
      const createResponse = await request.post('/api/colors', {
        data: syntheticColor
      })
      expect(createResponse.status()).toBe(201)
      expect(createResponse.headers()['content-type']).toContain('application/json')
      expect(await createResponse.json()).toMatchObject(syntheticColor)

      await homePage.goto()
      await homePage.openDeleteConfirm(syntheticColor.name)
      await expect(homePage.confirmCard).toBeVisible()
      await expect(homePage.confirmCancelBtn).toBeFocused()
    })

    await test.step('Act: press Enter while Cancel is focused', async () => {
      await page.keyboard.press('Enter')
    })

    await test.step('Assert: dialog closes, zero DELETE sent, and GET /api/colors retains color', async () => {
      await expect(homePage.confirmCard).not.toBeVisible()
      expect(deleteRequests).toHaveLength(0)
      await expect(page.getByRole('button', { name: `Edit color: ${syntheticColor.name}`, exact: true })).toBeVisible()

      const listResponse = await request.get('/api/colors')
      expect(listResponse.status()).toBe(200)
      expect(listResponse.headers()['content-type']).toContain('application/json')

      const colors = (await listResponse.json()) as Array<{ name: string; hex: string }>
      const persistedColor = colors.find((c) => c.name === syntheticColor.name)
      expect(persistedColor).toBeDefined()
      expect(persistedColor).toMatchObject(syntheticColor)
    })
  })

  test('an edit made in the UI is persisted', async ({ homePage, request }) => {
    const color = { name: `Teal ${faker.string.alphanumeric(8)}`, hex: '#008080' }
    const renamed = `Navy ${faker.string.alphanumeric(8)}`
    createdColorName = color.name
    expect((await request.post('/api/colors', { data: color })).status()).toBe(201)

    await homePage.goto()
    await homePage.clickEditChip(color.name)
    await homePage.pickerNameInput.fill(renamed)
    await homePage.pickerHexInput.fill('#000080')
    createdColorName = renamed
    await homePage.pickerSaveBtn.click()
    await expect(homePage.pickerCard).not.toBeVisible()

    const colors = (await (await request.get('/api/colors')).json()) as Array<{ name: string; hex: string }>
    expect(colors.find((c) => c.name === renamed)).toMatchObject({ name: renamed, hex: '#000080' })
    expect(colors.map((c) => c.name)).not.toContain(color.name)
  })
})
