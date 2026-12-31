import { expect, test, type Locator, type Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support'
import { startStaticServer } from './static-server'

/**
 * Forced-colors (Windows High Contrast) baselines for the key interactive
 * families beyond GhostButton, which has its own matrix in
 * button-states.spec.ts. One themed example per family on the default theme,
 * light mode, comfortable density, so a shot shows what a consumer app paints
 * when the OS forces system colors. Overlays are opened first and the
 * floating surface is captured, because forced colors repaint its elevation.
 *
 * Kept deliberately small: each entry is one screenshot.
 */
interface ForcedColorsCase {
  id: GhostExampleId
  /** Opens an overlay and returns the surface to capture instead of the preview. */
  open?: (page: Page) => Promise<Locator>
}

const cases: readonly ForcedColorsCase[] = [
  // Fields and inputs: disabled, readonly, invalid, and required states.
  { id: 'input/states' },
  { id: 'number-input/themed' },
  // Checkboxes, radios, switches.
  { id: 'checkbox/themed' },
  { id: 'radio-group/themed' },
  { id: 'switch/states' },
  // The same in error: a thicker edge, as there is no danger color.
  { id: 'checkbox/invalid' },
  { id: 'radio-group/invalid' },
  { id: 'switch/invalid' },
  // Dialogs and overlays.
  {
    id: 'dialog/themed',
    open: async (page) => {
      await page.getByRole('button', { name: "What's new in 4.2" }).click()
      return page.getByRole('dialog')
    },
  },
  // Menus, selects, comboboxes: the open listbox shows the checked option.
  {
    id: 'select/themed',
    open: async (page) => {
      await page.getByRole('combobox').first().click()
      return page.getByRole('listbox')
    },
  },
  // Tabs and accordions.
  { id: 'tabs/themed' },
  { id: 'accordion/themed' },
  {
    id: 'collapsible/themed',
    open: async (page) => {
      const trigger = page.getByRole('button', { name: /^Reveal inventory/ })
      // By keyboard, so no pointer rests on it.
      await trigger.press('Enter')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      return page.getByTestId('ghost-example-preview')
    },
  },
  // Upload states: the tones are gone; the icon and the words remain.
  { id: 'file-upload/upload-queue' },
  // Progress and sliders.
  { id: 'progress/themed' },
  { id: 'slider/vertical' },
  // Selection grids: selected day and current page.
  { id: 'calendar/themed' },
  { id: 'pagination/themed' },
  // Code block: Copy and fold buttons keep a border; the fold fade is gone.
  { id: 'code-block/highlighted' },
  // Diff: tints are gone; signs and the edge of changed rows remain.
  { id: 'diff/file-change' },
]

test.describe('forced-colors visual baselines', { tag: '@visual' }, () => {
  test.use({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  })

  for (const { id, open } of cases) {
    test(`${id} matches the forced-colors snapshot`, async ({ page }) => {
      const playground = await startStaticServer('apps/playground/dist')

      try {
        await page.emulateMedia({
          forcedColors: 'active',
          reducedMotion: 'reduce',
        })
        const preview = await waitForExamplePreview(page, playground.url, id, {
          theme: 'default',
          density: 'comfortable',
          mode: 'light',
        })
        await page.evaluate(() => document.fonts.ready)

        const target = open ? await open(page) : preview
        await expect(target).toBeVisible()
        // Forced colors remove every decorative shadow on the captured surface.
        await expect(target).toHaveCSS('box-shadow', 'none')

        await expect(target).toHaveScreenshot(
          `${id.replaceAll('/', '-')}-forced-colors.png`,
        )
      } finally {
        await playground.close()
      }
    })
  }
})

test.describe('forced-colors checked indicators', () => {
  test('radio and select checked states keep a Highlight indicator', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.emulateMedia({ forcedColors: 'active' })
      await waitForExamplePreview(page, playground.url, 'radio-group/themed', {
        theme: 'default',
        mode: 'light',
      })

      // Without the recipe the dot's fill is forced to Canvas and vanishes.
      const checked = page.getByRole('radio', { checked: true })
      await expect(checked).toHaveCSS('forced-color-adjust', 'none')
      const dot = await checked.evaluate(
        (element) => getComputedStyle(element, '::after').backgroundColor,
      )
      const canvas = await page.evaluate(() => {
        const probe = document.createElement('div')
        probe.style.backgroundColor = 'Canvas'
        document.body.append(probe)
        const color = getComputedStyle(probe).backgroundColor
        probe.remove()
        return color
      })
      expect(dot).not.toBe(canvas)

      await waitForExamplePreview(page, playground.url, 'select/themed', {
        theme: 'default',
        mode: 'light',
      })
      await page.getByRole('combobox').first().click()
      const option = page.getByRole('option', { selected: true })
      await expect(option).toHaveCSS('forced-color-adjust', 'none')
    } finally {
      await playground.close()
    }
  })

  for (const scheme of ['light', 'dark'] as const) {
    test(`checkbox marks use system colors in ${scheme}`, async ({ page }) => {
      const playground = await startStaticServer('apps/playground/dist')

      try {
        await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme })
        await waitForExamplePreview(page, playground.url, 'checkbox/themed', {
          theme: 'default',
          mode: scheme,
        })
        const system = (color: string) =>
          page.evaluate((value) => {
            const probe = document.createElement('div')
            probe.style.color = value
            probe.style.forcedColorAdjust = 'none'
            document.body.append(probe)
            const computed = getComputedStyle(probe).color
            probe.remove()
            return computed
          }, color)
        const box = (name: string) =>
          page
            .getByRole('checkbox', { name, exact: true })
            .evaluate((element) => {
              const style = getComputedStyle(element, '::before')
              return {
                check: style.color,
                dash: style.backgroundImage,
                fill: style.backgroundColor,
              }
            })

        const on = {
          mark: await system('HighlightText'),
          fill: await system('Highlight'),
        }
        const off = {
          mark: await system('GrayText'),
          fill: await system('ButtonFace'),
        }
        const dash = (mark: string) => `linear-gradient(${mark}, ${mark})`

        expect(await box('Checked')).toMatchObject({
          check: on.mark,
          fill: on.fill,
        })
        expect(await box('Mixed')).toMatchObject({
          dash: dash(on.mark),
          fill: on.fill,
        })
        expect(await box('Disabled, checked')).toMatchObject({
          check: off.mark,
          fill: off.fill,
        })
        // The example has no disabled mixed box, so put one in that state.
        await page
          .getByRole('checkbox', { name: 'Disabled', exact: true })
          .evaluate((element) => {
            element.setAttribute('data-state', 'indeterminate')
          })
        expect(await box('Disabled')).toMatchObject({
          dash: dash(off.mark),
          fill: off.fill,
        })
      } finally {
        await playground.close()
      }
    })
  }
})
