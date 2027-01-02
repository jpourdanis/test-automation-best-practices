import { Page, Locator } from '@playwright/test'

/** Selectors of the delete confirmation. */
export class ConfirmDialogLocators {
  readonly page: Page
  readonly card: Locator
  readonly deleteBtn: Locator
  readonly cancelBtn: Locator

  constructor(page: Page) {
    this.page = page
    this.card = page.getByTestId('confirm-dialog')
    this.deleteBtn = this.card.getByTestId('confirm-accept')
    this.cancelBtn = this.card.getByRole('button', { name: 'Cancel', exact: true })
  }
}
