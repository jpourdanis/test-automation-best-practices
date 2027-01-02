import { ColorPickerDialogLocators } from '../locators/colorPickerDialog.locators'

/** User actions in the color picker dialog. */
export class ColorPickerDialog extends ColorPickerDialogLocators {
  /** Asks to delete the edited color, which opens the confirmation. */
  async requestDelete() {
    await this.deleteBtn.click()
  }
}
