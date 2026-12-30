import { test, expect } from '../baseFixtures'
import { faker } from '@faker-js/faker'
import { deleteColors } from '../helper'

/**
 * Test Suite: Hybrid E2E Testing
 *
 * This suite demonstrates how to use a hybrid testing approach. Instead of
 * relying entirely on the UI (which is slow and brittle) to set up test state,
 * we use direct backend API calls to quickly inject state, then use the UI
 * for the actual validations. This ensures fast execution and test isolation.
 */
test.describe('Hybrid E2E Testing', () => {
  test('should create color via API and verify through UI', async ({ homePage, page, request, trackColor }) => {
    const uniqueName = faker.string.alphanumeric(15)
    const newColor = { name: uniqueName, hex: '#8e44ad' }
    trackColor(newColor.name)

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
    request,
    trackColor
  }) => {
    const uniqueName = `Cerulean ${faker.string.alphanumeric(8)}`
    const syntheticColor = { name: uniqueName, hex: '#007ba7' }
    trackColor(syntheticColor.name)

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

  test('an edit made in the UI is persisted', async ({ homePage, request, trackColor }) => {
    const color = { name: `Teal ${faker.string.alphanumeric(8)}`, hex: '#008080' }
    const renamed = `Navy ${faker.string.alphanumeric(8)}`
    // Track both names: a rejected rename leaves the original behind
    trackColor(color.name)
    trackColor(renamed)
    expect((await request.post('/api/colors', { data: color })).status()).toBe(201)

    await homePage.goto()
    await homePage.clickEditChip(color.name)
    await homePage.pickerNameInput.fill(renamed)
    await homePage.pickerHexInput.fill('#000080')
    await homePage.pickerSaveBtn.click()
    await expect(homePage.pickerCard).not.toBeVisible()

    const colors = (await (await request.get('/api/colors')).json()) as Array<{ name: string; hex: string }>
    expect(colors.find((c) => c.name === renamed)).toMatchObject({ name: renamed, hex: '#000080' })
    expect(colors.map((c) => c.name)).not.toContain(color.name)
  })

  test('a rejected rename keeps the original, and cleanup still removes it', async ({ homePage, page, request }) => {
    const color = { name: `Teal ${faker.string.alphanumeric(8)}`, hex: '#008080' }
    const renamed = `Navy ${faker.string.alphanumeric(8)}`
    try {
      expect((await request.post('/api/colors', { data: color })).status()).toBe(201)
      await page.route('**/api/colors/*', (route) =>
        route.request().method() === 'PUT' ? route.fulfill({ status: 500, json: {} }) : route.fallback()
      )
      await homePage.goto()
      await homePage.clickEditChip(color.name)
      await homePage.pickerNameInput.fill(renamed)
      await homePage.pickerSaveBtn.click()
      await expect(homePage.pickerServerError).toBeVisible()
      expect((await request.get(`/api/colors/${encodeURIComponent(color.name)}`)).status()).toBe(200)
    } finally {
      await deleteColors(request, [color.name, renamed])
    }
    expect((await request.get(`/api/colors/${encodeURIComponent(color.name)}`)).status()).toBe(404)
  })

  test('cleanup reports a color it could not delete', async ({ request }) => {
    // The API answers 400 to a name it can never hold, which stands in for any failed delete
    await expect(deleteColors(request, ['<invalid>'])).rejects.toThrow('"<invalid>": HTTP 400')
  })

  test('delayed prior color selection response does not hijack newly created active color (S3)', async ({
    homePage,
    page,
    request,
    trackColor
  }) => {
    const uniqueName = `Ocean ${faker.string.alphanumeric(8)}`
    const syntheticColor = { name: uniqueName, hex: '#0077b6' }
    trackColor(syntheticColor.name)

    let releaseTurquoise!: () => void
    const turquoiseGate = new Promise<void>((resolve) => {
      releaseTurquoise = resolve
    })
    let notifyTurquoiseIntercepted!: () => void
    const turquoiseIntercepted = new Promise<void>((resolve) => {
      notifyTurquoiseIntercepted = resolve
    })

    await test.step('Arrange: open app and gate GET /api/colors/Turquoise', async () => {
      await homePage.goto()
      await page.route('**/api/colors/Turquoise', async (route) => {
        if (route.request().method() !== 'GET') {
          await route.fallback()
          return
        }
        const upstream = await route.fetch()
        notifyTurquoiseIntercepted()
        await turquoiseGate
        await route.fulfill({ response: upstream })
      })
    })

    await test.step('Act: click Turquoise, create new color while GET is in flight, then release stale response', async () => {
      await homePage.turquoiseBtn.click()
      await turquoiseIntercepted

      await homePage.addColorBtn.click()
      await expect(homePage.pickerCard).toBeVisible()
      await homePage.pickerNameInput.fill(syntheticColor.name)
      await homePage.pickerHexInput.fill(syntheticColor.hex)

      const createResponsePromise = page.waitForResponse(
        (resp) => new URL(resp.url()).pathname === '/api/colors' && resp.request().method() === 'POST'
      )
      await homePage.pickerSubmitBtn.click()
      const createResponse = await createResponsePromise
      expect(createResponse.status()).toBe(201)
      await expect(homePage.pickerCard).not.toBeVisible()

      const delayedSelectionResponse = page.waitForResponse(
        (resp) => new URL(resp.url()).pathname === '/api/colors/Turquoise' && resp.request().method() === 'GET'
      )
      releaseTurquoise()
      expect((await delayedSelectionResponse).status()).toBe(200)
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    })

    await test.step('Assert: newly created color remains active in UI and persisted in API', async () => {
      await expect(homePage.currentColorText).toContainText(syntheticColor.hex)
      await expect(homePage.header).toHaveCSS('background-color', 'rgb(0, 119, 182)')
      await expect(
        page.getByRole('button', { name: `Change background to ${syntheticColor.name}`, exact: true })
      ).toHaveAttribute('aria-pressed', 'true')
      await expect(homePage.turquoiseBtn).toHaveAttribute('aria-pressed', 'false')

      const detailResponse = await request.get(`/api/colors/${encodeURIComponent(syntheticColor.name)}`)
      expect(detailResponse.status()).toBe(200)
      expect(detailResponse.headers()['content-type']).toContain('application/json')
      expect(await detailResponse.json()).toMatchObject(syntheticColor)
    })
  })

  test('creates, reads, and deletes localized Spanish and Greek Unicode color names with persisted API verification (L1)', async ({
    homePage,
    page,
    request,
    trackColor
  }) => {
    const suffix = faker.string.alphanumeric(6)
    const esColor = { name: `Océano ${suffix}`, hex: '#0077b6' }
    const elColor = { name: `Ωκεανός ${suffix}`, hex: '#1e3a8a' }
    trackColor(esColor.name)
    trackColor(elColor.name)

    await test.step('Arrange: open app and create Spanish and Greek Unicode colors via UI', async () => {
      await homePage.goto()

      for (const color of [esColor, elColor]) {
        await homePage.addColorBtn.click()
        await expect(homePage.pickerCard).toBeVisible()
        await homePage.pickerNameInput.fill(color.name)
        await homePage.pickerHexInput.fill(color.hex)

        const createResponsePromise = page.waitForResponse(
          (resp) => new URL(resp.url()).pathname === '/api/colors' && resp.request().method() === 'POST'
        )
        await homePage.pickerSubmitBtn.click()
        expect((await createResponsePromise).status()).toBe(201)
        await expect(homePage.pickerCard).not.toBeVisible()
      }
    })

    await test.step('Act: reload page and delete Spanish color via Edit dialog -> Delete -> ConfirmDialog', async () => {
      await homePage.goto()
      await expect(
        page.getByRole('button', { name: `Change background to ${esColor.name}`, exact: true })
      ).toBeVisible()
      await expect(
        page.getByRole('button', { name: `Change background to ${elColor.name}`, exact: true })
      ).toBeVisible()

      await homePage.openDeleteConfirm(esColor.name)
      await expect(homePage.confirmCard).toBeVisible()
      const deleteResponsePromise = page.waitForResponse(
        (resp) =>
          new URL(resp.url()).pathname === `/api/colors/${encodeURIComponent(esColor.name)}` &&
          resp.request().method() === 'DELETE'
      )
      await homePage.confirmDeleteBtn.click()
      expect((await deleteResponsePromise).status()).toBe(200)
      await expect(homePage.confirmCard).not.toBeVisible()
    })

    await test.step('Assert: Spanish color is 404 and Greek color persists in NFC via API', async () => {
      const deletedResponse = await request.get(`/api/colors/${encodeURIComponent(esColor.name)}`)
      expect(deletedResponse.status()).toBe(404)

      const greekResponse = await request.get(`/api/colors/${encodeURIComponent(elColor.name)}`)
      expect(greekResponse.status()).toBe(200)
      expect(greekResponse.headers()['content-type']).toContain('application/json')
      expect(await greekResponse.json()).toEqual({ name: elColor.name.normalize('NFC'), hex: elColor.hex })
    })
  })

  test('preserves Greek html.lang across reload (L3) and wraps Greek edit footer within 320px viewport (L2)', async ({
    homePage,
    page
  }) => {
    await test.step('Act & Assert L3: switch to Greek, reload, and verify html.lang stays el', async () => {
      await homePage.goto()
      await page.getByRole('combobox').selectOption('el')
      await expect(page.locator('html')).toHaveAttribute('lang', 'el')
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', 'el')
    })

    await test.step('Act & Assert L2: open Greek edit dialog at 320x568 and verify Save button fits inside viewport', async () => {
      await page.setViewportSize({ width: 320, height: 568 })
      await page
        .getByRole('button', { name: /Επεξεργασία χρώματος:/ })
        .first()
        .click()
      await expect(homePage.pickerCard).toBeVisible()
      const saveBtn = homePage.pickerCard.getByRole('button', { name: 'Αποθήκευση', exact: true })
      await expect(saveBtn).toBeVisible()
      // Measure the Save button's rendered right edge (x + width) in CSS pixels against the 320px viewport.
      // Because .picker-card uses `overflow: hidden`, page-level documentElement.scrollWidth stays 320 even
      // when a button is clipped off-screen — checking both boundingBox() and the card's own scrollWidth catches it.
      const box = await saveBtn.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.x + box!.width).toBeLessThanOrEqual(320)
      const fitsCard = await homePage.pickerCard.evaluate((el) => el.scrollWidth <= el.clientWidth)
      expect(fitsCard).toBe(true)
    })
  })
})
