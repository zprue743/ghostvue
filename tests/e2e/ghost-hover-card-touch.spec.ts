import { exampleUrl, expect, playgroundTest } from '../support'

/**
 * What a tap does to a `GhostHoverCard` trigger, recorded in the hover card
 * spec under "Mobile and touch" and "Link tap amendment": a tap on a link never
 * opens its card, and a tap on a button opens it through focus.
 */

/** Past the default 700ms `openDelay`, for cards that must stay closed. */
const PAST_OPEN_DELAY = 1000

playgroundTest.describe(
  'GhostHoverCard on a touch screen',
  { tag: '@cross-browser' },
  () => {
    playgroundTest.use({ hasTouch: true })

    playgroundTest(
      'a tap on a button trigger focuses it, which opens the card after openDelay',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/hover-triggers.html`)
        const trigger = page.getByRole('button', { name: 'Button preview' })
        const content = page.getByTestId('touch-button-content')

        await trigger.tap()
        await expect(trigger).toBeFocused()
        await expect(content).toBeVisible()
      },
    )

    playgroundTest(
      'a tap on a link that loads another page shows no card',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/hover-triggers.html`)

        await page.getByRole('link', { name: 'Link preview' }).tap()
        await expect(page).toHaveURL(/visited=touch$/)
        await page.waitForTimeout(PAST_OPEN_DELAY)
        await expect(page.getByTestId('touch-link-content')).toHaveCount(0)
      },
    )

    for (const { name, contentId } of [
      { name: 'Route preview', contentId: 'touch-route-content' },
      { name: 'Component preview', contentId: 'touch-component-content' },
    ]) {
      playgroundTest(
        `a tap on a link that keeps the page shows no card (${name})`,
        async ({ page, playgroundUrl }) => {
          await page.goto(`${playgroundUrl}/hover-triggers.html`)
          const trigger = page.getByRole('link', { name })
          const content = page.getByTestId(contentId)

          // Visible focus elsewhere first, which must not rub off on the tap.
          await page.getByRole('button', { name: 'Button preview' }).focus()
          await page.keyboard.press('Shift+Tab')
          await trigger.tap()
          await expect(trigger).toBeFocused()
          await page.waitForTimeout(PAST_OPEN_DELAY)
          await expect(content).toHaveCount(0)
          await expect(page).toHaveURL(/hover-triggers\.html$/)
        },
      )
    }

    playgroundTest(
      'a tapped link still opens its card for a mouse and for the keyboard',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/hover-triggers.html`)
        const trigger = page.getByRole('link', { name: 'Route preview' })
        const content = page.getByTestId('touch-route-content')

        await trigger.tap()
        await expect(trigger).toBeFocused()

        // The focus the tap left does not keep the card open after the mouse.
        // WebKit leaves its mouse where the tap was, so move it away first.
        await page.mouse.move(0, 0)
        await trigger.hover()
        await expect(content).toBeVisible()
        await page.mouse.move(0, 0)
        await expect(trigger).toBeFocused()
        await expect(content).toHaveCount(0)

        await page.keyboard.press('Tab')
        await expect(trigger).not.toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(trigger).toBeFocused()
        await expect(content).toBeVisible()
      },
    )

    playgroundTest(
      'the documented pattern shows the card details in a popover on a tap',
      async ({ page, playgroundUrl }) => {
        await page.goto(exampleUrl(playgroundUrl, 'hover-card/touch'))
        const details = page.getByRole('dialog', {
          name: 'Details for Marcus Chen',
        })

        await page
          .getByRole('button', { name: 'Details for Marcus Chen' })
          .tap()
        await expect(details).toBeVisible()
        await expect(details).toContainText('Accessibility engineer')
      },
    )
  },
)

playgroundTest.describe('GhostHoverCard and a slow tap', () => {
  playgroundTest.use({ hasTouch: true })

  // Playwright's own `tap()` cannot hold, so this one drives Chromium directly.
  playgroundTest(
    'a tap on a link that outlasts openDelay shows no card',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/hover-triggers.html`)
      const trigger = page.getByRole('link', { name: 'Quick preview' })
      const content = page.getByTestId('touch-quick-content')
      const box = await trigger.boundingBox()
      if (!box) throw new Error('The link has no box')
      const client = await page.context().newCDPSession(page)

      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: box.x + 10, y: box.y + box.height / 2 }],
      })
      await page.waitForTimeout(200)
      await expect(content).toHaveCount(0)
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
      await expect(trigger).toBeFocused()
      await page.waitForTimeout(200)
      await expect(content).toHaveCount(0)
    },
  )
})
