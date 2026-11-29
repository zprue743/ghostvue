import { readFileSync } from 'node:fs'

import { docsTest as test, expect } from '../support/docs'
import { exampleSourceBlock, openExampleSource } from './docs-example-source'

const explorerId = 'tree/themed'
const longFilename = 'Design system accessibility review checklist.md'

for (const mode of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test(`Tree guide teaches selection, disclosure, and RTL at ${String(width)} px in ${mode}`, async ({
      page,
      docsUrl,
    }) => {
      await page.setViewportSize({ width, height: 850 })
      await page.addInitScript((appearance) => {
        localStorage.setItem('vitepress-theme-appearance', appearance)
      }, mode)
      await page.goto(`${docsUrl}/components/tree.html`)
      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )

      const explorer = page.locator(`[data-example-id="${explorerId}"]`)
      const tree = explorer.getByRole('tree', { name: 'Library' })
      const item = (name: string) =>
        tree.getByRole('treeitem', { name, exact: true })
      const components = item('Components')
      const button = item('Button')
      const forms = item('Forms')
      const input = item('Input')
      const filename = item(longFilename)
      const selected = (value: string) =>
        explorer.getByText(`Selected: ${value}`, { exact: true })
      const chevron = explorer.getByTestId('components-chevron')

      await expect(
        page.locator('main [data-example-id]').first(),
      ).toHaveAttribute('data-example-id', explorerId)
      await expect(tree).toHaveAttribute('data-themed', '')
      await expect(selected('components/tree')).toBeVisible()
      await components.focus()
      await page.keyboard.press('ArrowRight')
      await expect(button).toBeFocused()
      await expect(selected('components/tree')).toBeVisible()
      await page.keyboard.press('ArrowLeft')
      await expect(components).toBeFocused()

      await chevron.click()
      await expect(components).toHaveAttribute('aria-expanded', 'false')
      await expect(components).toHaveAttribute('aria-selected', 'false')
      await expect(selected('components/tree')).toBeVisible()
      await components.getByText('Components', { exact: true }).click()
      await expect(components).toHaveAttribute('aria-selected', 'true')
      await expect(components).toHaveAttribute('aria-expanded', 'false')
      await expect(selected('components')).toBeVisible()

      await components.focus()
      await page.keyboard.press('ArrowRight')
      await expect(components).toHaveAttribute('aria-expanded', 'true')
      await forms.focus()
      await page.keyboard.press('ArrowRight')
      await expect(forms).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('ArrowRight')
      await expect(input).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(filename).toBeFocused()
      await expect(filename).toHaveAccessibleName(longFilename)
      await expect
        .poll(() =>
          tree.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        )
        .toBe(true)

      const rtl = explorer.getByRole('button', { name: 'Right-to-left' })
      await rtl.click()
      await expect(rtl).toHaveAttribute('aria-pressed', 'true')
      await expect(tree).toHaveAttribute('data-dir', 'rtl')
      await expect(tree).toHaveCSS('direction', 'rtl')
      await expect(selected('components')).toBeVisible()
      await expect(forms).toHaveAttribute('aria-expanded', 'true')
      await forms.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(input).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(forms).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(forms).toHaveAttribute('aria-expanded', 'false')
    })
  }
}

test('Tree guide discloses and copies the exact themed explorer source', async ({
  context,
  page,
  docsUrl,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(`${docsUrl}/components/tree.html`)
  const example = page.locator(`[data-example-id="${explorerId}"]`)
  await openExampleSource(page, explorerId)
  await expect(exampleSourceBlock(page, explorerId)).toContainText(
    '@ghostvue/themes',
  )
  await expect(exampleSourceBlock(page, explorerId)).toContainText(
    'action="toggle"',
  )
  await expect(exampleSourceBlock(page, explorerId)).toContainText(
    'action="select"',
  )
  await example
    .getByRole('button', {
      name: 'Copy Workspace explorer source',
      exact: true,
    })
    .click()
  const source = readFileSync('examples/tree/themed.vue', 'utf8')
  await expect
    .poll(async () =>
      (await page.evaluate(() => navigator.clipboard.readText())).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    .toBe(source.replaceAll('\r\n', '\n'))

  for (const id of ['basic', 'multi-select', 'split-trigger', 'rtl']) {
    await expect(page.locator(`[data-example-id="tree/${id}"]`)).toHaveCount(1)
  }
})
