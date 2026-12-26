import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { axeScan, expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { addFocusSentinels } from '../support/keyboard'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostTransfer evidence (docs/components/transfer-spec.md, "Test plan"). A
 * move removes the focused row, so every step checks where focus is.
 */

const EXAMPLES = [
  'transfer/permissions',
  'transfer/team-members',
  'transfer/form',
  'transfer/headless',
] as const satisfies readonly GhostExampleId[]

const list = (host: Locator, name: string) =>
  host.getByRole('listbox', { name, exact: true })
const option = (host: Locator, name: string) =>
  host.getByRole('option', { name })
const action = (host: Locator, part: 'add' | 'remove') =>
  host.locator(`[data-part="${part}"]`)

const submitted = (page: Page): Promise<string[]> =>
  page
    .locator('form')
    .evaluate((form) =>
      new FormData(form as HTMLFormElement).getAll('report').map(String),
    )

/**
 * The list takes Cmd on Apple platforms. Playwright's WebKit calls itself a Mac
 * on every system, so `ControlOrMeta` would press the wrong key there.
 */
const pressSelectAll = async (page: Page): Promise<void> => {
  const isApple = await page.evaluate(() =>
    /Mac|iPhone|iPad/.test(navigator.userAgent),
  )
  await page.keyboard.press(isApple ? 'Meta+a' : 'Control+a')
}

test.describe('GhostTransfer @component:GhostTransfer', () => {
  test('marks move both ways with Enter, and the form submits the result @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'transfer/form',
    )
    const other = list(preview, 'Other reports')
    const included = list(preview, 'Included reports')
    expect(await submitted(page)).toEqual(['sales'])

    await option(other, 'Traffic').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('Shift+ArrowDown')
    await expect(option(other, 'Support tickets')).toBeFocused()
    await expect(other.locator('[aria-selected="true"]')).toHaveCount(2)
    await page.keyboard.press('Enter')
    await expect(option(other, 'Revenue')).toBeFocused()
    expect(await submitted(page)).toEqual(['sales', 'traffic', 'support'])
    await expect(
      preview.getByText('2 added to Included reports.'),
    ).toBeAttached()

    // The last item leaves, and the list itself takes focus.
    await page.keyboard.press('Enter')
    await expect(option(other, 'Revenue')).toHaveCount(0)
    await expect(other).toBeFocused()

    await option(included, 'Sales').focus()
    await page.keyboard.press('End')
    await expect(option(included, 'Revenue')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(option(included, 'Support tickets')).toBeFocused()
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(option(included, 'Support tickets')).toBeFocused()
    expect(await submitted(page)).toEqual(['sales', 'support', 'revenue'])

    await pressSelectAll(page)
    await page.keyboard.press('Enter')
    await expect(included).toBeFocused()
    expect(await submitted(page)).toEqual([])
    await expect(preview.locator('form > [role="status"]')).toBeEmpty()

    await preview.getByRole('button', { name: 'Reset' }).click()
    await expect(option(included, 'Sales')).toBeVisible()
    expect(await submitted(page)).toEqual(['sales'])
  })

  test('the move buttons work with the keyboard and keep focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'transfer/permissions',
    )
    const available = list(preview, 'Available permissions')
    const granted = list(preview, 'Granted permissions')
    const [add, remove] = [action(preview, 'add'), action(preview, 'remove')]

    // The disabled permission is granted and stays.
    await option(granted, 'Comment').focus()
    await pressSelectAll(page)
    await expect(remove).toHaveAccessibleName('Remove 1 selected')
    await remove.focus()
    await page.keyboard.press('Space')
    await expect(remove).toBeFocused()
    await expect(remove).toHaveAccessibleName('Remove 0 selected')
    await expect(remove).toHaveAttribute('aria-disabled', 'true')
    await expect(granted.getByRole('option')).toHaveText(['View reports'])
    await page.keyboard.press('Space')
    await expect(granted.getByRole('option')).toHaveCount(1)

    await option(available, 'Comment').focus()
    await pressSelectAll(page)
    await add.focus()
    await page.keyboard.press('Enter')
    await expect(add).toBeFocused()
    await expect(available.getByRole('option')).toHaveCount(0)
    await expect(granted.getByRole('option')).toHaveCount(6)
    await expect(available).toHaveAccessibleDescription('No items')
  })

  test('a filter limits what moves, and Escape clears it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'transfer/team-members',
    )
    const everyone = list(preview, 'Everyone')
    const team = list(preview, 'Launch team')
    await option(everyone, 'Amara').click()
    await option(everyone, 'Ben').click()
    await option(everyone, 'George').click()

    const filter = preview.getByRole('searchbox', { name: 'Filter Everyone' })
    await filter.click()
    await page.keyboard.type('engin')
    await expect(everyone.getByRole('option')).toHaveCount(3)
    await expect(filter).toBeFocused()
    await expect(preview.getByRole('status')).toHaveText('3 items')
    await expect(preview.getByText('3 of 6 selected')).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(team.getByRole('option')).toHaveCount(1)

    await expect(action(preview, 'add')).toHaveAccessibleName('Add 1 selected')
    await action(preview, 'add').click()
    await expect(team.getByRole('option')).toHaveCount(2)
    await expect(option(team, 'Ben')).toBeVisible()

    await filter.focus()
    await page.keyboard.press('Escape')
    await expect(filter).toHaveValue('')
    await expect(filter).toBeFocused()
    await expect(everyone.locator('[aria-selected="true"]')).toHaveCount(2)

    await filter.fill('nobody')
    await expect(everyone).toHaveAccessibleDescription('No matches')
    await expectNoAxeViolations(page)
  })

  test('Tab stops once per list, button and filter @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'transfer/team-members',
    )
    const { before, after } = await addFocusSentinels(page)
    const stops = [
      preview.getByRole('searchbox', { name: 'Filter Everyone' }),
      option(preview, 'Amara'),
      action(preview, 'add'),
      action(preview, 'remove'),
      preview.getByRole('searchbox', { name: 'Filter Launch team' }),
      option(preview, 'Emma'),
      after,
    ]
    await before.focus()
    for (const stop of stops) {
      await page.keyboard.press('Tab')
      await expect(stop).toBeFocused()
    }
    for (const stop of stops.slice(0, -1).reverse()) {
      await page.keyboard.press('Shift+Tab')
      await expect(stop).toBeFocused()
    }
  })

  test('a disabled fieldset stops every route @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'transfer/form',
    )
    const other = list(preview, 'Other reports')
    await option(other, 'Traffic').click()
    await preview.getByRole('switch').click()
    await expect(other).toHaveAttribute('aria-disabled', 'true')
    await expect(action(preview, 'add')).toBeDisabled()
    expect(await submitted(page)).toEqual([])
    await other.focus()
    await page.keyboard.press('Enter')
    await option(other, 'Revenue').click({ force: true })
    await expect(other.getByRole('option')).toHaveCount(3)
    await expectNoAxeViolations(page)

    await preview.getByRole('switch').click()
    await expect(other).not.toHaveAttribute('aria-disabled')
    expect(await submitted(page)).toEqual(['sales'])
    await expect(other.locator('[aria-selected="true"]')).toHaveCount(1)
  })

  test('the lists sit side by side in reading order, and stack when narrow', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'transfer/permissions',
    )
    const place = async (part: string) => {
      const box = await preview.locator(`[data-part="${part}"]`).boundingBox()
      if (!box) throw new Error(`${part} is not rendered.`)
      return box
    }
    const root = preview.locator('.ghost-transfer')
    const wide = [
      await place('source'),
      await place('actions'),
      await place('target'),
    ]
    expect(wide.map((box) => box.x)).toEqual(
      wide.map((box) => box.x).sort((a, b) => a - b),
    )
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    expect((await place('source')).x).toBeGreaterThan((await place('target')).x)

    // The component's own width decides, not the page's.
    await root.evaluate((element) => {
      element.style.inlineSize = '20rem'
    })
    const narrow = [
      await place('source'),
      await place('actions'),
      await place('target'),
    ]
    expect(narrow[1]?.y).toBeGreaterThan(narrow[0]?.y ?? 0)
    expect(narrow[2]?.y).toBeGreaterThan(narrow[1]?.y ?? 0)
  })

  test('every example passes axe in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES)
      for (const mode of ['light', 'dark'] as const)
        await axeScan(page, playgroundUrl, id, { mode })
  })
})

test.describe('GhostTransfer on a phone @component:GhostTransfer', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })

  test('390px: taps mark and move, with 44px targets and no sideways scroll', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'transfer/permissions',
    )
    const edit = option(preview, 'Edit reports')
    for (const target of [edit, action(preview, 'add')])
      expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    await edit.tap()
    await action(preview, 'add').tap()
    await expect(
      option(list(preview, 'Granted permissions'), 'Edit reports'),
    ).toBeVisible()
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0)
  })
})
