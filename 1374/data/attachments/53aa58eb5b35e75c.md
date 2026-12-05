# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ../.features-gen/e2e/features/color-picker.feature.spec.js >> Add Color Picker Modal >> Reject an invalid color name: <case> >> Reject an invalid color name: special character
- Location: .features-gen/e2e/features/color-picker.feature.spec.js:70:5

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  locator('.picker-card em.err')
Expected: "Letters, numbers, spaces, + only"
Received: "Letters, numbers and spaces only"
Timeout:  5000ms

Call log:
  - Expect "toHaveText" locator('.picker-card em.err') with timeout 5000ms
  - waiting for locator('.picker-card em.err')
    14 × locator resolved to <em class="err">Letters, numbers and spaces only</em>
       - unexpected value "Letters, numbers and spaces only"

```

```yaml
- emphasis: Letters, numbers and spaces only
```

# Test source

```ts
  197 |         ? route.fulfill({ status, contentType: 'application/json', body })
  198 |         : route.continue()
  199 |     )
  200 |   }
  201 | )
  202 | 
  203 | /**
  204 |  * Given Step: Route mock — POST /api/colors fails at the network level.
  205 |  */
  206 | Given('the API is unreachable for color creation', async ({ page }) => {
  207 |   await page.route('**/api/colors', (route) =>
  208 |     route.request().method() === 'POST' ? route.abort('connectionrefused') : route.continue()
  209 |   )
  210 | })
  211 | 
  212 | /**
  213 |  * When Step: Open the picker. Uses the class rather than the label so it works in every language.
  214 |  */
  215 | When('I open the color picker', async () => {
  216 |   await homePage.page.locator('.btn-add').click()
  217 | })
  218 | 
  219 | /**
  220 |  * When Step: Close the picker through one of its dismissal paths.
  221 |  */
  222 | When('I close the color picker with the {string}', async ({}, method: string) => {
  223 |   switch (method) {
  224 |     case 'close button':
  225 |       await homePage.pickerCloseBtn.click()
  226 |       break
  227 |     case 'Cancel button':
  228 |       await homePage.pickerCancelBtn.click()
  229 |       break
  230 |     case 'Escape key':
  231 |       await homePage.page.keyboard.press('Escape')
  232 |       break
  233 |     case 'backdrop':
  234 |       await homePage.page.mouse.click(5, 5)
  235 |       break
  236 |     default:
  237 |       throw new Error(`Unknown close method: ${method}`)
  238 |   }
  239 | })
  240 | 
  241 | When('I click inside the color picker card', async () => {
  242 |   await homePage.pickerCard.click({ position: { x: 10, y: 10 } })
  243 | })
  244 | 
  245 | When('I enter the color name {string}', async ({}, name: string) => {
  246 |   await homePage.pickerNameInput.fill(name)
  247 | })
  248 | 
  249 | When('I enter the hex value {string}', async ({}, hex: string) => {
  250 |   await homePage.pickerHexInput.fill(hex)
  251 | })
  252 | 
  253 | When('I set the lightness to {int}', async ({}, lightness: number) => {
  254 |   await homePage.pickerLightnessSlider.fill(String(lightness))
  255 | })
  256 | 
  257 | /**
  258 |  * When Step: Click the primary picker button. Uses the class so it works in every language.
  259 |  */
  260 | When('I submit the color picker', async () => {
  261 |   await homePage.page.locator('.picker-card .btn-primary').click()
  262 | })
  263 | 
  264 | When('I press Enter in the color name field', async () => {
  265 |   await homePage.pickerNameInput.press('Enter')
  266 | })
  267 | 
  268 | When('the color creation request completes', async () => {
  269 |   releaseCreation()
  270 | })
  271 | 
  272 | Then('the color picker should be open', async () => {
  273 |   await expect(homePage.pickerCard).toBeVisible()
  274 | })
  275 | 
  276 | Then('the color picker should be closed', async () => {
  277 |   await expect(homePage.pickerCard).toBeHidden()
  278 | })
  279 | 
  280 | Then('the color picker title should be {string}', async ({}, title: string) => {
  281 |   await expect(homePage.pickerTitle).toHaveText(title)
  282 | })
  283 | 
  284 | Then('the color name field should be empty', async () => {
  285 |   await expect(homePage.pickerNameInput).toHaveValue('')
  286 | })
  287 | 
  288 | Then('the color name field should contain {int} characters', async ({}, length: number) => {
  289 |   expect((await homePage.pickerNameInput.inputValue()).length).toBe(length)
  290 | })
  291 | 
  292 | Then('the color preview should show {string}', async ({}, hex: string) => {
  293 |   await expect(homePage.pickerPreviewHex).toHaveText(hex)
  294 | })
  295 | 
  296 | Then('I should see the color picker error {string}', async ({}, message: string) => {
> 297 |   await expect(homePage.pickerFieldErrors).toHaveText(message)
      |                                            ^ Error: expect(locator).toHaveText(expected) failed
  298 | })
  299 | 
  300 | Then('the color picker should show no field errors', async () => {
  301 |   await expect(homePage.pickerFieldErrors).toHaveCount(0)
  302 | })
  303 | 
  304 | /**
  305 |  * Then Step: The server error banner also renders an aria-hidden "!" icon, hence toContainText.
  306 |  */
  307 | Then('I should see the color picker server error {string}', async ({}, message: string) => {
  308 |   await expect(homePage.pickerServerError).toContainText(message)
  309 | })
  310 | 
  311 | Then('the color picker server error should not be shown', async () => {
  312 |   await expect(homePage.pickerServerError).toHaveCount(0)
  313 | })
  314 | 
  315 | Then('the {string} color chip should be visible', async ({}, name: string) => {
  316 |   await expect(homePage.page.locator('button.chip-main', { hasText: name })).toBeVisible()
  317 | })
  318 | 
  319 | Then('the color picker submit button should show {string} and be disabled', async ({}, label: string) => {
  320 |   const submit = homePage.page.locator('.picker-card .btn-primary')
  321 |   await expect(submit).toHaveText(label)
  322 |   await expect(submit).toBeDisabled()
  323 | })
  324 | 
  325 | Then('the color picker Cancel button should be disabled', async () => {
  326 |   await expect(homePage.pickerCancelBtn).toBeDisabled()
  327 | })
  328 | 
  329 | /**
  330 |  * Then Step: Counts intercepted POSTs. The request is held open, so there is no
  331 |  * network-idle signal; a short settle lets any duplicate submissions arrive.
  332 |  */
  333 | Then('{int} color creation request(s) should have been sent', async ({}, count: number) => {
  334 |   await homePage.page.waitForTimeout(500)
  335 |   expect(creationRequests).toBe(count)
  336 | })
  337 | 
  338 | Then('focus should be inside the color picker', async () => {
  339 |   await expect.poll(() => homePage.page.evaluate(() => !!document.activeElement?.closest('.picker-card'))).toBe(true)
  340 | })
  341 | 
```