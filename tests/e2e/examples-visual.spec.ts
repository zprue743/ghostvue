import type { Locator } from '@playwright/test'

import { ghostExamples } from '../../examples/registry'
import { waitForExamplePreview, type GhostExampleHost } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

/**
 * Scroll-spy examples paint active link state on the next animation frame after
 * mount. Wait for that pass so CI prebuilt previews match Docker baselines.
 */
async function stabilizeScrollSpyExample(preview: Locator): Promise<void> {
  const root = preview.locator('[data-part="root"]').first()
  await expect(root).toBeVisible()
  await expect(preview.locator('a[data-part="link"]').first()).toBeVisible()
  await root.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      }),
  )
}

/**
 * The select-all-matching example is idle on load, which hides the feature it
 * documents. Select the visible page so the baseline shows the selected rows,
 * the selected count, and the "Select all N matching" opt-in in the bulk bar.
 */
async function selectSelectAllMatchingPage(preview: Locator): Promise<void> {
  const selectAll = preview.getByRole('checkbox', {
    name: 'Select all invoices on this page',
  })
  // Keyboard, not a click, and the pointer parked off the canvas, so no row
  // hover state lands in the baseline.
  await preview.page().mouse.move(0, 0)
  await selectAll.focus()
  await selectAll.press('Space')
  await expect(selectAll).toBeChecked()
  await expect(preview.getByTestId('selected-count')).toHaveText('10 selected')
  await expect(
    preview.getByRole('button', { name: 'Select all 2,300 unpaid invoices' }),
  ).toBeVisible()
  // Keep the activated checkbox's focus ring out of the baseline.
  await preview.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  })
}

/** The hours of two tasks as a range, which this example is about. */
async function selectPlannedHours(preview: Locator): Promise<void> {
  const cell = (row: number, week: number) =>
    preview.locator(
      `tbody tr:nth-child(${String(row)}) [data-column-id=week-${String(week)}]`,
    )
  await cell(2, 1).click()
  await cell(3, 3).click({ modifiers: ['Shift'] })
  await expect(preview.locator('[aria-selected=true]')).toHaveCount(6)
  await preview.page().mouse.move(0, 0)
}

/**
 * The clock-change week opens on Monday morning, six days before the change
 * it documents. Scroll its timeline so the Sunday clock-change marker sits
 * mid-scroller: the baseline then shows the day start, both 1:00 AM labels,
 * the marker, and the Backup and Search reindex events around it.
 */
async function scrollToClockChange(preview: Locator): Promise<void> {
  const timeline = preview.locator('[data-part="timeline"]')
  const marker = timeline.locator('[data-part="clock-change"]')
  await expect(marker).toHaveCount(1)
  await timeline.evaluate((element) => {
    const change = element.querySelector('[data-part="clock-change"]')
    if (!(change instanceof HTMLElement)) return
    const offset =
      change.getBoundingClientRect().top -
      element.getBoundingClientRect().top +
      element.scrollTop
    element.scrollTop = offset - element.clientHeight / 2
  })
  await expect(marker).toBeInViewport()
  const repeated = timeline.locator('[data-part="hour"][data-repeated]')
  await expect(repeated).toHaveCount(2)
  for (const label of await repeated.all()) {
    await expect(label).toBeInViewport()
  }
  for (const id of ['backup', 'reindex']) {
    await expect(
      timeline.locator(`[data-part="row"][data-event-id="${id}"]`),
    ).toBeInViewport()
  }
}

const modes = ['light', 'dark'] as const

/**
 * Token hosts the baselines cover. The route never adds `.ghost-theme`, never
 * resizes controls, and never pads the canvas from the test, so a screenshot
 * shows what the docs canvas and a consumer app render.
 *
 * - `docs`: the docs first paint (`default`, density unset). Every example.
 * - `default-comfortable`: the library default theme at an explicit density.
 *   Themed examples only; headless examples have no recipe to vary.
 */
const hosts = [
  { name: 'docs', host: {}, layers: ['headless', 'themed'] },
  {
    name: 'default-comfortable',
    host: { theme: 'default', density: 'comfortable' },
    layers: ['themed'],
  },
] as const satisfies readonly {
  name: string
  host: GhostExampleHost
  layers: readonly string[]
}[]

