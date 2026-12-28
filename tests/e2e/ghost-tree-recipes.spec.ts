import { expect, test, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The tree examples that need code of the application: loading, filtering,
 * moving and deferring rows.
 */

let playground: Awaited<ReturnType<typeof startStaticServer>>

test.beforeAll(async () => {
  playground = await startStaticServer('apps/playground/dist')
})

test.afterAll(async () => {
  await playground.close()
})

async function openExample(page: Page, id: string) {
  await page.goto(`${playground.url}/examples.html?id=tree/${id}`)
  await expect(page.getByRole('tree')).toBeVisible()
  return {
    item: (value: string) => page.locator(`[data-ghost-tree-value="${value}"]`),
    label: (value: string) =>
      page.locator(
        `[data-ghost-tree-value="${value}"] > [data-part="trigger"]`,
      ),
    status: page.getByRole('status'),
    expectNoViolations: async () => {
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    },
  }
}

/** Values of the rows that show, in order. Poll it: a closing group animates. */
function shownRows(page: Page) {
  return page
    .getByRole('treeitem')
    .evaluateAll((rows) =>
      rows
        .filter((row) => row.checkVisibility())
        .map((row) => row.getAttribute('data-ghost-tree-value')),
    )
}

/** The Tab stop of the tree. More than one is a failure in itself. */
function tabStops(page: Page) {
  return page
    .locator('[role="treeitem"][tabindex="0"]')
    .evaluateAll((rows) =>
      rows
        .filter((row) => row.checkVisibility())
        .map((row) => row.getAttribute('data-ghost-tree-value')),
    )
}

/** How many elements the browser styles again when `change` runs. */
async function restyledElements(page: Page, change: () => void) {
  const browser = page.context().browser()
  if (!browser) throw new Error('Tracing needs a browser')
  await browser.startTracing(page, { categories: ['devtools.timeline'] })
  await page.evaluate(change)
  await page.evaluate(() => document.body.getBoundingClientRect())
  const trace = JSON.parse(String(await browser.stopTracing())) as {
    traceEvents: { name: string; args?: { elementCount?: number } }[]
  }
  return trace.traceEvents
    .filter(({ name }) => name === 'UpdateLayoutTree')
    .reduce((sum, { args }) => sum + (args?.elementCount ?? 0), 0)
}

test('the theme styles a changed row again, not the whole tree', async ({
  page,
}) => {
  await openExample(page, 'themed')
  const rows = await page.getByRole('tree').evaluate((tree) => {
    const row = tree.querySelector('[data-ghost-tree-value="tokens"]')
    if (!row) throw new Error('No row to copy')
    tree.append(...Array.from({ length: 300 }, () => row.cloneNode(true)))
    return tree.children.length
  })
  expect(rows).toBeGreaterThan(300)
  const restyled = await restyledElements(page, () => {
    document
      .querySelector('[role="tree"] > :nth-last-child(5)')
      ?.setAttribute('data-state', 'checked')
  })
  expect(restyled).toBeGreaterThan(0)
  expect(restyled).toBeLessThan(30)
})

test.describe('GhostTree recipes', { tag: '@component:GhostTree' }, () => {
  test(
    'lazy children: late and failed answers stay with their folder',
    { tag: '@cross-browser' },
    async ({ page }) => {
      await page.clock.install()
      const { item, label, status, expectNoViolations } = await openExample(
        page,
        'lazy-children',
      )
      // Source starts open, so no toggle asked for its files.
      await expect(item('source')).toHaveAttribute('aria-busy', 'true')
      await expect(label('source')).toContainText('(loading)')

      await item('guides').focus()
      await page.keyboard.press('ArrowRight')
      await expect(item('guides')).toHaveAttribute('aria-busy', 'true')
      await page.clock.runFor(400)
      await expect(status).toHaveText('Guides loaded, 2 files')
      await expect(item('guides').getByRole('treeitem')).toHaveCount(2)
      await expect(item('source').getByRole('treeitem')).toHaveCount(0)
      await expect(item('guides')).not.toHaveAttribute('aria-busy')
      await expect(item('guides')).toBeFocused()

      // Closed while it loads: the late answer is kept and opens nothing.
      await item('source').focus()
      await page.keyboard.press('ArrowLeft')
      await page.clock.runFor(1200)
      await expect(status).toHaveText('Source loaded, 3 files')
      await expect(item('source')).toHaveAttribute('aria-expanded', 'false')
      await expect(item('source')).toBeFocused()
      await expect(item('guides').getByRole('treeitem')).toHaveCount(2)

      // A failure names the folder, selects nothing, and a reopen tries again.
      await item('archive').focus()
      await page.keyboard.press('ArrowRight')
      await page.clock.runFor(700)
      await expect(label('archive')).toContainText('(could not load)')
      await expect(status).toContainText('Archive could not load')
      await expect(item('archive')).toBeFocused()
      await expect(page.locator('[aria-selected="true"]')).toHaveCount(0)
      await expectNoViolations()
      await page.keyboard.press('ArrowLeft')
      await expect(label('archive')).not.toContainText('(could not load)')
      await page.keyboard.press('ArrowRight')
      await page.clock.runFor(700)
      await expect(status).toHaveText('Archive loaded, 2 files')
      await page.keyboard.press('ArrowRight')
      await expect(item('archive/2024.zip')).toBeFocused()
    },
  )

  test(
    'filter: only matches and their parents, then the tree as it was',
    { tag: '@cross-browser' },
    async ({ page }) => {
      const { item, status, expectNoViolations } = await openExample(
        page,
        'filter',
      )
      const before = await shownRows(page)
      expect(before).toEqual([
        'account',
        'account/security',
        'account/profile',
        'workspace',
      ])
      const search = page.getByRole('searchbox', { name: 'Find a setting' })
      await search.fill('keys')
      await expect(status).toHaveText('2 pages found')
      const found = [
        'account',
        'account/security',
        'account/security/passkeys',
        'workspace',
        'workspace/access',
        'workspace/access/keys',
      ]
      await expect.poll(() => shownRows(page)).toEqual(found)
      await expect.poll(() => tabStops(page)).toHaveLength(1)
      await expectNoViolations()

      await page.keyboard.press('Tab')
      await page.keyboard.press('Home')
      for (const value of found) {
        await expect(item(value)).toBeFocused()
        await page.keyboard.press('ArrowDown')
      }
      await expect(item('workspace/access/keys')).toBeFocused()

      // A branch closed during the query is open again after it, and the other
      // way around.
      await item('account').focus()
      await page.keyboard.press('ArrowLeft')
      await expect(item('account')).toHaveAttribute('aria-expanded', 'false')
      await search.fill('')
      await expect(status).toHaveText('')
      await expect.poll(() => shownRows(page)).toEqual(before)
      await expect.poll(() => tabStops(page)).toHaveLength(1)
      // The selected page was not a match, and is still selected.
      await expect(item('account/profile')).toHaveAttribute(
        'aria-selected',
        'true',
      )

      await search.fill('nothing like this')
      await expect(status).toHaveText('0 pages found')
      await expect(page.getByRole('tree')).toHaveCount(0)
      await search.fill('')
      await expect.poll(() => shownRows(page)).toEqual(before)
    },
  )

  test(
    'move: rows keep focus and selection, by shortcut and by menu',
    { tag: '@cross-browser' },
    async ({ page }) => {
      const { item, status, expectNoViolations } = await openExample(
        page,
        'move',
      )
      await item('search').focus()
      await page.keyboard.press('Alt+ArrowDown')
      await expect(status).toHaveText('Faster search moved to position 2 of 3')
      await expect(item('search')).toBeFocused()
      await page.keyboard.press('Alt+ArrowDown')
      await expect(item('search')).toBeFocused()
      const now = ['now', 'export', 'roles', 'search']
      await expect
        .poll(async () => (await shownRows(page)).slice(0, 4))
        .toEqual(now)

      // Refused at the end: nothing changes, and the reason is announced.
      await page.keyboard.press('Alt+ArrowDown')
      await expect(status).toHaveText('Faster search is already last')
      await expect
        .poll(async () => (await shownRows(page)).slice(0, 4))
        .toEqual(now)
      await expect(item('search')).toBeFocused()

      // A branch moves with its children, which stay open.
      await item('next').focus()
      await page.keyboard.press('Alt+ArrowUp')
      await expect(status).toHaveText('Next moved to position 1 of 3')
      await expect(item('next')).toBeFocused()
      await expect
        .poll(() => shownRows(page))
        .toEqual(['next', 'audit', ...now, 'later'])
      await expect(item('export')).toHaveAttribute('aria-selected', 'true')

      await expectNoViolations()

      const trigger = page.getByRole('button', { name: 'Move CSV export' })
      await trigger.click()
      await expect(
        page.getByRole('menuitem', { name: 'To Now' }),
      ).toHaveAttribute('aria-disabled', 'true')
      await page.getByRole('menuitem', { name: 'To Next' }).click()
      await expect(status).toHaveText(
        'CSV export moved to Next, position 2 of 2',
      )
      await expect(trigger).toBeFocused()
      await expect
        .poll(() => shownRows(page))
        .toEqual(['next', 'audit', 'export', 'now', 'roles', 'search', 'later'])
      await expect(item('export')).toHaveAttribute('aria-selected', 'true')
      await expect.poll(() => tabStops(page)).toHaveLength(1)
    },
  )

  test('deferred children: rows exist only while their branch is open', async ({
    page,
  }) => {
    const { item, label, status, expectNoViolations } = await openExample(
      page,
      'deferred-children',
    )
    const rows = page.getByRole('treeitem', { includeHidden: true })
    await expect(rows).toHaveCount(6)
    await item('February').focus()
    await page.keyboard.press('ArrowRight')
    await expect(rows).toHaveCount(6 + 28)
    // The selection was in the model while its row did not exist.
    await expect(item('February/14')).toHaveAttribute('aria-selected', 'true')
    await expectNoViolations()

    await page.keyboard.press('ArrowRight')
    await expect(item('February/1')).toBeFocused()
    // Closing by pointer removes the focused row; its branch takes over.
    await label('February').click()
    await expect(rows).toHaveCount(6)
    await expect(item('February')).toBeFocused()
    await expect(item('February')).toHaveAttribute('aria-expanded', 'false')
    await expect.poll(() => tabStops(page)).toEqual(['February'])
    await expect(status).toHaveText('Selected: February')
  })

  test('very long tree: every key reaches all 10,000 files, and a hidden one can be shown', async ({
    page,
  }) => {
    const { item, status, expectNoViolations } = await openExample(
      page,
      'long-list',
    )
    const rows = page.getByRole('treeitem')
    const last = 'support/utils/support-100.ts'
    await page.getByRole('button', { name: 'Open all folders' }).click()
    await item('accounts').focus()
    await page.keyboard.press('End')
    await expect(item(last)).toBeFocused()
    await expect(item(last)).toBeInViewport()
    await expect(item(last)).toHaveAttribute('aria-level', '3')
    await expect(item(last)).toHaveAttribute('aria-setsize', '100')
    expect(await rows.count()).toBeLessThan(40)
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('support-100.ts')
    await expectNoViolations()

    // Typing finds a folder that is not in the page.
    await page.keyboard.type('catalog')
    await expect(item('catalog')).toBeFocused()
    await expect(item('catalog')).toBeInViewport()

    // Close the folders around the selected file, then ask for it.
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(item('support')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(item('support')).toHaveAttribute('aria-expanded', 'false')
    await expect(item(last)).toHaveCount(0)
    const show = page.getByRole('button', { name: 'Show in tree' })
    await show.click()
    await expect(item(last)).toBeInViewport()
    await expect(show).toBeFocused()
  })
})
