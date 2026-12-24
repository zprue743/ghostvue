import { exampleUrl, expect, playgroundTest } from '../support'

/**
 * What a tap does to a `GhostHoverCard` trigger, recorded in the hover card
 * spec under "Mobile and touch". The card has no touch behavior of its own: a
 * tap's pointer enters and leaves at once, so only focus can open it.
 */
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
        // Past the 700ms default openDelay on the page the link led to.
        await page.waitForTimeout(1000)
        await expect(page.getByTestId('touch-link-content')).toHaveCount(0)
      },
    )

    playgroundTest(
      'a tap on a link that keeps the page focuses it, which opens the card after openDelay',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/hover-triggers.html`)
        const trigger = page.getByRole('link', { name: 'Route preview' })

        await trigger.tap()
        await expect(trigger).toBeFocused()
        await expect(page.getByTestId('touch-route-content')).toBeVisible()
        await expect(page).toHaveURL(/hover-triggers\.html$/)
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
