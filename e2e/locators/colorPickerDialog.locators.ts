import { Page, Locator } from '@playwright/test'

/** Selectors of the dialog that adds and edits colors. */
export class ColorPickerDialogLocators {
  readonly page: Page
  readonly card: Locator
  readonly title: Locator
  readonly nameInput: Locator
  readonly hexInput: Locator
  readonly lightnessSlider: Locator
  readonly previewHex: Locator
  readonly fieldErrors: Locator
  readonly serverError: Locator
  readonly submitBtn: Locator
  readonly saveBtn: Locator
  readonly cancelBtn: Locator
  readonly closeBtn: Locator
  readonly deleteBtn: Locator

  constructor(page: Page) {
    this.page = page
    this.card = page.locator('.picker-card')

    this.nameInput = this.card.getByPlaceholder('e.g. Ocean')
    this.submitBtn = this.card.getByRole('button', { name: 'Add color', exact: true })
    this.saveBtn = this.card.getByRole('button', { name: 'Save', exact: true })
    this.cancelBtn = this.card.getByRole('button', { name: 'Cancel', exact: true })
    this.deleteBtn = this.card.getByRole('button', { name: 'Delete color', exact: true })

    // Structural locators below stay valid when the UI language changes
    this.closeBtn = this.card.locator('.picker-x')
    this.title = this.card.locator('h2')
    this.hexInput = this.card.locator('.field input').nth(1)
    this.lightnessSlider = this.card.locator('.lightness-slider')
    this.previewHex = this.card.locator('.preview-hex')
    this.fieldErrors = this.card.locator('em.err')
    this.serverError = this.card.locator('.server-error')
  }
}
