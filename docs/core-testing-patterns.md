[← Back to README](../README.md)

# Part 1 — Core Framework & Test Design

Patterns 1–5: Page Object Model (POM), BDD with Cucumber, avoiding static waits, data-driven testing, and random data generation with Faker.js.

---

## 1. Page Object Model (POM)

**Files:** [`e2e/pages/HomePage.ts`](../e2e/pages/HomePage.ts) · [`e2e/baseFixtures.ts`](../e2e/baseFixtures.ts) · [`e2e/tests/pom-refactored.spec.ts`](../e2e/tests/pom-refactored.spec.ts)

**The problem:** Selectors hardcoded across 50 test files. One UI redesign breaks dozens of tests — you spend days hunting them down.

**The solution:** Define every selector once inside a class. Register it as a Playwright fixture so tests get a pre-wired instance, no manual `new` calls needed.

**Why it matters:**

- One selector change = one file change
- Tests read like user stories: `homePage.clickColorButton('Red')` is immediately understood by non-engineers
- Fixtures eliminate boilerplate `beforeEach(() => new HomePage(page))` blocks

```typescript
// e2e/pages/HomePage.ts
import { Page, Locator } from '@playwright/test'

export class HomePage {
  readonly page: Page
  readonly header: Locator
  readonly currentColorText: Locator
  readonly turquoiseBtn: Locator
  readonly redBtn: Locator
  readonly yellowBtn: Locator
  readonly addColorBtn: Locator
  readonly pickerCard: Locator
  readonly confirmCard: Locator
  readonly confirmDeleteBtn: Locator

  constructor(page: Page) {
    this.page = page
    this.header = page.locator('header')
    this.currentColorText = page.getByText('Current color:')
    // Exact aria-label prevents matching the chip-x "Remove color: X" buttons
    this.turquoiseBtn = page.getByRole('button', { name: 'Change background to Turquoise', exact: true })
    this.redBtn = page.getByRole('button', { name: 'Change background to Red', exact: true })
    this.yellowBtn = page.getByRole('button', { name: 'Change background to Yellow', exact: true })
    this.addColorBtn = page.getByRole('button', { name: '+ Add color', exact: true })
    this.pickerCard = page.locator('.picker-card')
    this.confirmCard = page.locator('.confirm-card')
    this.confirmDeleteBtn = page.getByRole('button', { name: 'Delete', exact: true })
  }

  async goto() {
    await this.page.goto('/')
  }

  async clickColorButton(colorName: string) {
    await this.page.locator('button.chip-main', { hasText: colorName }).click()
  }

  async clickDeleteChip(colorName: string) {
    await this.page.getByRole('button', { name: `Remove color: ${colorName}`, exact: true }).click()
  }
}
```

```typescript
// e2e/baseFixtures.ts — register once, use everywhere
export const test = baseTest.extend<{ homePage: HomePage; allureBddMapper: void }>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page))
  }
  // ... coverage collection and logging fixtures
})
```

