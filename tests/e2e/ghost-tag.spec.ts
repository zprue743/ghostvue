import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { axeScan, expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { addFocusSentinels } from '../support/keyboard'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostTag keyboard, naming and focus evidence (docs/components/tag-spec.md,
 * "Test plan"). Every key is pressed on a real page, because browsers differ in
 * how a held key repeats a native button's click and in what happens to focus
 * when the focused element is removed or moved.
 */

const EXAMPLES = [
  'tag/filters',
  'tag/save-first',
  'tag/tones',
  'tag/headless',
] as const satisfies readonly GhostExampleId[]

const remove = (page: Page, name: string): Locator =>
  page.getByRole('button', { name: `Remove ${name}`, exact: true })

const FILTERS = [
  'Status: Open',
  'Assignee: Priya',
  'Label: Billing',
  'Due: This week',
] as const

test.describe('GhostTag @component:GhostTag', () => {
  test('Tab and Shift+Tab move between remove buttons and skip a static tag @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'tag/filters',
    )
    const fixed = preview.getByRole('listitem').first()
    await expect(fixed).toHaveText('Project: Website')
    await expect(fixed.getByRole('button')).toHaveCount(0)

    // The static tag comes first in the list, so the first Tab must skip it.
    const { before } = await addFocusSentinels(page)
    await before.focus()
    for (const name of FILTERS) {
      await page.keyboard.press('Tab')
      await expect(remove(page, name)).toBeFocused()
    }
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('button', { name: 'Restore filters' }),
    ).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(remove(page, 'Due: This week')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(remove(page, 'Label: Billing')).toBeFocused()
  })

  for (const key of ['Enter', 'Space', 'Delete', 'Backspace'] as const) {
    test(`${key} removes one tag, also while held, and focus takes its place @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'tag/filters',
      )
      await remove(page, 'Assignee: Priya').focus()
      await page.keyboard.down(key)
      await page.keyboard.down(key)
      await page.keyboard.down(key)
      await page.keyboard.up(key)
      await expect(preview.getByText('3 filters applied')).toBeVisible()
      await expect(remove(page, 'Assignee: Priya')).toHaveCount(0)
      await expect(remove(page, 'Label: Billing')).toBeFocused()

      // The same key works again on the tag that took the place.
      await page.keyboard.press(key)
      await expect(preview.getByText('2 filters applied')).toBeVisible()
      await expect(remove(page, 'Due: This week')).toBeFocused()
    })
  }

  test('focus goes back from the last tag, then to the group when no button is left @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'tag/filters')
    await remove(page, 'Due: This week').focus()
    for (const name of FILTERS.slice(0, 3).reverse()) {
      await page.keyboard.press('Enter')
      await expect(remove(page, name)).toBeFocused()
    }
    await page.keyboard.press('Enter')
    const group = page.getByRole('list', { name: 'Active filters' })
    await expect(group).toBeFocused()

    // The keyboard user continues from the group instead of the page start.
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('button', { name: 'Restore filters' }),
    ).toBeFocused()
  })

  test('a tag moved by a component inside the group keeps focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'tag/filters')
    const button = remove(page, 'Due: This week')
    await button.focus()
    // Vue moves the element of a reordered tag like this. The group does not
    // render when a component inside it owns the list.
    await button.evaluate((element) => {
      const tag = element.closest('li')
      tag?.parentElement?.prepend(tag)
    })
    await expect(button).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(remove(page, 'Status: Open')).toBeFocused()
  })

  test('a tag disabled while it saves keeps focus until it is removed @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'tag/save-first',
    )
    const marcus = remove(page, 'Marcus Lee')
    await marcus.focus()
    await page.keyboard.press('Enter')
    await expect(marcus).toHaveAttribute('aria-disabled', 'true')
    await expect(marcus).toBeFocused()
    await expect(preview.getByRole('status')).toHaveText(
      'Marcus Lee was removed.',
    )
    await expect(remove(page, 'Priya Nair')).toBeFocused()

    // The app decides: a refused removal leaves the tag and focus in place.
    await page.keyboard.press('Tab')
    const tom = remove(page, 'Tom Baker')
    await expect(tom).toBeFocused()
    await page.keyboard.press('Delete')
    await expect(preview.getByRole('status')).toHaveText(
      'Tom Baker is a required reviewer and was not removed.',
    )
    await expect(tom).toBeFocused()
    await expect(tom).not.toHaveAttribute('aria-disabled')
  })

  test('the button name follows the label, and a custom name replaces it', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'tag/filters',
    )
    await preview
      .getByText('Status: Open', { exact: true })
      .evaluate((label) => {
        label.textContent = 'Status: Closed'
      })
    await expect(remove(page, 'Status: Closed')).toBeVisible()

    await waitForExamplePreview(page, playgroundUrl, 'tag/headless')
    await page.getByRole('button', { name: 'Stop following Research' }).click()
    await expect(page.getByRole('listitem')).toHaveCount(2)
  })

  test('forced colors keep the remove mark visible', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await waitForExamplePreview(page, playgroundUrl, 'tag/filters')
    const colors = await remove(page, 'Status: Open').evaluate((button) => ({
      mark: getComputedStyle(button, '::before').backgroundColor,
      surface: getComputedStyle(document.body).backgroundColor,
    }))
    expect(colors.mark).not.toBe(colors.surface)
    expect(colors.mark).not.toBe('rgba(0, 0, 0, 0)')
  })

  test('every example passes axe in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES)
      for (const mode of ['light', 'dark'] as const)
        await axeScan(page, playgroundUrl, id, { mode })

    // The remaining states: a disabled button, and a group without tags.
    await waitForExamplePreview(page, playgroundUrl, 'tag/save-first')
    await remove(page, 'Tom Baker').press('Enter')
    await expect(remove(page, 'Tom Baker')).toHaveAttribute('aria-disabled')
    await expectNoAxeViolations(page)
  })
})

test.describe('GhostTag on a phone @component:GhostTag', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })

  test('390px: a tap in the 44px target removes one tag, and rows do not overlap', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'tag/filters',
    )
    const button = remove(page, 'Label: Billing')
    const box = await button.boundingBox()
    if (!box) throw new Error('The remove button has no box')
    expect(box.width).toBeGreaterThanOrEqual(44)

    // 21px above and below the center still hit this button.
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    const hits = await button.evaluate(
      (element, points) =>
        points.map(([px, py]) => document.elementFromPoint(px, py) === element),
      [
        [x, y - 21],
        [x, y + 21],
      ] as [number, number][],
    )
    expect(hits).toEqual([true, true])

    await page.touchscreen.tap(x, y + 20)
    await expect(preview.getByText('3 filters applied')).toBeVisible()
    await expect(button).toHaveCount(0)
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true)
  })
})
