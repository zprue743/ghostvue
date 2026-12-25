import type { Page } from '@playwright/test'

import { expect, playgroundTest } from '../support'

/**
 * Tab order amendment for `GhostHoverCard`: the card takes the place right
 * after its trigger in the Tab order, so its links are keyboard reachable
 * with the default portal. Tab never closes the card directly; it closes
 * `closeDelay` (200ms in the fixture) after focus and pointer leave both the
 * trigger and the card. `/overlay-tab-order.html` is a test-only fixture.
 */
async function gotoFixture(page: Page, playgroundUrl: string): Promise<void> {
  await page.goto(`${playgroundUrl}/overlay-tab-order.html`)
  await expect(
    page.getByRole('heading', { name: 'Overlay Tab order fixture' }),
  ).toBeVisible()
}

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

/** Longer than the fixture's 200ms `closeDelay`, to show the card stayed. */
const PAST_CLOSE_DELAY = 500

for (const variant of [
  {
    label: 'portaled',
    prefix: '',
    trigger: 'Hover card profile',
    contentId: 'hover-content',
    first: 'View profile',
    last: 'Follow',
  },
  {
    label: 'portal=false',
    prefix: 'inline ',
    trigger: 'Inline hover card profile',
    contentId: 'hover-inline-content',
    first: 'View inline profile',
    last: 'Follow inline',
  },
] as const) {
  playgroundTest.describe(`GhostHoverCard Tab order (${variant.label})`, () => {
    function parts(page: Page) {
      return {
        before: button(page, `Before ${variant.prefix}hover card`),
        trigger: button(page, variant.trigger),
        after: button(page, `After ${variant.prefix}hover card`),
        content: page.getByTestId(variant.contentId),
        first: page.getByRole('link', { name: variant.first, exact: true }),
        last: page.getByRole('link', { name: variant.last, exact: true }),
      }
    }

    playgroundTest(
      'Tab from the focused trigger enters the open card @cross-browser',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const { before, trigger, content, first } = parts(page)

        await before.focus()
        await page.keyboard.press('Tab')
        await expect(trigger).toBeFocused()
        await expect(content).toBeVisible()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')

        await page.keyboard.press('Tab')
        await expect(first).toBeFocused()
        await page.waitForTimeout(PAST_CLOSE_DELAY)
        await expect(content).toBeVisible()
      },
    )

    playgroundTest(
      'Escape in the card returns focus to the trigger and the card stays closed @cross-browser',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const { trigger, after, content, first } = parts(page)

        await trigger.focus()
        await expect(content).toBeVisible()
        await page.keyboard.press('Tab')
        await expect(first).toBeFocused()

        await page.keyboard.press('Escape')
        await expect(trigger).toBeFocused()
        await expect(content).toHaveCount(0)
        await page.waitForTimeout(PAST_CLOSE_DELAY)
        await expect(content).toHaveCount(0)
        await page.keyboard.press('Tab')
        await expect(after).toBeFocused()
      },
    )

    playgroundTest(
      'the card closes after its focused link is removed @cross-browser',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const { trigger, content, first } = parts(page)

        await trigger.focus()
        await expect(content).toBeVisible()
        await page.keyboard.press('Tab')
        await expect(first).toBeFocused()
        await first.evaluate((element) => {
          element.remove()
        })
        await expect(content).toHaveCount(0)
      },
    )

    playgroundTest(
      'Tab from the last stop reaches the stop after the trigger and the card closes after closeDelay @cross-browser',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const { trigger, after, content, last } = parts(page)

        await trigger.focus()
        await expect(content).toBeVisible()
        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')
        await expect(last).toBeFocused()

        await page.keyboard.press('Tab')
        await expect(after).toBeFocused()
        await expect(content).toHaveCount(0)
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      },
    )

    playgroundTest(
      'Shift+Tab from the first stop returns to the trigger with the card open @cross-browser',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const { trigger, content, first } = parts(page)

        await trigger.focus()
        await expect(content).toBeVisible()
        await page.keyboard.press('Tab')
        await expect(first).toBeFocused()

        await page.keyboard.press('Shift+Tab')
        await expect(trigger).toBeFocused()
        await page.waitForTimeout(PAST_CLOSE_DELAY)
        await expect(content).toBeVisible()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      },
    )

    playgroundTest(
      'Tab before openDelay moves on without entering the card @cross-browser',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const { before, trigger, after, content } = parts(page)

        await before.focus()
        // Two presses back to back: the 300ms openDelay has not elapsed.
        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')
        await expect(after).toBeFocused()
        await page.waitForTimeout(PAST_CLOSE_DELAY)
        await expect(content).toHaveCount(0)
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      },
    )
  })
}

playgroundTest.describe('GhostHoverCard Tab order (no stops)', () => {
  playgroundTest(
    'Tab from the trigger of a card with no stops keeps the browser default and the card closes @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const trigger = button(page, 'Empty hover card')
      const after = button(page, 'After empty hover card')
      const content = page.getByTestId('hover-empty-content')

      await trigger.focus()
      await expect(content).toBeVisible()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await expect(content).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    },
  )
})
