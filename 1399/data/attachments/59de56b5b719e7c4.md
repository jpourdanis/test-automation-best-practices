# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ../.features-gen/e2e/features/color-picker.feature.spec.js >> Add Color Picker Modal >> Pressing Enter again while saving does not send a duplicate request
- Location: .features-gen/e2e/features/color-picker.feature.spec.js:305:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 1
Received: 3
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - main [ref=e4]:
    - generic [ref=e5]:
      - combobox "Select Language" [ref=e7] [cursor=pointer]:
        - option "English" [selected]
        - option "Español"
        - option "Ελληνικά"
      - img "logo"
      - heading "Color Chooser App" [level=1] [ref=e8]
      - paragraph [ref=e9]:
        - text: Edit
        - code [ref=e10]: src/App.js
        - text: and save to reload.
      - link "Learn React" [ref=e11] [cursor=pointer]:
        - /url: https://reactjs.org
      - generic [ref=e12]: "Current color: #e74c3c"
      - generic [ref=e13]:
        - generic [ref=e14]:
          - button "Change background to Red" [pressed] [ref=e15] [cursor=pointer]: Red
          - 'button "Remove color: Red" [ref=e17] [cursor=pointer]': ×
        - generic [ref=e18]:
          - button "Change background to Turquoise" [ref=e19] [cursor=pointer]: Turquoise
          - 'button "Remove color: Turquoise" [ref=e21] [cursor=pointer]': ×
        - generic [ref=e22]:
          - button "Change background to Yellow" [ref=e23] [cursor=pointer]: Yellow
          - 'button "Remove color: Yellow" [ref=e25] [cursor=pointer]': ×
        - button "+ Add color" [ref=e26] [cursor=pointer]
  - generic [ref=e27]:
    - button [aria-hidden] [ref=e28]
    - dialog "Add custom color" [ref=e29]:
      - generic [ref=e30]:
        - heading "Add a color" [level=2] [ref=e31]
        - button "Close" [ref=e32] [cursor=pointer]: ×
      - generic [ref=e33]:
        - generic [ref=e37]:
          - generic [ref=e38]: Lightness
          - slider "Lightness" [ref=e39]: "50"
        - generic [ref=e40]:
          - generic [ref=e41]: "#1980E6"
          - generic [ref=e43]:
            - generic [ref=e44]: Name
            - textbox "Name" [active] [ref=e45]:
              - /placeholder: e.g. Ocean
              - text: Twice
          - generic [ref=e46]:
            - generic [ref=e47]: Hex
            - textbox "Hex" [ref=e48]: "#1980e6"
          - generic [ref=e49]:
            - button "Cancel" [disabled] [ref=e50]
            - button "Saving…" [disabled] [ref=e51]
```

# Test source

```ts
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
  297 |   await expect(homePage.pickerFieldErrors).toHaveText(message)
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
> 335 |   expect(creationRequests).toBe(count)
      |                            ^ Error: expect(received).toBe(expected) // Object.is equality
  336 | })
  337 | 
  338 | Then('focus should be inside the color picker', async () => {
  339 |   await expect.poll(() => homePage.page.evaluate(() => !!document.activeElement?.closest('.picker-card'))).toBe(true)
  340 | })
  341 | 
```