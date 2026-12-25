import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/** Rows that sit on a panel or page surface and show hover by color alone. */
const rows: readonly {
  id: GhostExampleId
  open?: 'click' | 'contextmenu'
  row: string
}[] = [
  { id: 'dropdown-menu/themed', open: 'click', row: '[role="menuitem"]' },
  {
    id: 'context-menu/themed',
    open: 'contextmenu',
    row: '[role="menuitem"]',
  },
  {
    id: 'menubar/themed',
    open: 'click',
    row: '[role="menu"] [role="menuitem"]',
  },
  { id: 'listbox/mail-list', row: '[role="option"][aria-selected="false"]' },
  { id: 'tree/themed', row: '.ghost-tree-trigger:not([data-selected])' },
]

test.describe('Hover on themed menu, listbox and tree rows', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const { id, open, row } of rows) {
      test(`${id} shows the hovered row in ${mode} mode`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const preview = await waitForExamplePreview(page, playgroundUrl, id)
        await page.evaluate((value) => {
          for (const host of document.querySelectorAll('[data-ghost-mode]')) {
            host.setAttribute('data-ghost-mode', value)
          }
          document.documentElement.setAttribute('data-ghost-mode', value)
        }, mode)

        const trigger = preview.locator('[data-part="trigger"]').first()
        if (open === 'click') await trigger.click()
        if (open === 'contextmenu') await trigger.click({ button: 'right' })

        // Menus are portaled out of the preview.
        const target = (open ? page : preview)
          .locator(`${row}:not([data-disabled])`)
          .first()
        await target.hover()

        // The row's own color, and the first opaque color behind it.
        await expect
          .poll(() =>
            target.evaluate((element) => {
              const context = document
                .createElement('canvas')
                .getContext('2d', { willReadFrequently: true })
              if (!context) throw new Error('No 2D canvas')
              const paint = (colors: readonly string[]) => {
                context.clearRect(0, 0, 1, 1)
                for (const color of colors) {
                  context.fillStyle = color
                  context.fillRect(0, 0, 1, 1)
                }
                return Array.from(context.getImageData(0, 0, 1, 1).data)
              }
              const behind: string[] = []
              for (
                let host = element.parentElement;
                host;
                host = host.parentElement
              ) {
                behind.unshift(getComputedStyle(host).backgroundColor)
              }
              const surface = paint(['white', ...behind])
              const hovered = paint([
                'white',
                ...behind,
                getComputedStyle(element).backgroundColor,
              ])
              return Math.max(
                ...surface.map((channel, index) =>
                  Math.abs(channel - (hovered[index] ?? 0)),
                ),
              )
            }),
          )
          .toBeGreaterThanOrEqual(8)
      })
    }
  }
})
