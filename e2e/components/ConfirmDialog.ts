import { ConfirmDialogLocators } from '../locators/confirmDialog.locators'

/** User actions in the delete confirmation. */
export class ConfirmDialog extends ConfirmDialogLocators {
  async confirm() {
    await this.deleteBtn.click()
  }
}
