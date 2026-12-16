import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Asserts that the locator receives keyboard focus. Prefer this over scattered
 * `toBeFocused` calls so focus regressions read consistently in e2e output.
 */
export async function expectFocus(locator: Locator): Promise<void> {
  await expect(locator).toBeFocused()
}

/**
 * Dispatches a key sequence in order. Modifiers use Playwright names such as
 * `Shift+Tab` rather than holding keys separately.
 */
export async function pressSequence(
  page: Page,
  keys: readonly string[],
): Promise<void> {
  for (const key of keys) {
    await page.keyboard.press(key)
  }
}

/**
 * Adds a focusable button directly before and after the example stage on the
 * playground examples page (`[data-testid="ghost-example-stage"]`) and
 * returns locators for both. Roving-focus specs Tab from one into a composite
 * and Shift+Tab back from the other, so the single-Tab-stop assertions do not
 * depend on the page chrome around the example or on where an engine sends
 * focus after the last tabbable element. The stage's parent never re-renders
 * after mount, so the extra siblings do not disturb Vue's patching.
 */
export async function addFocusSentinels(
  page: Page,
): Promise<{ before: Locator; after: Locator }> {
  await page.getByTestId('ghost-example-stage').evaluate((stage) => {
    for (const [position, label] of [
      ['beforebegin', 'Focus sentinel before'],
      ['afterend', 'Focus sentinel after'],
    ] as const) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      stage.insertAdjacentElement(position, button)
    }
  })
  return {
    before: page.getByRole('button', { name: 'Focus sentinel before' }),
    after: page.getByRole('button', { name: 'Focus sentinel after' }),
  }
}
