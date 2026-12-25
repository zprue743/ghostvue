import type { Page } from '@playwright/test'

import { expect, expectNoAxeViolations, playgroundTest } from '../support'

/**
 * Tab order amendment for `GhostPopover`: the content takes the place right
 * after its trigger in the Tab order, portaled or inline, and leaving it with
 * Tab keeps the non-modal popover open. `/overlay-tab-order.html` is a
 * test-only playground fixture with a stop before and after each trigger.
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

playgroundTest.describe('GhostPopover Tab order', () => {
  playgroundTest(
    'Tab and Shift+Tab cross both edges of portaled content and keep it open @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const before = button(page, 'Before portaled popover')
      const trigger = button(page, 'Portaled popover')
      const after = button(page, 'After portaled popover')
      const content = page.getByTestId('portaled-content')
      const note = page.getByRole('textbox', { name: 'Portaled note' })
      const close = button(page, 'Close portaled')

      await before.focus()
      await page.keyboard.press('Tab')
      await expect(trigger).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(content).toBeVisible()
      await expect(note).toBeFocused()

      // First stop -> trigger, trigger -> first stop.
      await page.keyboard.press('Shift+Tab')
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Tab')
      await expect(note).toBeFocused()

      // Between the content's own stops, then last stop -> stop after trigger.
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await expect(content).toBeVisible()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')

      // Stop after trigger -> last stop.
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(note).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    },
  )

  playgroundTest(
    'content of a trigger that is not a Tab stop still sits right after it @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const trigger = button(page, 'Roving popover')
      const after = button(page, 'After roving popover')
      const close = button(page, 'Close roving')

      await button(page, 'Before roving popover').focus()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(close).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    },
  )

  playgroundTest(
    'Escape from the stop after the trigger closes the popover and returns focus to the trigger @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const trigger = button(page, 'Portaled popover')
      const after = button(page, 'After portaled popover')
      const content = page.getByTestId('portaled-content')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(content).toBeVisible()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(content).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()
    },
  )

  playgroundTest(
    'portal=false keeps the same Tab order as portaled content @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const trigger = button(page, 'Inline popover')
      const after = button(page, 'After inline popover')
      const content = page.getByTestId('inline-content')
      const note = page.getByRole('textbox', { name: 'Inline note' })
      const close = button(page, 'Close inline')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(note).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(trigger).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(note).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await expect(content).toBeVisible()
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    },
  )

  playgroundTest(
    'skips content with no stops, portaled and inline @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)

      for (const [triggerName, afterName, contentId] of [
        ['Empty portaled popover', 'After empty popover', 'empty-content'],
        [
          'Empty inline popover',
          'After empty inline popover',
          'empty-inline-content',
        ],
      ] as const) {
        const trigger = button(page, triggerName)
        const after = button(page, afterName)
        const content = page.getByTestId(contentId)

        await trigger.focus()
        await page.keyboard.press('Enter')
        // With no stops the content itself holds focus on open.
        await expect(content).toBeFocused()

        await page.keyboard.press('Tab')
        await expect(after).toBeFocused()
        await expect(content).toBeVisible()

        await page.keyboard.press('Shift+Tab')
        await expect(trigger).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(after).toBeFocused()

        await content.focus()
        await page.keyboard.press('Shift+Tab')
        await expect(trigger).toBeFocused()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')

        await page.keyboard.press('Escape')
        await expect(content).toHaveCount(0)
      }
    },
  )

  playgroundTest(
    'defaultOpen content takes its place after the trigger without moving focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const before = button(page, 'Before default open popover')
      const trigger = button(page, 'Default open popover')
      const action = button(page, 'Default open action')
      const close = button(page, 'Close default open')
      const after = button(page, 'After default open popover')
      const content = page.getByTestId('default-open-content')

      await expect(content).toBeVisible()
      await expect(action).not.toBeFocused()

      await before.focus()
      await page.keyboard.press('Tab')
      await expect(trigger).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(action).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    },
  )

  playgroundTest(
    'reveals an off-screen stop after the trigger @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const trigger = button(page, 'Off-screen popover')
      const close = button(page, 'Close off-screen')
      const farBelow = button(page, 'Far below')

      await trigger.scrollIntoViewIfNeeded()
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(close).toBeFocused()
      await expect(farBelow).not.toBeInViewport()

      await page.keyboard.press('Tab')
      await expect(farBelow).toBeFocused()
      await expect(farBelow).toBeInViewport()
    },
  )

  playgroundTest(
    'nested popovers follow the inline Tab order @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const outerTrigger = button(page, 'Outer popover')
      const closeOuter = button(page, 'Close outer')
      const innerTrigger = button(page, 'Inner popover')
      const innerAction = button(page, 'Inner action')
      const closeInner = button(page, 'Close inner')
      const after = button(page, 'After nested popover')
      const outerContent = page.getByTestId('outer-content')
      const innerContent = page.getByTestId('inner-content')

      await outerTrigger.focus()
      await page.keyboard.press('Enter')
      await expect(closeOuter).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(innerTrigger).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(innerAction).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(closeInner).toBeFocused()

      // The inner trigger is the outer content's last stop, so leaving the
      // inner content continues after the outer trigger.
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await expect(outerContent).toBeVisible()
      await expect(innerContent).toBeVisible()

      await page.keyboard.press('Shift+Tab')
      await expect(closeInner).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(innerAction).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(innerTrigger).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(closeOuter).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(outerTrigger).toBeFocused()

      // Escape still closes one layer at a time.
      await page.keyboard.press('Escape')
      await expect(innerContent).toHaveCount(0)
      await expect(outerContent).toBeVisible()
    },
  )

  playgroundTest(
    'a consumer preventDefault() on the keydown opts out of the routing @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const trigger = button(page, 'Portaled popover')
      const close = button(page, 'Close portaled')
      const after = button(page, 'After portaled popover')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()

      await close.evaluate((element) => {
        element.addEventListener(
          'keydown',
          (event) => {
            if (event instanceof KeyboardEvent && event.key === 'Tab') {
              event.preventDefault()
            }
          },
          { once: true },
        )
      })
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()

      // The next Tab, not prevented, is routed again.
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
    },
  )

  playgroundTest(
    'a named radio group as the last stop counts as one stop @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const trigger = button(page, 'Radio popover')
      const close = button(page, 'Close radio')
      const compact = page.getByRole('radio', { name: 'Compact' })
      const cozy = page.getByRole('radio', { name: 'Cozy' })
      const after = button(page, 'After radio popover')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(close).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(compact).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(cozy).toBeFocused()
      await expect(cozy).toBeChecked()

      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(cozy).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
    },
  )

  playgroundTest(
    'has no axe violations with focus outside the open popover @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoFixture(page, playgroundUrl)
      const trigger = button(page, 'Portaled popover')
      const after = button(page, 'After portaled popover')
      const content = page.getByTestId('portaled-content')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await expect(content).toBeVisible()
      await expectNoAxeViolations(page)
    },
  )
})
