import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The board/one-issue-several-views example, and the rules of
 * docs/plans/workspace-views.md: one issue in a chart, on a board and in a
 * schedule. `issue-views.html` runs the example with the browser's history, so
 * Back, Forward and the address here are the real ones.
 */

const status = (page: Page) => page.getByRole('status').first()
const bar = (page: Page, name: string) =>
  page.getByRole('gridcell', { name: `Hours left, ${name}` })
const card = (page: Page, id: string) => page.locator(`[data-card-id="${id}"]`)
const row = (page: Page, title: string) =>
  page.getByRole('row', { name: new RegExp(title) })
const heading = (page: Page, name: string) =>
  page.getByRole('heading', { name, exact: true, level: 2 })
const view = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Views' }).getByRole('button', { name })
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })
const scroller = (page: Page) =>
  page.locator('[data-part="region"], [data-part="treegrid"]')
const scrollTop = (page: Page) =>
  scroller(page).evaluate((element) => element.scrollTop)

const gone =
  'This issue is not available. It was removed, or you have no access to it.'

async function open(page: Page, playgroundUrl: string, query: string) {
  await page.goto(`${playgroundUrl}/issue-views.html?${query}`)
  await expect(status(page)).not.toBeEmpty()
}

async function press(page: Page, name: string) {
  await button(page, name).focus()
  await page.keyboard.press('Enter')
}

