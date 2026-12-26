import type { Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import {
  AxeBuilder,
  expect,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * The two recipes of docs/components/tabs-spec.md#tabs-recipes: tabs that open
 * and close, and tabs in the address.
 */

const OPEN_FILES = 'tabs/open-files' satisfies GhostExampleId
const ADDRESS = 'tabs/address' satisfies GhostExampleId

async function expectNoViolations(page: Page): Promise<void> {
  // Firefox can crash when axe runs after role queries. Chromium and WebKit scan
  // the same markup.
  if (page.context().browser()?.browserType().name() === 'firefox') return
  const results = await new AxeBuilder({ page })
    .include('[data-testid="ghost-example-preview"]')
    .analyze()
  expect(results.violations).toEqual([])
}

test.describe('Tabs that open and close', () => {
  async function openExample(page: Page, playgroundUrl: string) {
    const preview = await waitForExamplePreview(page, playgroundUrl, OPEN_FILES)
    return {
      preview,
      tab: (name: string) => preview.getByRole('tab', { name, exact: true }),
      cross: (name: string) =>
        preview
          .getByRole('tab', { name, exact: true })
          .locator('[aria-hidden="true"]'),
      field: (name: string) =>
        preview.getByRole('textbox', { name: `Text of ${name}` }),
      newTab: preview.getByRole('button', { name: 'New tab' }),
      selected: preview.locator('[role="tab"][aria-selected="true"]'),
    }
  }

  test(
    'Delete closes the middle, the last and the only tab, and focus follows',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { preview, tab, newTab, selected } = await openExample(
        page,
        playgroundUrl,
      )
      await expectNoViolations(page)
      await expect(tab('readme.md')).toHaveAttribute(
        'aria-keyshortcuts',
        'Delete',
      )

      await tab('readme.md').focus()
      await page.keyboard.press('ArrowRight')
      await expect(tab('changes.md')).toBeFocused()

      // Middle: the tab that takes its place.
      await page.keyboard.press('Delete')
      await expect(tab('changes.md')).toHaveCount(0)
      await expect(tab('tasks.md')).toBeFocused()
      await expect(tab('tasks.md')).toHaveAttribute('aria-selected', 'true')
      await expect(
        preview.getByRole('tabpanel', { name: 'tasks.md' }),
      ).toBeVisible()

      // Last: the new last one.
      await page.keyboard.press('Delete')
      await expect(tab('readme.md')).toBeFocused()
      await expect(tab('readme.md')).toHaveAttribute('aria-selected', 'true')

      // Only: nothing is selected.
      await page.keyboard.press('Delete')
      await expect(preview.getByText('No open files.')).toBeVisible()
      await expect(preview.getByRole('tablist')).toHaveCount(0)
      await expect(newTab).toBeFocused()
      await expectNoViolations(page)

      await page.keyboard.press('Enter')
      await expect(selected).toHaveAccessibleName('note-1.md')
      await expect(
        preview.getByRole('tabpanel', { name: 'note-1.md' }),
      ).toBeVisible()
      await page.keyboard.press('Shift+Tab')
      await expect(tab('note-1.md')).toBeFocused()
    },
  )

  test(
    'Delete on the first tab selects the next one',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { tab } = await openExample(page, playgroundUrl)
      await tab('readme.md').focus()
      await page.keyboard.press('Delete')
      await expect(tab('changes.md')).toBeFocused()
      await expect(tab('changes.md')).toHaveAttribute('aria-selected', 'true')
    },
  )

  test(
    'the × of another tab leaves the selection, the focus and the draft alone',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { tab, cross, field } = await openExample(page, playgroundUrl)
      await field('readme.md').fill('A draft')
      await cross('tasks.md').click()
      await expect(tab('tasks.md')).toHaveCount(0)
      await expect(tab('readme.md')).toHaveAttribute('aria-selected', 'true')
      await expect(field('readme.md')).toBeFocused()
      await expect(field('readme.md')).toHaveValue('A draft')

      // A lazy panel keeps its draft over a visit elsewhere.
      await tab('changes.md').click()
      await expect(field('changes.md')).toBeVisible()
      await tab('readme.md').click()
      await expect(field('readme.md')).toHaveValue('A draft')
    },
  )

  test(
    'closing the selected tab from its panel or with × moves lost focus only',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { preview, tab, cross, field, newTab } = await openExample(
        page,
        playgroundUrl,
      )
      // With × while the caret is in its panel.
      await field('readme.md').focus()
      await cross('readme.md').click()
      await expect(tab('changes.md')).toBeFocused()

      // From the button in the panel.
      await preview.getByRole('button', { name: 'Close changes.md' }).focus()
      await page.keyboard.press('Enter')
      await expect(tab('tasks.md')).toBeFocused()

      // Focus that is not lost stays.
      await newTab.focus()
      await cross('tasks.md').click()
      await expect(preview.getByText('No open files.')).toBeVisible()
      await expect(newTab).toBeFocused()
    },
  )

  test(
    'the strip stays on one row and shows a tab that was added past its end',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 340, height: 700 })
      const { preview, newTab, selected } = await openExample(
        page,
        playgroundUrl,
      )
      const strip = preview.getByRole('tablist')
      const height = (await strip.boundingBox())?.height
      for (const name of ['note-1.md', 'note-2.md', 'note-3.md']) {
        await newTab.click()
        await expect(selected).toHaveAccessibleName(name)
        await expect(selected).toBeInViewport({ ratio: 0.99 })
      }
      expect((await strip.boundingBox())?.height).toBe(height)
      // The page itself does not scroll sideways.
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true)
    },
  )
})

