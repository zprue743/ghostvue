import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { exampleUrl, waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * examples/query-builder/shared-filter: the applied filter in the address and
 * as removable chips (docs/components/query-builder-spec.md, "Two examples").
 */

const EXAMPLE_ID = 'query-builder/shared-filter'

const rule = (
  id: string,
  field: string,
  operator: string,
  value?: unknown,
) => ({
  kind: 'rule',
  id,
  field,
  operator,
  ...(value === undefined ? {} : { value }),
})
const filter = (children: unknown[], combinator = 'and', not = false) =>
  JSON.stringify({
    version: 1,
    root: { kind: 'group', id: 'g-root', combinator, not, children },
  })

function parts(page: Page) {
  const root = page.getByRole('group', { name: 'Release tasks' })
  const card = page.locator('.qb-link .ghost-card')
  return {
    root,
    tasks: card.locator('.qb-link__list > li'),
    count: card.locator('.qb-link__note[role="status"]'),
    chips: page.getByRole('list', { name: 'Applied conditions' }),
    message: page.locator('.qb-link__message'),
    link: page.getByRole('textbox', { name: 'Open a link someone sent you' }),
  }
}

/** The applied filter in the address. The example keeps other parameters. */
function sharedFilter(page: Page): string | null {
  const url = new URL(page.url())
  expect(url.searchParams.get('id')).toBe(EXAMPLE_ID)
  return url.searchParams.get('filter')
}

async function openWithFilter(
  page: Page,
  playgroundUrl: string,
  text: string,
): Promise<void> {
  const url = new URL(exampleUrl(playgroundUrl, EXAMPLE_ID))
  url.searchParams.set('filter', text)
  await page.goto(url.href)
}

test.describe('Shared filter example @component:GhostQueryBuilder', () => {
  test('a link gives the same filter and results after a reload', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const { root, tasks, count, chips } = parts(page)
    await expect(count).toHaveText('2 tasks match.')
    expect(sharedFilter(page)).toBeNull()

    // Any condition, with a period and people whose names load later.
    await root.getByRole('radio', { name: 'All conditions (AND)' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(count).toHaveText('2 tasks match.')
    await root.getByRole('button', { name: 'Apply filter' }).focus()
    await page.keyboard.press('Enter')
    await expect(count).toHaveText('3 tasks match.')
    const before = await tasks.allTextContents()
    const stored = sharedFilter(page)
    expect(stored).toContain('"value":"thisWeek"')
    expect(stored).toContain('u-207')
    expect(stored).not.toContain('Priya')

    await page.reload()
    await expect(page.locator('.qb-link__message')).toHaveText(
      'Opened the filter from the link.',
    )
    await expect(tasks).toHaveText(before)
    await expect(page.getByText('Any of', { exact: true })).toBeVisible()
    await expect(chips.getByRole('listitem')).toHaveText([
      /Status is not Done/,
      /Assignee is any of Priya Raman, Jonas Weber/,
      /Due is within this week/,
    ])
    expect(sharedFilter(page)).toBe(stored)
    await expect(root.getByText('Unapplied changes')).toBeHidden()
  })

  test('a cut-off link changes nothing and says so', async ({
    page,
    playgroundUrl,
  }) => {
    const whole = filter([rule('r', 'status', 'is', 'done')])
    await openWithFilter(page, playgroundUrl, whole.slice(0, -9))
    const { root, count, chips, message, link } = parts(page)
    await expect(message).toContainText('This link is damaged')
    await expect(count).toHaveText('2 tasks match.')
    await expect(chips.getByRole('listitem')).toHaveCount(3)

    // Reset has no edits to drop, so it leaves the message.
    const reset = root.getByRole('button', { name: 'Reset', exact: true })
    await expect(reset).toHaveAttribute('aria-disabled', 'true')
    await reset.press('Enter')
    await expect(message).toContainText('This link is damaged')

    // The same for a link that is pasted, also for JSON that is no filter.
    for (const text of [whole.slice(0, -9), '{"version":1,"root":7}']) {
      await link.fill(`https://example.com/?filter=${encodeURIComponent(text)}`)
      await page.keyboard.press('Enter')
      await expect(message).toContainText('This link is damaged')
      await expect(link).toBeFocused()
    }
    await link.fill('https://example.com/')
    await page.keyboard.press('Enter')
    await expect(message).toHaveText('This link holds no filter.')
    await expect(count).toHaveText('2 tasks match.')
    await expect(root.locator('[data-part="rule"]')).toHaveCount(3)

    await link.fill(`https://example.com/?filter=${encodeURIComponent(whole)}`)
    await page.keyboard.press('Enter')
    await expect(message).toHaveText('Opened the filter from the link.')
    await expect(count).toHaveText('1 task matches.')
    expect(sharedFilter(page)).toBe(whole)
  })

  test('a link with a removed field opens for repair and keeps the results', async ({
    page,
    playgroundUrl,
  }) => {
    await openWithFilter(
      page,
      playgroundUrl,
      filter([
        rule('r-old', 'milestone', 'is', 'beta'),
        rule('r', 'status', 'is', 'open'),
      ]),
    )
    const { root, count, chips, message } = parts(page)
    await expect(message).toContainText('Part of this link is out of date.')
    await expect(count).toHaveText('2 tasks match.')
    const old = root.locator('[data-part="rule"]').first()
    await expect(old).toHaveAttribute('data-invalid', '')
    await expect(chips.getByRole('listitem')).toHaveCount(3)

    await old.getByRole('button', { name: /^Remove/ }).press('Enter')
    await root.getByRole('button', { name: 'Apply filter' }).press('Enter')
    await expect(chips.getByRole('listitem')).toHaveText([/Status is Open/])
    await expect(count).toHaveText('2 tasks match.')
    await expect(message).toHaveText('')
  })

  test('Reset takes away what the page said about the edits', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const { root, message, link } = parts(page)
    await root.getByRole('checkbox', { name: /^NOT/ }).press('Space')
    await link.fill('https://example.com/?filter=%7B')
    await link.press('Enter')
    await expect(message).toHaveText(/^Apply or reset your changes/)
    await root.getByRole('button', { name: 'Reset' }).press('Enter')
    await expect(message).toHaveText('')
  })

  test('chips are removed by keyboard, and wait while there are edits', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const { root, count, chips } = parts(page)
    const remove = chips.getByRole('button')
    await expect(remove).toHaveCount(3)

    await root.getByRole('checkbox', { name: /^NOT/ }).focus()
    await page.keyboard.press('Space')
    await expect(remove.first()).toBeDisabled()
    await root.getByRole('button', { name: 'Reset' }).press('Enter')
    await expect(remove.first()).toBeEnabled()

    await remove.first().focus()
    await page.keyboard.press('Enter')
    await expect(remove).toHaveCount(2)
    await expect(remove.first()).toBeFocused()
    await expect(root.locator('[data-part="rule"]')).toHaveCount(2)
    await page.keyboard.press('Enter')
    await expect(remove).toHaveCount(1)
    await expect(remove).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(remove).toHaveCount(0)
    await expect(chips).toBeFocused()
    await expect(count).toHaveText('4 tasks match.')
    expect(sharedFilter(page)).toBe(filter([]))
  })

  test('a negated filter keeps its meaning in the chips', async ({
    page,
    playgroundUrl,
  }) => {
    await openWithFilter(
      page,
      playgroundUrl,
      filter(
        [rule('a', 'status', 'is', 'done'), rule('b', 'due', 'isMissing')],
        'or',
        true,
      ),
    )
    const { count, chips } = parts(page)
    await expect(page.getByText('None of', { exact: true })).toBeVisible()
    await expect(count).toHaveText('3 tasks match.')
    const remove = chips.getByRole('button')
    await remove.first().press('Enter')
    await expect(page.getByText('None of', { exact: true })).toBeVisible()
    // NOT goes off with the last condition, or it would match no task at all.
    await remove.first().press('Enter')
    await expect(count).toHaveText('4 tasks match.')
  })

  test('axe: chips and a link message, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID, mode)
      const { chips, link, message } = parts(page)
      await expect(chips.getByText('Priya Raman')).toBeVisible()
      await link.press('Enter')
      await expect(message).toHaveText('This link holds no filter.')
      await expectNoAxeViolations(page)
    }
  })
})
