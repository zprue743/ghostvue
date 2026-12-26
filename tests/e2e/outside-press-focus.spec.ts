import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/**
 * A press on plain page content moves focus to `<body>` after the layer has
 * closed and returned focus. happy-dom has no such default action, so only a
 * browser shows whether focus survives it.
 */
const examples = [
  { id: 'popover/basic', name: 'Popover', role: 'button' },
  { id: 'select/basic', name: 'Select', role: 'combobox' },
  { id: 'tree-select/headless', name: 'Tree Select', role: 'combobox' },
  { id: 'dropdown-menu/basic', name: 'Dropdown Menu', role: 'button' },
] as const satisfies readonly {
  id: GhostExampleId
  name: string
  role: string
}[]

test.describe('Focus after a press on plain content', () => {
  for (const { id, name, role } of examples) {
    test(`${name} closes and returns focus to its trigger @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      const trigger = preview.getByRole(role).first()
      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(trigger).not.toBeFocused()

      await page.getByRole('heading', { level: 1 }).click()

      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()
    })
  }
})
