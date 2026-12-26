import type { Page } from '@playwright/test'

import { expect, expectNoAxeViolations, playgroundTest } from '../support'

/*
 * Links that the config provider's `resolveLink` hands to Vue Router, and the
 * same links as native anchors.
 */

const modes = [
  ['Vue Router', '/router-links.html#/reports?page='],
  ['native anchors', '/router-links.html?native&page='],
] as const

const pager = (page: Page) =>
  page.getByRole('navigation', { name: 'Report pages' })

async function expectPage(page: Page, number: number): Promise<void> {
  await expect(
    page.getByRole('heading', { name: `Reports, page ${String(number)}` }),
  ).toBeVisible()
  await expect(pager(page).locator('[aria-current]')).toHaveText([
    String(number),
  ])
  await expect(page).toHaveURL(new RegExp(`page=${String(number)}$`))
}

for (const [mode, path] of modes) {
  playgroundTest.describe(`Page links with ${mode}`, () => {
    playgroundTest(
      'a link goes to its page and Back returns @cross-browser',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}${path}4`)
        await expectPage(page, 4)

        await pager(page).getByRole('link', { name: 'Next page' }).click()
        await expectPage(page, 5)
        const last = pager(page).getByRole('link', { name: 'Page 12' })
        await last.focus()
        await page.keyboard.press('Enter')
        await expectPage(page, 12)

        await page.goBack()
        await expectPage(page, 5)
        await page.goBack()
        await expectPage(page, 4)
      },
    )

    playgroundTest(
      'an edge has no address and stays reachable @cross-browser',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}${path}2`)
        const first = pager(page).getByRole('link', { name: 'First page' })
        const previous = pager(page).getByRole('link', {
          name: 'Previous page',
        })
        await previous.focus()
        await page.keyboard.press('Enter')
        await expectPage(page, 1)
        // A new document starts over; the router replaces the focused link.
        if (mode === 'Vue Router') {
          await expect(pager(page).locator('[aria-current]')).toBeFocused()
        }

        for (const edge of [first, previous]) {
          await expect(edge).not.toHaveAttribute('href')
          await expect(edge).toHaveAttribute('aria-disabled', 'true')
          await edge.focus()
          await expect(edge).toBeFocused()
          await page.keyboard.press('Enter')
        }
        await expectPage(page, 1)
      },
    )

    playgroundTest(
      'a modified click opens a new tab and leaves this page',
      async ({ context, page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}${path}4`)
        const opened = context.waitForEvent('page')
        await pager(page)
          .getByRole('link', { name: 'Page 5' })
          .click({ modifiers: ['ControlOrMeta'] })
        await expectPage(await opened, 5)
        await expectPage(page, 4)
      },
    )

    playgroundTest(
      'a followed breadcrumb link closes the list, a modified click does not @cross-browser',
      async ({ context, page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}${path}4`)
        const trigger = page.getByRole('button', { name: 'Parent pages' })
        const home = page.getByRole('link', { name: 'Home' })
        await trigger.click()
        // The router marks `/reports` on `/reports?page=4`; an ancestor is not
        // the current page.
        await expect(
          page.getByRole('link', { name: 'Reports', exact: true }),
        ).not.toHaveAttribute('aria-current')

        const opened = context.waitForEvent('page')
        await home.click({ modifiers: ['ControlOrMeta'] })
        await (await opened).close()
        await expect(home).toBeVisible()
        await expectPage(page, 4)

        await home.click()
        await expect(page).toHaveURL(/(\/|folder=)home$/)
        await expect(home).toBeHidden()
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
        // A new document starts over; the router keeps this one.
        if (mode === 'Vue Router') await expect(trigger).toBeFocused()
      },
    )

    playgroundTest(
      'links look like the buttons and pass axe',
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}${path}1`)
        await expectPage(page, 1)
        const link = pager(page).getByRole('link', { name: 'Page 2' })
        await expect(link).toHaveCSS('text-decoration-line', 'none')
        await expect(link).toHaveCSS('display', 'inline-flex')
        await expectNoAxeViolations(page)
      },
    )
  })
}
