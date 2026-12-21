# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests/visual.spec.ts >> Responsive Design – iPhone landscape (667×375) >> should display all core elements and handle button interaction
- Location: e2e/tests/visual.spec.ts:102:5

# Error details

```
Error: page.goto: net::ERR_SSL_PROTOCOL_ERROR at http://web:3000/
Call log:
  - navigating to "http://web:3000/", waiting until "load"

```

# Test source

```ts
  1  | import { Page, Locator } from '@playwright/test'
  2  | 
  3  | export class HomePage {
  4  |   readonly page: Page
  5  |   readonly header: Locator
  6  |   readonly currentColorText: Locator
  7  |   readonly turquoiseBtn: Locator
  8  |   readonly redBtn: Locator
  9  |   readonly yellowBtn: Locator
  10 |   readonly addColorBtn: Locator
  11 |   readonly pickerCard: Locator
  12 |   readonly pickerNameInput: Locator
  13 |   readonly pickerSubmitBtn: Locator
  14 |   readonly pickerCancelBtn: Locator
  15 |   readonly pickerCloseBtn: Locator
  16 |   readonly pickerTitle: Locator
  17 |   readonly pickerHexInput: Locator
  18 |   readonly pickerLightnessSlider: Locator
  19 |   readonly pickerPreviewHex: Locator
  20 |   readonly pickerFieldErrors: Locator
  21 |   readonly pickerServerError: Locator
  22 |   readonly confirmCard: Locator
  23 |   readonly confirmDeleteBtn: Locator
  24 |   readonly confirmCancelBtn: Locator
  25 | 
  26 |   constructor(page: Page) {
  27 |     this.page = page
  28 |     this.header = page.locator('header')
  29 |     this.currentColorText = page.getByText('Current color:')
  30 |     // Exact aria-label prevents matching the chip-x "Remove color: X" buttons
  31 |     this.turquoiseBtn = page.getByRole('button', { name: 'Change background to Turquoise', exact: true })
  32 |     this.redBtn = page.getByRole('button', { name: 'Change background to Red', exact: true })
  33 |     this.yellowBtn = page.getByRole('button', { name: 'Change background to Yellow', exact: true })
  34 |     this.addColorBtn = page.getByRole('button', { name: '+ Add color', exact: true })
  35 |     this.pickerCard = page.locator('.picker-card')
  36 |     this.pickerNameInput = page.getByPlaceholder('e.g. Ocean')
  37 |     this.pickerSubmitBtn = page.getByRole('button', { name: 'Add color', exact: true })
  38 |     this.pickerCancelBtn = page.locator('.picker-card').getByRole('button', { name: 'Cancel', exact: true })
  39 |     // Structural locators below stay valid when the UI language changes
  40 |     this.pickerCloseBtn = page.locator('.picker-card .picker-x')
  41 |     this.pickerTitle = page.locator('.picker-card h2')
  42 |     this.pickerHexInput = page.locator('.picker-card .field input').nth(1)
  43 |     this.pickerLightnessSlider = page.locator('.picker-card .lightness-slider')
  44 |     this.pickerPreviewHex = page.locator('.picker-card .preview-hex')
  45 |     this.pickerFieldErrors = page.locator('.picker-card em.err')
  46 |     this.pickerServerError = page.locator('.picker-card .server-error')
  47 |     this.confirmCard = page.locator('.confirm-card')
  48 |     this.confirmDeleteBtn = page.getByRole('button', { name: 'Delete', exact: true })
  49 |     this.confirmCancelBtn = page.locator('.confirm-card').getByRole('button', { name: 'Cancel', exact: true })
  50 |   }
  51 | 
  52 |   async goto() {
> 53 |     await this.page.goto('/')
     |                     ^ Error: page.goto: net::ERR_SSL_PROTOCOL_ERROR at http://web:3000/
  54 |   }
  55 | 
  56 |   async clickColorButton(colorName: string) {
  57 |     await this.page.locator('button.chip-main', { hasText: colorName }).click()
  58 |   }
  59 | 
  60 |   async clickDeleteChip(colorName: string) {
  61 |     await this.page.getByRole('button', { name: `Remove color: ${colorName}`, exact: true }).click()
  62 |   }
  63 | 
  64 |   async getCurrentColorText(): Promise<string | null> {
  65 |     return await this.currentColorText.textContent()
  66 |   }
  67 | 
  68 |   async openColorPicker() {
  69 |     await this.addColorBtn.click()
  70 |   }
  71 | 
  72 |   async deleteColor(colorName: string) {
  73 |     await this.clickDeleteChip(colorName)
  74 |     await this.confirmDeleteBtn.click()
  75 |   }
  76 | }
  77 | 
```