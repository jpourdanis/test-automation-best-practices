import { Page, Locator } from '@playwright/test'

/** Matches the whole text. A plain string would match a part of it, and ignore case. */
const exactly = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)}$`)

/**
 * Selectors of the home page itself. The dialogs have their own locator files.
 * No actions or assertions here: those belong to HomePage and to the specs.
 */
export class HomeLocators {
  readonly page: Page

  readonly header: Locator
  readonly currentColorText: Locator
  readonly turquoiseBtn: Locator
  readonly redBtn: Locator
  readonly yellowBtn: Locator
  readonly addColorBtn: Locator

  constructor(page: Page) {
    this.page = page

    this.header = page.locator('header')
    this.currentColorText = page.getByText('Current color:')
    this.turquoiseBtn = this.changeBackgroundButton('Turquoise')
    this.redBtn = this.changeBackgroundButton('Red')
    this.yellowBtn = this.changeBackgroundButton('Yellow')
    this.addColorBtn = page.getByRole('button', { name: '+ Add color', exact: true })
  }

  /** The chip that applies a color (English UI). The exact name keeps it apart from "Edit color: X". */
  changeBackgroundButton(colorName: string): Locator {
    return this.page.getByRole('button', { name: `Change background to ${colorName}`, exact: true })
  }

  /** The pencil button of a color chip (English UI). */
  editColorButton(colorName: string): Locator {
    return this.page.getByRole('button', { name: `Edit color: ${colorName}`, exact: true })
  }

  /** A chip by its whole visible label, in any language: "Red" must not match "Red Velvet". */
  colorChip(label: string): Locator {
    return this.page.locator('button.chip-main', { hasText: exactly(label) })
  }
}
