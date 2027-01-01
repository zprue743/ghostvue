import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { ganttBar, ganttPlot } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostGantt dependency types
 * (docs/components/gantt-spec.md#gantt-additions-dependencies) on the
 * gantt/dependency-types example, which has one link of each type.
 */

const TYPES = {
  'finish-to-start': ['finish', 'start'],
  'start-to-start': ['start', 'start'],
  'finish-to-finish': ['finish', 'finish'],
  'start-to-finish': ['start', 'finish'],
} as const

for (const dir of ['ltr', 'rtl'] as const) {
  test(`GhostGantt connectors join the two edges their type names, ${dir} @component:GhostGantt`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'gantt/dependency-types',
    )
    await page.evaluate((value) => {
      document.documentElement.dir = value
    }, dir)
    const chart = preview.getByRole('treegrid', { name: 'Magazine plan' })
    await expect(chart).toBeVisible()

    /*
     * Each connector as drawn, and again as a link that runs backward and one
     * whose two edges fall on the same day. `run` is where it leaves the
     * predecessor and `drop` where its arrow meets the successor, in pixels
     * from the start of the timeline.
     */
    const drawn = await ganttPlot(chart).evaluate((plot: HTMLElement) => {
      const rtl = getComputedStyle(plot).direction === 'rtl'
      const { left, right } = plot.getBoundingClientRect()
      const from = (x: number) => (rtl ? right - x : x - left)
      return [
        ...plot.querySelectorAll<HTMLElement>('[data-part="connector"]'),
      ].flatMap((connector) => {
        const read = (name: string) =>
          Number(connector.style.getPropertyValue(name))
        const own = [
          read('--ghost-gantt-from-day'),
          read('--ghost-gantt-to-day'),
        ] as const
        return [own, [9, 5] as const, [7, 7] as const].map(
          ([fromDay, toDay]) => {
            connector.style.setProperty(
              '--ghost-gantt-from-day',
              String(fromDay),
            )
            connector.style.setProperty('--ghost-gantt-to-day', String(toDay))
            const box = connector.getBoundingClientRect()
            const start = from(rtl ? box.right : box.left)
            const end = from(rtl ? box.left : box.right)
            const back =
              Number.parseFloat(
                getComputedStyle(connector).borderInlineStartWidth,
              ) > 0
            return {
              type: connector.dataset['type'],
              fromDay,
              toDay,
              run: back ? end : start,
              drop: back ? start : end,
            }
          },
        )
      })
    })

    const DAY = 24
    expect(new Set(drawn.map(({ type }) => type))).toEqual(
      new Set(Object.keys(TYPES)),
    )
    for (const { type, fromDay, toDay, run, drop } of drawn) {
      const name = `${type ?? ''} from ${String(fromDay)} to ${String(toDay)}`
      const [, edge] = TYPES[type as keyof typeof TYPES]
      expect(Math.abs(run - fromDay * DAY), name).toBeLessThan(1)
      // The arrow points into the bar, just inside the named edge.
      const inside = (drop - toDay * DAY) * (edge === 'start' ? 1 : -1)
      expect(inside, name).toBeGreaterThan(1)
      expect(inside, name).toBeLessThan(10)
    }

    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
  })
}

test('GhostGantt links are drawn at the edges of the bars they name @component:GhostGantt', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'gantt/dependency-types',
  )
  const chart = preview.getByRole('treegrid', { name: 'Magazine plan' })
  const days = (title: string) =>
    ganttBar(chart, title).evaluate((bar: HTMLElement) => {
      const start = Number(bar.style.getPropertyValue('--ghost-gantt-offset'))
      const length = Number(bar.style.getPropertyValue('--ghost-gantt-days'))
      return { start, finish: start + length }
    })
  for (const [type, from, to] of [
    ['start-to-start', 'Write', 'Edit'],
    ['finish-to-finish', 'Edit', 'Layout'],
    ['finish-to-start', 'Layout', 'Print'],
    ['start-to-finish', 'Print', 'Old edition on sale'],
  ] as const) {
    const [fromEdge, toEdge] = TYPES[type]
    const connector = ganttPlot(chart).locator(
      `[data-part="connector"][data-type="${type}"]`,
    )
    const ends = await connector.evaluate((element: HTMLElement) => [
      Number(element.style.getPropertyValue('--ghost-gantt-from-day')),
      Number(element.style.getPropertyValue('--ghost-gantt-to-day')),
    ])
    expect(ends, type).toEqual([
      (await days(from))[fromEdge],
      (await days(to))[toEdge],
    ])
  }
})