test.describe('example visual baselines', { tag: '@visual' }, () => {
  test.use({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  })

  for (const example of ghostExamples) {
    const slug = example.id.replaceAll('/', '-')

    for (const { name, host, layers } of hosts) {
      if (!(layers as readonly string[]).includes(example.layer)) continue
      const suffix = name === 'docs' ? '' : `-${name}`

      test(`${example.id} matches ${name} host snapshots in light and dark`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' })

        for (const mode of modes) {
          const preview = await waitForExamplePreview(
            page,
            playgroundUrl,
            example.id,
            { ...host, mode },
          )
          await page.evaluate(() => document.fonts.ready)
          // Server examples fetch on mount; capture the loaded page, not the
          // loading state. Static busy tables (skeleton, spinner) are not
          // DataTable roots and are captured as they are.
          await expect(
            preview.locator('[data-ghost-data-table][aria-busy="true"]'),
          ).toHaveCount(0)

          // The issue-triage example searches on mount as well; its results
          // table appears, idle, once the first search answers.
          if (example.id === 'query-builder/issue-triage') {
            await expect(
              preview.getByRole('region', { name: 'Matching issues' }),
            ).toHaveAttribute('aria-busy', 'false')
          }

          // The people in the shared filter are looked up after the page opens.
          if (example.id === 'query-builder/shared-filter') {
            await expect(
              preview.getByText('Assignee is any of Priya Raman, Jonas Weber'),
            ).toBeVisible()
          }

          if (example.id.startsWith('scroll-spy/')) {
            await stabilizeScrollSpyExample(preview)
          }

          if (example.id === 'data-table/select-all-matching') {
            await selectSelectAllMatchingPage(preview)
          }

          if (example.id === 'data-grid/ranges') {
            await selectPlannedHours(preview)
          }

          if (example.id === 'scheduler/clock-change-week') {
            await scrollToClockChange(preview)
          }

          await expect(preview).toHaveScreenshot(`${slug}${suffix}-${mode}.png`)
        }
      })
    }
  }

  // Each telescope's half of the event column, and the lanes inside it, in
  // both directions and on a phone. The loop above covers 1280px, light and
  // dark, from left to right.
  for (const { name, width, dir } of [
    { name: '390', width: 390, dir: 'ltr' },
    { name: 'rtl-1280', width: 1280, dir: 'rtl' },
    { name: 'rtl-390', width: 390, dir: 'rtl' },
  ] as const) {
    test(`scheduler/two-resources matches ${name} snapshots in light and dark`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })

      for (const mode of modes) {
        const preview = await waitForExamplePreview(
          page,
          playgroundUrl,
          'scheduler/two-resources',
          { mode },
        )
        await page.evaluate((direction) => {
          document.documentElement.dir = direction
        }, dir)
        await page.evaluate(() => document.fonts.ready)
        await expect(preview).toHaveScreenshot(
          `scheduler-two-resources-${name}-${mode}.png`,
        )
      }
    })
  }

  // GHO-222: closed themed panels must collapse to their trigger rows, with no
  // bordered strip of clipped body text, after a controlled Collapse all.
  for (const width of [390, 1280]) {
    test(`accordion/deployment-faq after Collapse all matches ${String(width)}px snapshots in light and dark`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })

      for (const mode of modes) {
        const preview = await waitForExamplePreview(
          page,
          playgroundUrl,
          'accordion/deployment-faq',
          { mode },
        )
        await page.evaluate(() => document.fonts.ready)
        await preview.getByRole('button', { name: 'Collapse all' }).click()
        for (const content of await preview
          .locator('[data-part="content"]')
          .all()) {
          await expect(content).toBeHidden()
        }
        // Keep the activated button's focus ring out of the baseline.
        await page.evaluate(() => {
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur()
          }
        })

        await expect(preview).toHaveScreenshot(
          `accordion-deployment-faq-collapsed-${String(width)}-${mode}.png`,
        )
      }
    })
  }
})