```typescript
// e2e/tests/pom-refactored.spec.ts
import { test, expect } from '../baseFixtures'
import { convertHexToRGB } from '../helper'

const colors = [
  { name: 'Turquoise', hex: '1abc9c' },
  { name: 'Red', hex: 'e74c3c' },
  { name: 'Yellow', hex: 'f1c40f' }
]

test.describe('POM Refactored: Background color tests', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto()
  })

  for (const color of colors) {
    test(`verify ${color.name} (#${color.hex}) is applied as the background color`, async ({ homePage }) => {
      await homePage.clickColorButton(color.name)
      await expect(homePage.currentColorText).toContainText(color.hex)

      const rgb = convertHexToRGB(`#${color.hex}`)
      await expect(homePage.header).toHaveCSS('background-color', `rgb(${rgb.red}, ${rgb.green}, ${rgb.blue})`)
    })
  }
})
```

```bash
npx playwright test e2e/tests/pom-refactored.spec.ts
```

---

## 2. Behavior-Driven Development (BDD) with Cucumber

**Files:** [`e2e/features/home.feature`](../e2e/features/home.feature) · [`e2e/features/error-handling.feature`](../e2e/features/error-handling.feature) · [`e2e/features/i18n.feature`](../e2e/features/i18n.feature) · [`e2e/features/color-picker.feature`](../e2e/features/color-picker.feature) · [`e2e/features/edit-color.feature`](../e2e/features/edit-color.feature) · [`e2e/tests/bdd.spec.ts`](../e2e/tests/bdd.spec.ts)

**The problem:** Automated tests are written in TypeScript that Product Managers, Business Analysts, and QA leads cannot read. Requirements and tests drift apart silently.

**The solution:** Express tests in plain English (Gherkin) using `playwright-bdd` to compile `.feature` files into native Playwright tests. Five feature files cover distinct areas: background color theming, adding a color, editing and deleting a color, API error resilience, and language switching.

**Why it matters:**

- **Living documentation** — feature files are the executable source of truth for requirements; they can't go stale
- **Improved collaboration** — PMs can write or review scenarios without touching TypeScript
- **Reusability** — step definitions reuse the same Page Object Models as regular tests

```gherkin
# e2e/features/home.feature
@epic:UI_Components
@feature:Theming
Feature: Home Page Background Color
  As a user
  I want to change the background color
  So that I can customize my viewing experience

  @story:Background_Color_Customization
  @severity:normal
  @jira:UI-456
  Scenario Outline: Change background color
    Given I am on the home page
    When I click the "<color>" color button
    Then the active color text should be "<hex>"
    And the background color should be "<rgb>"

    Examples:
      | color     | hex     | rgb               |
      | Turquoise | #1abc9c | rgb(26, 188, 156) |
      | Red       | #e74c3c | rgb(231, 76, 60)  |
      | Yellow    | #f1c40f | rgb(241, 196, 15) |
```

```typescript
// e2e/tests/bdd.spec.ts — step definitions
const { Given, When, Then } = createBdd()
let homePage: HomePage

Given('I am on the home page', async ({ page }) => {
  homePage = new HomePage(page)
  await homePage.goto()
})

When('I click the {string} color button', async ({}, color: string) => {
  await homePage.clickColorButton(color)
})

Then('the active color text should be {string}', async ({}, hex: string) => {
  await expect(homePage.currentColorText).toContainText(hex)
})

Then('the background color should be {string}', async ({}, rgb: string) => {
  await expect(homePage.header).toHaveCSS('background-color', rgb)
})

// Error-handling steps — mock must be registered before navigation
Given('the API returns a server error for the colors list', async ({ page }) => {
  await page.route('**/api/colors', (route) => route.fulfill({ status: 500 }))
})

// i18n steps
When('I select the language {string}', async ({}, code: string) => {
  await homePage.page.selectOption('select', code)
})

