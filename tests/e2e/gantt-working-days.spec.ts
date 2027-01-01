import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { ganttBar, ganttLane, ganttPlot, ganttView } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostGantt non-working days, progress and baseline
 * (docs/components/gantt-spec.md#gantt-additions-non-working and
 * #gantt-additions-plan) on the gantt/working-days example. A day is 28 pixels
 * wide or more, and the page accepts every edit.
 */

async function openPlan(page: Page, playgroundUrl: string) {
  // Narrow, so that the list is one column and the timeline is in view.
  await page.setViewportSize({ width: 700, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'gantt/working-days',
  )
  const chart = preview.getByRole('treegrid', {
    name: 'Release plan against the approved dates',
  })
  await expect(chart).toBeVisible()
  return { preview, chart }
}

const row = (chart: Locator, title: string) =>
  chart.getByRole('row', { name: new RegExp(`^${title}`) })

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Not drawn')
  return box
}

/** Presses at a point, moves by whole days and releases. */
async function drag(
  page: Page,
  chart: Locator,
  point: { x: number; y: number },
  days: number,
) {
  const day = await ganttView(chart)
    .locator('[data-gantt-day]')
    .first()
    .evaluate((label) => label.getBoundingClientRect().width)
  await page.mouse.move(point.x, point.y)
  await page.mouse.down()
  await page.mouse.move(point.x + days * day, point.y, { steps: 8 })
  await page.mouse.up()
}

test.describe('GhostGantt working days, progress and baseline @component:GhostGantt', () => {
  test('a press on the progress, or on a bar over a shaded day, moves the bar', async ({
    page,
    playgroundUrl,
  }) => {
    const { chart } = await openPlan(page, playgroundUrl)
    const build = row(chart, 'Build')
    const progress = await boxOf(ganttBar(chart, 'Build', 'progress'))
    // Away from the start edge, which straddles the start of the bar.
    await drag(
      page,
      chart,
      {
        x: progress.x + progress.width / 2,
        y: progress.y + progress.height / 2,
      },
      1,
    )
    await expect(build).toHaveAccessibleName('Build June 5 to June 12, 8 days')

    const shaded = await boxOf(
      ganttPlot(chart).locator('[data-part="non-working"]').first(),
    )
    const bar = await boxOf(ganttBar(chart, 'Build'))
    await drag(
      page,
      chart,
      { x: shaded.x + shaded.width - 10, y: bar.y + bar.height / 2 },
      -1,
    )
    await expect(build).toHaveAccessibleName('Build June 4 to June 11, 8 days')
  })

  test('the baseline takes no press, leaves the finish edge free and stays in place', async ({
    page,
    playgroundUrl,
  }) => {
    const { chart } = await openPlan(page, playgroundUrl)
    const build = row(chart, 'Build')
    const baseline = ganttBar(chart, 'Build', 'baseline')
    const before = await boxOf(baseline)
    const hit = await page.evaluate(
      ({ x, y }) =>
        document.elementFromPoint(x, y)?.getAttribute('data-part') ?? null,
      { x: before.x + before.width / 2, y: before.y + before.height / 2 },
    )
    expect(hit).not.toBe('baseline')

    // From the lower end of the edge, which reaches toward the baseline.
    const edge = await boxOf(ganttBar(chart, 'Build', 'finish-edge'))
    await drag(
      page,
      chart,
      { x: edge.x + edge.width / 2, y: edge.y + edge.height - 2 },
      -2,
    )
    await expect(build).toHaveAccessibleName('Build June 4 to June 9, 6 days')
    expect(await boxOf(baseline)).toEqual(before)
  })

  test('each row reads its working days, progress and baseline before its error', async ({
    page,
    playgroundUrl,
  }) => {
    const { chart } = await openPlan(page, playgroundUrl)
    // June 5 to 7 are off, and so is June 13. Saturday, June 12, is worked.
    for (const [title, description] of [
      [
        'Design',
        '4 working days. 100% complete. Baseline June 1 to June 3, 3 days.',
      ],
      [
        'Build',
        '5 working days. 40% complete. Baseline June 4 to June 9, 6 days.',
      ],
      [
        'Review',
        '3 working days. 0% complete. Baseline June 10 to June 11, 2 days.',
      ],
      ['Launch', 'Baseline June 14.'],
    ] as const) {
      await expect(row(chart, title)).toHaveAccessibleDescription(description)
    }
  })

  for (const density of ['compact', 'comfortable', 'spacious'] as const) {
    test(`the baseline of a milestone stays in its ${density} row`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'gantt/working-days',
        { density },
      )
      const chart = preview.getByRole('treegrid')
      const lane = await boxOf(ganttLane(chart, 'Launch'))
      // The box around the turned square, so with its corners.
      const baseline = await boxOf(ganttBar(chart, 'Launch', 'baseline'))
      expect(baseline.y + baseline.height).toBeLessThanOrEqual(
        lane.y + lane.height,
      )
    })
  }

  for (const mode of ['light', 'dark'] as const) {
    test(`axe passes in ${mode}`, async ({ page, playgroundUrl }) => {
      await page.emulateMedia({ colorScheme: mode })
      await waitForExamplePreview(page, playgroundUrl, 'gantt/working-days', {
        mode,
      })
      await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
    })
  }
})

test.describe(
  'GhostGantt working days visual references',
  {
    tag: '@visual',
  },
  () => {
    test.use({ deviceScaleFactor: 1 })

    // The example's own references show the wide layout in light and dark.
    for (const { name, dir, forcedColors } of [
      { name: 'narrow', dir: 'ltr', forcedColors: 'none' },
      { name: 'narrow-rtl', dir: 'rtl', forcedColors: 'none' },
      { name: 'forced-colors', dir: 'ltr', forcedColors: 'active' },
    ] as const) {
      test(`${name} matches its snapshot`, async ({ page, playgroundUrl }) => {
        await page.emulateMedia({ forcedColors })
        const { preview } = await openPlan(page, playgroundUrl)
        await page.evaluate((value) => {
          document.documentElement.dir = value
        }, dir)
        await page.evaluate(() => document.fonts.ready)
        await expect(preview.locator('[data-ghost-gantt]')).toHaveScreenshot(
          `gantt-working-days-${name}.png`,
        )
      })
    }
  },
)
