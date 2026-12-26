import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Choices the app loads later (docs/components/query-builder-spec.md,
 * "Choices the app loads later"), on examples/query-builder/people-filter.
 * Its directory answers a one-letter search after 900 ms and a longer one
 * after 300 ms, so a first letter's answer arrives after the next one's.
 */

const EXAMPLE_ID = 'query-builder/people-filter'

interface PeopleFilter {
  root: Locator
  issues: Locator
  lookup: Locator
  option: (name: string) => Locator
  apply: Locator
}

async function openPeopleFilter(
  page: Page,
  playgroundUrl: string,
): Promise<PeopleFilter> {
  await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
  const root = page.getByRole('group', { name: 'Website issues' })
  await expect(root).toBeVisible()
  return {
    root,
    issues: page.locator('.qb-loaded__list .ghost-badge'),
    lookup: root.getByRole('combobox', { name: 'Value' }),
    option: (name) => page.getByRole('option', { name, exact: true }),
    apply: root.getByRole('button', { name: 'Apply filter' }),
  }
}

/** Changes the field of the first condition with the keyboard. */
async function chooseField(
  page: Page,
  root: Locator,
  name: string,
): Promise<void> {
  const field = root.getByRole('combobox', { name: 'Field' })
  await field.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('option', { name }).click()
  await expect(field).toHaveText(name)
}

const chooseAssignee = (page: Page, root: Locator) =>
  chooseField(page, root, 'Assignee')

test.describe('Query builder people filter @component:GhostQueryBuilder', () => {
  test('searches with no loaded people, picks two and applies "is any of" @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, issues, lookup, option, apply } = await openPeopleFilter(
      page,
      playgroundUrl,
    )
    await chooseAssignee(page, root)
    await expect(root.getByRole('combobox', { name: 'Operator' })).toHaveText(
      'is any of',
    )

    await lookup.focus()
    await page.keyboard.type('mar')
    await expect(option('Marcus Reed')).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await expect(lookup).toHaveAttribute('aria-activedescendant', /.+/)
    await page.keyboard.press('Enter')
    await expect(option('Marcus Reed')).toHaveAttribute('aria-selected', 'true')

    // The next search replaces the results and keeps the person and the name.
    await lookup.fill('pri')
    await expect(option('Priya Raman')).toBeVisible()
    await expect(option('Marcus Reed')).toHaveCount(0)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(
      root.getByRole('button', {
        name: 'Remove condition 1: Assignee is any of Marcus Reed, Priya Raman',
      }),
    ).toBeVisible()

    await page.keyboard.press('Escape')
    await page.keyboard.press('Tab')
    await apply.focus()
    await page.keyboard.press('Enter')
    await expect(issues).toHaveText(['WEB-41', 'WEB-42'])
  })

  test('a late answer never replaces the results of a newer search @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, lookup, option } = await openPeopleFilter(page, playgroundUrl)
    await chooseAssignee(page, root)
    await lookup.focus()
    await page.keyboard.type('m')
    await page.keyboard.type('art')
    await expect(option('Marta Silva')).toBeVisible()
    // Longer than the one-letter answer takes, which would list five people.
    await page.waitForTimeout(1000)
    await expect(page.getByRole('option')).toHaveText(['Marta Silva'])
  })

  test('a search from before a field change never replaces a newer one', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    const { root, lookup, option } = await openPeopleFilter(page, playgroundUrl)
    await chooseAssignee(page, root)
    // The answer for "m" waits while the condition gets a new lookup.
    await page.clock.pauseAt(Date.now() + 60_000)
    await lookup.fill('m')
    await chooseField(page, root, 'Status')
    await chooseAssignee(page, root)
    await lookup.fill('pri')
    await page.clock.runFor(400)
    await expect(option('Priya Raman')).toBeVisible()
    await page.clock.runFor(1000)
    await expect(page.getByRole('option')).toHaveText(['Priya Raman'])
  })

  // Chromium only: the pinned Firefox build crashes when axe scans a query
  // builder with a combobox in it, on the older person lookup example too.
  test('has no axe violations with people chosen and the list open', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, lookup, option } = await openPeopleFilter(page, playgroundUrl)
    await root.getByRole('button', { name: 'Open saved filter' }).click()
    await expect(
      root.getByRole('button', { name: 'Remove Jonas Weber' }),
    ).toBeVisible()
    await lookup.focus()
    await page.keyboard.type('mar')
    await expect(option('Marcus Reed')).toBeVisible()
    await expectNoAxeViolations(page, {
      include: ['.qb-loaded', '[role="listbox"]'],
    })
  })

  test('text that is not a choice yet blocks Apply', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, issues, lookup, option } = await openPeopleFilter(
      page,
      playgroundUrl,
    )
    await chooseAssignee(page, root)
    await lookup.focus()
    await page.keyboard.type('jon')
    await expect(option('Jonas Weber')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.keyboard.press('Enter')
    await expect(lookup).toBeFocused()
    await expect(lookup).toHaveAttribute('aria-invalid', 'true')
    await expect(lookup).toHaveAccessibleDescription(
      'Choose people from the list or clear the search.',
    )
    await expect(issues).toHaveCount(4)
  })

  test('a failed search says so, and the next one works', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, lookup, option } = await openPeopleFilter(page, playgroundUrl)
    await chooseAssignee(page, root)
    await page.getByRole('checkbox', { name: 'Fail the next search' }).click()
    await lookup.focus()
    await page.keyboard.type('a')
    const list = page.locator('.ghost-combobox-content')
    await expect(list).toContainText(
      'People could not be loaded. Change the search to try again.',
    )
    await page.keyboard.type('mara')
    await expect(option('Amara Osei')).toBeVisible()
  })

  test('a saved filter applies by id, and names appear without another Apply @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, issues, lookup } = await openPeopleFilter(page, playgroundUrl)
    const open = root.getByRole('button', { name: 'Open saved filter' })
    await open.focus()
    await page.keyboard.press('Enter')
    await expect(issues).toHaveText(['WEB-41', 'WEB-43'])
    await expect(
      root.getByRole('button', { name: 'Remove u-207' }),
    ).toBeVisible()
    await lookup.focus()

    const jonas = root.getByRole('button', { name: 'Remove Jonas Weber' })
    await expect(jonas).toBeVisible()
    await expect(
      root.getByRole('button', {
        name: 'Remove condition 1: Assignee is any of Priya Raman, Jonas Weber',
      }),
    ).toBeVisible()
    await expect(lookup).toBeFocused()
    await expect(issues).toHaveText(['WEB-41', 'WEB-43'])

    // Removing a person takes its button away; focus goes to the search.
    await jonas.focus()
    await page.keyboard.press('Enter')
    await expect(jonas).toHaveCount(0)
    await expect(lookup).toBeFocused()
  })
})
