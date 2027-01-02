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
  readonly primaryBtn: Locator
  readonly wheel: Locator
  readonly backdrop: Locator

  constructor(page: Page) {
    this.page = page
    this.card = page.getByTestId('color-picker')
    // The area around the card: a click on it closes the dialog
    this.backdrop = page.getByTestId('picker-backdrop')

    // Accessible names (English UI)
    this.submitBtn = this.card.getByRole('button', { name: 'Add color', exact: true })
    this.saveBtn = this.card.getByRole('button', { name: 'Save', exact: true })
    this.cancelBtn = this.card.getByRole('button', { name: 'Cancel', exact: true })

    // Test ids stay valid when the UI language changes
    this.primaryBtn = this.card.getByTestId('picker-submit')
    this.deleteBtn = this.card.getByTestId('picker-delete')
    this.closeBtn = this.card.getByTestId('picker-close')
    this.title = this.card.getByTestId('picker-title')
    this.wheel = this.card.getByTestId('color-wheel')
    this.nameInput = this.card.getByTestId('picker-name')
    this.hexInput = this.card.getByTestId('picker-hex')
    this.lightnessSlider = this.card.getByTestId('picker-lightness')
    this.previewHex = this.card.getByTestId('picker-preview-hex')
    this.fieldErrors = this.card.getByTestId('picker-field-error')
    this.serverError = this.card.getByTestId('picker-server-error')
  }
}
