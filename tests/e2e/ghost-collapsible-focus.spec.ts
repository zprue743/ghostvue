import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support'

/*
 * Closing a panel from a button inside it. The browser drops focus to the page
 * when it hides or removes the focused element, so only a real browser shows
 * whether the trigger got it. See "Fix: closing keeps focus" in
 * docs/components/collapsible-spec.md.
 */

async function open(page: Page, playgroundUrl: string, name: string) {
  await page.goto(`${playgroundUrl}/collapsible-focus.html`)
  const region = page.getByRole('region', { name, exact: true })
  return {
    button: region.locator('[data-part="content"] button'),
    panel: region.locator('[data-part="content"]').first(),
    trigger: region.locator('[data-part="trigger"]').first(),
  }
}

test.describe('Collapsible focus on close', () => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    for (const name of [
      'Headless toggle',
      'Headless controlled',
      'Themed toggle',
      'Themed controlled',
      'Single accordion',
      'Multiple accordion',
    ]) {
      test(
        `${name}, motion ${reducedMotion}: focus moves to the trigger`,
        { tag: '@cross-browser' },
        async ({ page, playgroundUrl }) => {
          await page.emulateMedia({ reducedMotion })
          const { button, panel, trigger } = await open(
            page,
            playgroundUrl,
            name,
          )
          await button.focus()
          await page.keyboard.press('Enter')
          await expect(trigger).toBeFocused()
          await expect(panel).toBeHidden()
          await expect(trigger).toBeFocused()
          await expect(trigger).toHaveAttribute('aria-expanded', 'false')

          // The keyboard goes on from the trigger.
          await page.keyboard.press('Enter')
          await expect(trigger).toHaveAttribute('aria-expanded', 'true')
          await expect(panel).toBeVisible()
          await expect(trigger).toBeFocused()
        },
      )
    }
  }

  test(
    'a themed panel moves focus before its closing transition ends',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { button, panel, trigger } = await open(
        page,
        playgroundUrl,
        'Themed toggle',
      )
      await button.focus()
      // The first moment after the update, while the panel still slides.
      const state = await button.evaluate(async (element: HTMLElement) => {
        element.click()
        await new Promise((resolve) => setTimeout(resolve))
        return {
          part: (document.activeElement as HTMLElement).dataset['part'],
          hidden: element.closest('[data-part="content"]')?.matches('[hidden]'),
        }
      })
      expect(state).toEqual({ part: 'trigger', hidden: false })
      await expect(panel).toBeHidden()
      await expect(trigger).toBeFocused()
    },
  )
})