test.describe('Tabs in the address', () => {
  async function openExample(page: Page, playgroundUrl: string) {
    const preview = await waitForExamplePreview(page, playgroundUrl, ADDRESS)
    const address = preview.locator('code')
    return {
      preview,
      tab: (name: string) => preview.getByRole('tab', { name }),
      button: (name: string) => preview.getByRole('button', { name }),
      expectAt: async (url: string, name: string) => {
        await expect(address).toHaveText(url)
        await expect(preview.getByRole('tab', { name })).toHaveAttribute(
          'aria-selected',
          'true',
        )
        await expect(preview.getByRole('tabpanel')).toHaveCount(1)
        await expect(preview.getByRole('tabpanel', { name })).toBeVisible()
      },
    }
  }

  test(
    'opening a tab adds one entry, passing one adds none, and Back and Forward follow',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { preview, tab, button, expectAt } = await openExample(
        page,
        playgroundUrl,
      )
      await expectAt('/reports?month=june', 'Overview')
      await expectNoViolations(page)
      // Unopened panels exist for `aria-controls`, without their content.
      await expect(preview.locator('[role="tabpanel"]')).toHaveCount(4)
      await expect(preview.getByText('Three invoices')).toHaveCount(0)

      await tab('Overview').focus()
      await page.keyboard.press('ArrowRight')
      await expect(tab('Usage')).toBeFocused()
      await expectAt('/reports?month=june', 'Overview')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Enter')
      await expectAt('/reports?month=june&tab=invoices', 'Invoices')
      // Selecting the current tab again adds nothing.
      await page.keyboard.press('Enter')
      await tab('Usage').click()
      await expectAt('/reports?month=june&tab=usage', 'Usage')

      await button('Back').click()
      await expectAt('/reports?month=june&tab=invoices', 'Invoices')
      await button('Back').click()
      await expectAt('/reports?month=june', 'Overview')
      await expect(button('Back')).toHaveAttribute('aria-disabled', 'true')
      await button('Forward').click()
      await expectAt('/reports?month=june&tab=invoices', 'Invoices')
      await expectNoViolations(page)
    },
  )

  for (const [link, value] of [
    ['Open a link to a removed tab', 'exports'],
    ['Open a link to a disabled tab', 'audit'],
  ] as const) {
    test(
      `${link}: shows the default tab`,
      { tag: '@cross-browser' },
      async ({ page, playgroundUrl }) => {
        const { tab, button, expectAt } = await openExample(page, playgroundUrl)
        await tab('Usage').click()
        await button(link).click()
        await expectAt(`/reports?month=june&tab=${value}`, 'Overview')
        await button('Back').click()
        await expectAt('/reports?month=june&tab=usage', 'Usage')
      },
    )
  }
})