test.describe('One issue in several views @component:GhostBoard @component:GhostGantt @component:GhostBarChart', () => {
  test('Back and Forward return to the issue, the filter, the selection and focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'view=chart&filter=all')
    await press(page, 'My issues')
    await expect(status(page)).toHaveText('4 issues, 0 selected')
    await expect(button(page, 'My issues')).toBeFocused()

    // From a bar to the card. Another issue has the same title.
    await bar(page, 'Update docs').focus()
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowDown')
    await expect(bar(page, 'Fix login: 5')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(card(page, 'i-7')).toBeFocused()
    await expect(page).toHaveURL(/\?view=board&filter=mine&issue=i-7$/)

    await card(page, 'i-7').getByRole('checkbox').focus()
    await page.keyboard.press('Space')
    await expect(status(page)).toHaveText('4 issues, 1 selected')
    await press(page, 'Show in schedule: Fix login')
    await expect(row(page, 'Fix login')).toBeFocused()
    await expect(row(page, 'Fix login')).toHaveAttribute(
      'aria-selected',
      'true',
    )
    // The address could be sent to someone else, so it has no selection.
    await expect(page).toHaveURL(/\?view=schedule&filter=mine&issue=i-7$/)

    await page.goBack()
    await expect(card(page, 'i-7')).toBeFocused()
    await expect(card(page, 'i-7').getByRole('checkbox')).toBeChecked()
    await expect(button(page, 'My issues')).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page.goBack()
    await expect(bar(page, 'Fix login: 5')).toBeFocused()
    // Nothing was selected yet when the chart was left.
    await expect(status(page)).toHaveText('4 issues, 0 selected')

    await page.goBack()
    await expect(status(page)).toHaveText('7 issues, 0 selected')
    await expect(heading(page, 'Chart')).toBeFocused()
    await expect(button(page, 'All issues')).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page.goForward()
    await expect(bar(page, 'Fix login: 5')).toBeFocused()
    await page.goForward()
    await expect(card(page, 'i-7')).toBeFocused()
    await expect(status(page)).toHaveText('4 issues, 1 selected')
  })

  test('the scroll position returns when no issue is open @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'view=board&filter=all')
    await scroller(page).evaluate((element) => {
      element.scrollTop = 90
    })
    // The browser's own Back gives no notice, so scrolling saves the place.
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (history.state as { scroll?: { top: number } } | null)?.scroll?.top,
        ),
      )
      .toBe(90)
    await view(page, 'Schedule').focus()
    await page.keyboard.press('Enter')
    await expect(heading(page, 'Schedule')).toBeFocused()
    expect(await scrollTop(page)).toBe(0)

    await page.goBack()
    await expect(heading(page, 'Board')).toBeFocused()
    expect(await scrollTop(page)).toBe(90)

    await page.reload()
    await expect.poll(() => scrollTop(page)).toBe(90)
  })

  test('an open issue comes before the old scroll position', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'view=board&filter=all&issue=i-1')
    await expect(card(page, 'i-1')).toBeFocused()
    // To the end, where the issue is out of view.
    await scroller(page).evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await expect(card(page, 'i-1')).not.toBeInViewport()
    await view(page, 'Schedule').focus()
    await page.keyboard.press('Enter')
    await expect(row(page, 'Fix login').first()).toBeFocused()
    await page.goBack()
    await expect(card(page, 'i-1')).toBeFocused()
    await expect(card(page, 'i-1')).toBeInViewport()
  })

  test('a new title and place do not change which issue Back returns to', async ({
    page,
    playgroundUrl,
  }) => {
    // Two issues are called Fix login. The address means the second.
    await open(page, playgroundUrl, 'view=board&filter=all&issue=i-7')
    await expect(card(page, 'i-7')).toBeFocused()

    await open(page, playgroundUrl, 'view=board&filter=all&issue=i-1')
    await expect(card(page, 'i-1')).toBeFocused()
    await expect(page.locator('[data-card-id]').first()).toHaveAttribute(
      'data-card-id',
      'i-1',
    )
    await card(page, 'i-1')
      .getByRole('button', { name: 'Show in schedule: Fix login' })
      .focus()
    await page.keyboard.press('Enter')
    await expect(row(page, 'Fix login').first()).toBeFocused()

    await press(page, 'Rename and move the issue')
    await expect(page.getByRole('row').last()).toContainText(
      'Fix login on Safari',
    )
    await expect(button(page, 'Rename and move the issue')).toBeFocused()

    await page.goBack()
    await expect(card(page, 'i-1')).toBeFocused()
    await expect(card(page, 'i-1')).toContainText('Fix login on Safari')
    // It is now the last of its column, and the first is another issue.
    await expect(page.locator('[data-card-id]').first()).toHaveAttribute(
      'data-card-id',
      'i-2',
    )
  })

  test('a removed and a restricted issue say the same, with focus on the heading @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'view=board&filter=all&issue=i-3')
    await expect(card(page, 'i-3')).toBeFocused()
    await view(page, 'Schedule').focus()
    await page.keyboard.press('Enter')
    await expect(row(page, 'Audit log')).toBeFocused()

    // Removed while it is shown: focus stays on the button that did it.
    await press(page, 'Remove the issue')
    await expect(status(page)).toHaveText(gone)
    await expect(button(page, 'Remove the issue')).toBeFocused()
    await expect(row(page, 'Audit log')).toHaveCount(0)

    await page.goBack()
    await expect(heading(page, 'Board')).toBeFocused()
    await expect(heading(page, 'Board')).toHaveAccessibleDescription(gone)

    await open(page, playgroundUrl, 'view=schedule&filter=all&issue=i-8')
    await expect(heading(page, 'Schedule')).toBeFocused()
    await expect(heading(page, 'Schedule')).toHaveAccessibleDescription(gone)
  })

  test('a hidden issue names the filter and offers to show it', async ({
    page,
    playgroundUrl,
  }) => {
    const hidden =
      'Audit log is not one of your issues, so the filter hides it.'
    await open(page, playgroundUrl, 'view=schedule&filter=all&issue=i-3')
    await expect(row(page, 'Audit log')).toBeFocused()

    // Choosing a filter does not take focus away from it.
    await press(page, 'My issues')
    await expect(status(page)).toHaveText(hidden)
    await expect(button(page, 'My issues')).toBeFocused()

    // Coming to a view that hides the issue does lead to the way out.
    await view(page, 'Board').focus()
    await page.keyboard.press('Enter')
    await expect(button(page, 'Show all issues')).toBeFocused()
    await expect(button(page, 'Show all issues')).toHaveAccessibleDescription(
      hidden,
    )
    await expectNoAxeViolations(page)
    await page.keyboard.press('Enter')
    await expect(card(page, 'i-3')).toBeFocused()
    await expect(page).toHaveURL(/filter=all&issue=i-3$/)
  })

  test('a late answer to an earlier question is ignored', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    await open(page, playgroundUrl, 'view=board&filter=mine')
    await expect(status(page)).toHaveText('4 issues, 0 selected')

    // All issues take 600 milliseconds, a person's own take 150.
    await press(page, 'All issues')
    await press(page, 'My issues')
    await expect(page.locator('.views__content')).toHaveAttribute(
      'aria-busy',
      'true',
    )
    await page.clock.runFor(200)
    await expect(page.locator('.views__content')).toHaveAttribute(
      'aria-busy',
      'false',
    )
    await page.clock.runFor(1000)
    await expect(status(page)).toHaveText('4 issues, 0 selected')
    await expect(page.locator('[data-card-id]')).toHaveCount(4)
    await expect(button(page, 'My issues')).toBeFocused()

    // Back before the answer: the page never shows what was asked in between.
    await press(page, 'All issues')
    await page.goBack()
    await page.clock.runFor(200)
    await expect(heading(page, 'Board')).toBeFocused()
    await page.clock.runFor(1000)
    await expect(page.locator('[data-card-id]')).toHaveCount(4)
    await expect(page).toHaveURL(/filter=mine$/)
  })

  test('while the next view loads, the old one opens no issue and keeps a selection', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    await open(page, playgroundUrl, 'view=chart&filter=all')
    await view(page, 'Board').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('.views__content')).toHaveAttribute(
      'aria-busy',
      'true',
    )
    await bar(page, 'CSV export').focus()
    await page.keyboard.press('Enter')
    await page.clock.runFor(1000)
    await expect(heading(page, 'Board')).toBeFocused()
    await expect(page).toHaveURL(/\?view=board&filter=all$/)

    await view(page, 'Schedule').focus()
    await page.keyboard.press('Enter')
    await card(page, 'i-5').getByRole('checkbox').focus()
    await page.keyboard.press('Space')
    await page.clock.runFor(1000)
    await expect(heading(page, 'Schedule')).toBeFocused()
    await expect(status(page)).toHaveText('7 issues, 1 selected')

    await page.goBack()
    await page.clock.runFor(1000)
    await expect(heading(page, 'Board')).toBeFocused()
    await page.goForward()
    await page.clock.runFor(1000)
    await expect(row(page, 'CSV export')).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await page.goBack()
    await page.goBack()
    await page.clock.runFor(1000)
    await expect(heading(page, 'Chart')).toBeFocused()
  })

  test('the example keeps a history of its own, and every view passes axe', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'board/one-issue-several-views',
    )
    const address = page.url()
    await expectNoAxeViolations(page)
    await bar(page, 'CSV export').focus()
    await page.keyboard.press('Enter')
    await expect(card(page, 'i-5')).toBeFocused()
    await expectNoAxeViolations(page)
    await press(page, 'Show in schedule: CSV export')
    await expect(row(page, 'CSV export')).toBeFocused()
    await expectNoAxeViolations(page)

    await press(page, 'Back')
    await expect(card(page, 'i-5')).toBeFocused()
    await press(page, 'Back')
    await expect(bar(page, 'CSV export')).toBeFocused()
    // At the start Back does nothing, and keeps focus.
    await press(page, 'Back')
    await expect(button(page, 'Back')).toBeFocused()
    await expect(button(page, 'Back')).toHaveAttribute('aria-disabled', 'true')

    await press(page, 'Open a link to a restricted issue')
    await expect(status(page)).toHaveText(gone)
    await expect(page.locator('#views-heading')).toBeFocused()
    await expectNoAxeViolations(page)
    expect(page.url()).toBe(address)
  })
})
