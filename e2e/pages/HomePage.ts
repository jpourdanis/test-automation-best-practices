import { Page, Locator } from '@playwright/test'

/** Matches the whole text. A plain string would match a part of it, and ignore case. */
const exactly = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)}$`)

export class HomePage {
  readonly page: Page
  readonly header: Locator
  readonly currentColorText: Locator
  readonly turquoiseBtn: Locator
  readonly redBtn: Locator
  readonly yellowBtn: Locator
  readonly addColorBtn: Locator
  readonly pickerCard: Locator
  readonly pickerNameInput: Locator
  readonly pickerSubmitBtn: Locator
  readonly pickerCancelBtn: Locator
  readonly pickerSaveBtn: Locator
  readonly pickerCloseBtn: Locator
  readonly pickerTitle: Locator
  readonly pickerHexInput: Locator
  readonly pickerLightnessSlider: Locator
  readonly pickerPreviewHex: Locator
  readonly pickerFieldErrors: Locator
  readonly pickerServerError: Locator
  readonly confirmCard: Locator
  readonly confirmDeleteBtn: Locator
  readonly confirmCancelBtn: Locator

  constructor(page: Page) {
    this.page = page
    this.header = page.locator('header')
    this.currentColorText = page.getByText('Current color:')
    // Exact aria-label keeps each color button apart from its "Edit color: X" neighbour
    this.turquoiseBtn = page.getByRole('button', { name: 'Change background to Turquoise', exact: true })
    this.redBtn = page.getByRole('button', { name: 'Change background to Red', exact: true })
    this.yellowBtn = page.getByRole('button', { name: 'Change background to Yellow', exact: true })
    this.addColorBtn = page.getByRole('button', { name: '+ Add color', exact: true })
    this.pickerCard = page.locator('.picker-card')
    this.pickerNameInput = page.getByPlaceholder('e.g. Ocean')
    this.pickerSubmitBtn = page.getByRole('button', { name: 'Add color', exact: true })
    this.pickerCancelBtn = page.locator('.picker-card').getByRole('button', { name: 'Cancel', exact: true })
    this.pickerSaveBtn = page.locator('.picker-card').getByRole('button', { name: 'Save', exact: true })
    // Structural locators below stay valid when the UI language changes
    this.pickerCloseBtn = page.locator('.picker-card .picker-x')
    this.pickerTitle = page.locator('.picker-card h2')
    this.pickerHexInput = page.locator('.picker-card .field input').nth(1)
    this.pickerLightnessSlider = page.locator('.picker-card .lightness-slider')
    this.pickerPreviewHex = page.locator('.picker-card .preview-hex')
    this.pickerFieldErrors = page.locator('.picker-card em.err')
    this.pickerServerError = page.locator('.picker-card .server-error')
    this.confirmCard = page.locator('.confirm-card')
    this.confirmDeleteBtn = page.getByRole('button', { name: 'Delete', exact: true })
    this.confirmCancelBtn = page.locator('.confirm-card').getByRole('button', { name: 'Cancel', exact: true })
  }

  async goto() {
    await this.page.goto('/')
  }

  /** Clicks a chip by its whole visible label, in any language: "Red" must not match "Red Velvet". */
  async clickColorButton(colorName: string) {
    await this.page.locator('button.chip-main', { hasText: exactly(colorName) }).click()
  }

  async openDeleteConfirm(colorName: string) {
    await this.clickEditChip(colorName)
    await this.page.getByRole('button', { name: 'Delete color', exact: true }).click()
  }

  async clickEditChip(colorName: string) {
    await this.page.getByRole('button', { name: `Edit color: ${colorName}`, exact: true }).click()
  }

  async getCurrentColorText(): Promise<string | null> {
    return await this.currentColorText.textContent()
  }

  async openColorPicker() {
    await this.addColorBtn.click()
  }

  async deleteColor(colorName: string) {
    await this.openDeleteConfirm(colorName)
    await this.confirmDeleteBtn.click()
  }
}
