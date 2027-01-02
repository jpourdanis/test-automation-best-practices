import { Page } from '@playwright/test'
import { ColorPickerDialog } from '../components/ColorPickerDialog'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { HomeLocators } from '../locators/home.locators'

/** User actions on the home page, with its two dialogs as components. Selectors live in e2e/locators. */
export class HomePage extends HomeLocators {
  readonly picker: ColorPickerDialog
  readonly confirmDialog: ConfirmDialog

  constructor(page: Page) {
    super(page)
    this.picker = new ColorPickerDialog(page)
    this.confirmDialog = new ConfirmDialog(page)
  }

  async goto() {
    await this.page.goto('/')
  }

  async clickColorButton(colorName: string) {
    await this.colorChip(colorName).click()
  }

  async clickEditChip(colorName: string) {
    await this.editColorButton(colorName).click()
  }

  async openColorPicker() {
    await this.addColorBtn.click()
  }

  async openDeleteConfirm(colorName: string) {
    await this.clickEditChip(colorName)
    await this.picker.requestDelete()
  }

  async deleteColor(colorName: string) {
    await this.openDeleteConfirm(colorName)
    await this.confirmDialog.confirm()
  }
}