Then('the {string} button label should be {string}', async ({}, _color: string, label: string) => {
  await expect(homePage.page.locator('button.chip-main', { hasText: label })).toBeVisible()
})
```

```bash
npm run test:bdd
```

---

## 3. Avoiding Static Waits

**File:** [`e2e/tests/visual.spec.ts`](../e2e/tests/visual.spec.ts)

**The problem:** `page.waitForTimeout(2000)` has two failure modes — too short on a slow CI runner, too long on a fast local machine. The test becomes non-deterministic.

**The solution:** Synchronise against the actual network event with `waitForResponse`. It resolves the moment the response arrives — no wasted time, no false failures.

```typescript
// e2e/tests/visual.spec.ts
test('should display all core elements and handle button interaction', async ({ homePage, page }) => {
  await expect(homePage.header).toBeVisible()
  await expect(homePage.turquoiseBtn).toBeVisible()
  await expect(homePage.redBtn).toBeVisible()
  await expect(homePage.yellowBtn).toBeVisible()

  // ✅ Register listener BEFORE the action — deterministic, no static waits
  const responsePromise = page.waitForResponse(
    (resp) => resp.url().includes('/api/colors/Yellow') && resp.status() === 200
  )
  await homePage.clickColorButton('Yellow')
  await responsePromise

  await expect(homePage.currentColorText).toContainText('#f1c40f')
  await expect(homePage.header).toHaveCSS('background-color', 'rgb(241, 196, 15)')
})
```

> [!NOTE]
> Always register `waitForResponse` **before** the action that triggers the request. Playwright sets up the listener first; the click fires second.

---

## 4. Data-Driven Testing

**File:** [`e2e/tests/data-driven.spec.ts`](../e2e/tests/data-driven.spec.ts)

**The problem:** Testing three colors by copy-pasting the same test block three times. Add a fourth color and you have four places to maintain the same assertion logic.

**The solution:** Define data once, loop to generate tests. Adding a new case is one line in the data array.

```typescript
// e2e/tests/data-driven.spec.ts
import { test, expect } from '../baseFixtures'

const testData = [
  { name: 'Turquoise', expectedHex: '#1abc9c', expectedRgb: 'rgb(26, 188, 156)' },
  { name: 'Red', expectedHex: '#e74c3c', expectedRgb: 'rgb(231, 76, 60)' },
  { name: 'Yellow', expectedHex: '#f1c40f', expectedRgb: 'rgb(241, 196, 15)' }
]

test.describe('Data-Driven Testing', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto()
  })

  for (const data of testData) {
    test(`changing color to ${data.name} should reflect in UI and DOM`, async ({ homePage }) => {
      await homePage.clickColorButton(data.name)
      await expect(homePage.currentColorText).toContainText(data.expectedHex)
      await expect(homePage.header).toHaveCSS('background-color', data.expectedRgb)
    })
  }
})
```

```bash
npx playwright test e2e/tests/data-driven.spec.ts
```

---

## 5. Random Data Generation with faker.js

**File:** [`e2e/tests/random-data.spec.ts`](../e2e/tests/random-data.spec.ts)

**The problem:** Hardcoded color names collide when tests run in parallel against a shared database. Static data never exercises edge cases like special characters or very long strings.

**The solution:** Generate unique, realistic data at runtime with `@faker-js/faker`. Randomness naturally discovers edge cases over repeated runs.

```typescript
// e2e/tests/random-data.spec.ts
import { test, expect } from '../baseFixtures'
import { faker } from '@faker-js/faker'

test.describe('Random Data Testing with faker.js', () => {
  let createdColorName: string | null = null

  test.afterEach(async ({ request }) => {
    if (createdColorName) {
      await request.delete(`/api/colors/${createdColorName}`).catch(() => {})
      createdColorName = null
    }
  })

  test('should create dynamic random color via API and verify through UI', async ({ homePage, page, request }) => {
    const randomColorName = faker.string.alphanumeric(15)
    const randomHex = faker.color.rgb({ format: 'hex' })
    const newColor = { name: randomColorName, hex: randomHex }
    createdColorName = newColor.name

    // 1. Arrange — API setup, no UI needed
    const createResponse = await request.post('/api/colors', { data: newColor })
    expect(createResponse.ok()).toBeTruthy()

    // 2. Act — navigate and interact with the UI
    await homePage.goto()
    const customBtn = page.getByRole('button', {
      name: `Change background to ${newColor.name}`,
      exact: true
    })
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/colors/${encodeURIComponent(newColor.name)}`) && resp.status() === 200
    )
    await customBtn.click()
    await responsePromise

    // 3. Assert
    await expect(homePage.currentColorText).toContainText(newColor.hex)
  })
})
```

```bash
npx playwright test e2e/tests/random-data.spec.ts
```

---

[← Back to README](../README.md) · Next: [Part 2 — Comprehensive Test Coverage](./test-coverage-strategies.md)
