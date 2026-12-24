import { expect, expectNoAxeViolations, playgroundTest } from '../support'

/**
 * `GhostHoverCardTrigger` and `GhostTooltipTrigger` rendered as native links.
 * Neither trigger acts on click, so a link has to stay a link: announced as
 * one, reached by its own Tab stop, and followed on Enter.
 * `/hover-triggers.html` is a test-only fixture whose links reload it with a
 * `visited` query string.
 */
for (const variant of [
  {
    component: 'GhostHoverCardTrigger',
    before: 'Before hover card link',
    link: 'Profile',
    contentId: 'card-content',
    visited: 'profile',
    disabledLink: 'Archive',
    disabledContentId: 'disabled-card-content',
    disabledVisited: 'archive',
  },
  {
    component: 'GhostTooltipTrigger',
    before: 'Before tooltip link',
    link: 'Changelog',
    contentId: 'tooltip-content',
    visited: 'changelog',
    disabledLink: 'Drafts',
    disabledContentId: 'disabled-tooltip-content',
    disabledVisited: 'drafts',
  },
] as const) {
  playgroundTest.describe(`${variant.component} as a link`, () => {
    playgroundTest(
      'is found as a link, opens on focus, and navigates on Enter',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/hover-triggers.html`)
        const link = page.getByRole('link', { name: variant.link, exact: true })
        const content = page.getByTestId(variant.contentId)

        await expect(link).toBeVisible()
        await expect(
          page.getByRole('button', { name: variant.link, exact: true }),
        ).toHaveCount(0)
        await expectNoAxeViolations(page)

        await page.getByRole('button', { name: variant.before }).focus()
        await page.keyboard.press('Tab')
        await expect(link).toBeFocused()
        await expect(content).toBeVisible()
        await expect(link).toHaveAttribute('data-state', 'open')
        // The trigger is in scope; portaled content sits outside landmarks.
        await expectNoAxeViolations(page, { include: 'main' })

        await page.keyboard.press('Enter')
        await expect(page).toHaveURL(new RegExp(`visited=${variant.visited}$`))
      },
    )

    playgroundTest(
      'disabled stops the content and leaves the link working',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/hover-triggers.html`)
        const link = page.getByRole('link', {
          name: variant.disabledLink,
          exact: true,
        })

        await link.hover()
        await link.focus()
        await expect(link).toBeFocused()
        // Longer than the enabled triggers' 100ms delay; this one has none.
        await page.waitForTimeout(300)
        await expect(page.getByTestId(variant.disabledContentId)).toHaveCount(0)

        await page.keyboard.press('Enter')
        await expect(page).toHaveURL(
          new RegExp(`visited=${variant.disabledVisited}$`),
        )
      },
    )
  })
}
