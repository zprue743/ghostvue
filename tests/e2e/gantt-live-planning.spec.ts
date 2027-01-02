import type { Locator, Page } from '@playwright/test'

import type {
  CalendarDate,
  GanttChangeRequest,
  GanttExposed,
  GanttOutcome,
  GanttTask,
} from '../../packages/vue/src'
import { expectNoAxeViolations } from '../support/axe'
import {
  ganttBar,
  ganttPlot,
  ganttRoot,
  ganttRow,
  ganttView,
} from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * `useGhostGanttPlanning` (docs/components/gantt-spec.md#gantt-0-12-planning): linked
 * tasks move while someone drags, and the page gets all of them in one request. The
 * fixture is apps/playground/gantt-planning.html.
 */

/** What the fixture page offers. */
interface GanttPlanningPage {
  answer: { value: 'accept' | 'reject' | 'wait' }
  requests: GanttChangeRequest[]
  tasks: { value: readonly GanttTask[] }
  chart: { value: GanttExposed | null }
  settle: (outcome: GanttOutcome) => void
}

declare global {
  interface Window {
    ganttPlanning: GanttPlanningPage
    /** The pointer of the last press. */
    pressed?: number
  }
}

test.use({ viewport: { width: 1280, height: 720 } })

async function openPlan(page: Page, playgroundUrl: string, query = '') {
  await page.goto(new URL(`/gantt-planning.html?${query}`, playgroundUrl).href)
  const chart = page.getByRole('treegrid', { name: 'Release plan' })
  await expect(chart).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return {
    chart,
    status: ganttRoot(chart).locator('[data-part="status"]'),
  }
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Not drawn')
  return box
}

const dayWidth = (chart: Locator): Promise<number> =>
  ganttView(chart)
    .locator('[data-gantt-day]')
    .first()
    .evaluate((label) => label.getBoundingClientRect().width)

/** Presses in the middle of a part and moves by whole days, without a release. */
async function startDrag(
  page: Page,
  chart: Locator,
  target: Locator,
  days: number,
): Promise<void> {
  const day = await dayWidth(chart)
  const { x, y, width, height } = await boxOf(target)
  const from = { x: x + width / 2, y: y + height / 2 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + days * day, from.y, { steps: 6 })
}

/** The dates in the rows, in order, without the rest of their cells. */
const readDates = (chart: Locator): Promise<string[]> =>
  chart
    .locator('[data-part="row"] [data-part="dates"]')
    .evaluateAll((cells) =>
      cells.map((cell) => cell.firstElementChild?.textContent ?? ''),
    )

/** Each request as plain data, so that two of them can be compared. */
const readRequests = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(
        JSON.stringify(
          window.ganttPlanning.requests.map(({ plan, ...request }) => ({
            ...request,
            finish: plan?.finish?.toString(),
          })),
          (_, value: unknown) =>
            value !== null && typeof value === 'object' && 'calendar' in value
              ? (value as CalendarDate).toString()
              : value,
        ),
      ) as {
        action: string
        taskIds: string[]
        finish: string
        changes: {
          kind: string
          taskId: string
          values: { schedule: Record<string, string> }
        }[]
      }[],
  )

const setAnswer = (page: Page, value: 'accept' | 'reject' | 'wait') =>
  page.evaluate((next) => {
    window.ganttPlanning.answer.value = next
  }, value)

const span = (start: string, finish: string) => ({
  schedule: {
    kind: 'span',
    start: `2027-06-${start}`,
    finish: `2027-06-${finish}`,
  },
})

test('a drag, the dialog and a call of the page ask for the same five changes @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const { chart, status } = await openPlan(page, playgroundUrl)
  await setAnswer(page, 'reject')
  const before = await readDates(chart)
  const design = ganttRow(chart, 'Design')

  const edge = ganttBar(chart, 'Design', 'finish-edge')
  await ganttBar(chart, 'Design').hover()
  await startDrag(page, chart, edge, 4)
  // All of them moved before the release, and nobody was asked.
  await expect(ganttRow(chart, 'Launch')).toHaveAccessibleName(
    'Launch Milestone, June 15',
  )
  expect(await readRequests(page)).toEqual([])
  await page.mouse.up()
  await expect(status).toHaveText('Design is signed off.')
  await expect(design).toHaveAccessibleDescription(/Design is signed off\./)
  expect(await readDates(chart)).toEqual(before)

  await design.press('Enter')
  const editor = page.getByRole('dialog', { name: 'Edit dates: Design' })
  await editor.getByRole('textbox', { name: 'Finish' }).fill('2027-06-07')
  await editor.getByRole('button', { name: 'Save' }).press('Enter')
  await expect.poll(async () => (await readRequests(page)).length).toBe(2)

  await setAnswer(page, 'accept')
  await page.evaluate(() => {
    const { chart, tasks } = window.ganttPlanning
    const [design] = tasks.value
    if (design?.schedule.kind !== 'span') throw new Error('No Design')
    return chart.value?.request('edit', [
      {
        kind: 'set-task',
        taskId: design.id,
        values: {
          schedule: {
            ...design.schedule,
            finish: design.schedule.finish.add({ days: 4 }),
          },
        },
        previous: { schedule: design.schedule },
      },
    ])
  })
  await expect(status).toHaveText(
    'Design: June 1 to June 7. 4 more tasks moved. The plan ends June 15, 2 working days later.',
  )

  const [dragged, typed, called] = await readRequests(page)
  expect(typed).toEqual(dragged)
  expect(called).toEqual(dragged)
  expect(dragged).toMatchObject({
    action: 'edit',
    taskIds: ['design'],
    finish: '2027-06-15',
    changes: [
      { kind: 'set-task', taskId: 'design', values: span('01', '07') },
      { kind: 'set-task', taskId: 'build', values: span('08', '11') },
      { kind: 'set-task', taskId: 'docs', values: span('08', '09') },
      { kind: 'set-task', taskId: 'review', values: span('14', '14') },
      {
        kind: 'set-task',
        taskId: 'launch',
        values: { schedule: { kind: 'milestone', date: '2027-06-15' } },
      },
    ],
  })
})

for (const way of ['Escape', 'a canceled pointer', 'a rejection'] as const) {
  test(`${way} puts back all of 20 linked tasks @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const { chart } = await openPlan(page, playgroundUrl, 'chain=20')
    await setAnswer(page, 'wait')
    const before = await readDates(chart)
    expect(before).toHaveLength(20)
    const bars = ganttPlot(chart).locator('[data-part="bar"]')
    const places = () =>
      bars.evaluateAll((all) =>
        all.map((bar) => Math.round(bar.getBoundingClientRect().left)),
      )
    const from = await places()
    // Browsers number the mouse differently.
    await page.evaluate(() => {
      window.addEventListener(
        'pointerdown',
        ({ pointerId }) => {
          window.pressed = pointerId
        },
        { capture: true },
      )
    })

    await startDrag(page, chart, ganttBar(chart, 'Task 1'), 3)
    await expect
      .poll(async () =>
        (await places()).every((left, at) => left > (from[at] ?? 0) + 60),
      )
      .toBe(true)
    if (way === 'Escape') {
      await page.keyboard.press('Escape')
    } else if (way === 'a canceled pointer') {
      await page.evaluate(() => {
        window.dispatchEvent(
          new PointerEvent('pointercancel', {
            pointerId: window.pressed ?? -1,
          }),
        )
      })
    } else {
      await page.mouse.up()
      const pending = ganttPlot(chart).locator('[data-gantt-pending]')
      await expect(pending).toHaveCount(20)
      await page.evaluate(() => {
        window.ganttPlanning.settle({ status: 'rejected', message: 'No.' })
      })
      await expect(pending).toHaveCount(0)
    }
    await expect.poll(() => readDates(chart)).toEqual(before)
    await expect.poll(places).toEqual(from)
    await page.mouse.up()
    expect(await readDates(chart)).toEqual(before)
    expect(await readRequests(page)).toHaveLength(way === 'a rejection' ? 1 : 0)
  })
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`float, limits and links stay at their bars during a drag in ${dir}`, async ({
    page,
    playgroundUrl,
  }) => {
    const { chart } = await openPlan(page, playgroundUrl, `dir=${dir}`)
    const sign = dir === 'rtl' ? -1 : 1
    const day = await dayWidth(chart)
    /** The edge of a part on the side where the days go on. */
    const edges = async (locator: Locator) => {
      const { x, width } = await boxOf(locator)
      return dir === 'rtl'
        ? { start: x + width, finish: x }
        : { start: x, finish: x + width }
    }
    const check = async (floatDays: number) => {
      const bar = await edges(ganttBar(chart, 'Mailing'))
      const float = await edges(ganttBar(chart, 'Mailing', 'float'))
      expect(float.start).toBeCloseTo(bar.finish, 0)
      expect((float.finish - float.start) * sign).toBeCloseTo(
        floatDays * day,
        0,
      )
    }
    // To the end of the plan, which the drag moves over a weekend.
    await check(1)
    await startDrag(page, chart, ganttBar(chart, 'Build', 'finish-edge'), sign)
    await expect(ganttRow(chart, 'Review')).toHaveAccessibleName(
      'Review June 11, 1 day',
    )
    await check(4)
    const link = await boxOf(
      ganttPlot(chart).locator('[data-part="connector"]').nth(2),
    )
    const review = await boxOf(ganttBar(chart, 'Review'))
    expect(link.x + link.width).toBeGreaterThan(review.x)
    expect(link.x).toBeLessThan(review.x + review.width)
    // A deadline and limits belong to days, and stay there.
    await page.mouse.up()
    const limit = await edges(ganttBar(chart, 'Photos', 'constraint').first())
    const photos = await edges(ganttBar(chart, 'Photos'))
    expect((photos.start - limit.start) * sign).toBeCloseTo(day, 0)
  })
}

test('the chart reaches as far as the tasks that move, and back', async ({
  page,
  playgroundUrl,
}) => {
  const { chart } = await openPlan(page, playgroundUrl)
  const { width } = await boxOf(ganttPlot(chart))
  await startDrag(page, chart, ganttBar(chart, 'Design'), 12)
  await expect(ganttRow(chart, 'Launch')).toHaveAccessibleName(
    /Milestone, June (2[2-9]|30)/,
  )
  expect((await boxOf(ganttPlot(chart))).width).toBeGreaterThan(width)
  await expect(ganttBar(chart, 'Launch', 'milestone')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect
    .poll(async () => (await boxOf(ganttPlot(chart))).width)
    .toBeCloseTo(width, 0)
  await page.mouse.up()
})

test('the rows say what the chart draws', async ({ page, playgroundUrl }) => {
  const { chart } = await openPlan(page, playgroundUrl)
  for (const [title, text] of [
    ['Design', /Critical\. No float\./],
    ['Docs', /2 working days of float\. Deadline June 9\./],
    ['Copy', /Deadline June 4, 2 working days late\./],
    [
      'Photos',
      /Starts no earlier than June 7\. Finishes no later than June 10\./,
    ],
    [
      'Mailing',
      /Set by hand\. Conflict: the link from Copy allows June 9 at the earliest\./,
    ],
  ] as const) {
    await expect(ganttRow(chart, title)).toHaveAccessibleDescription(text)
  }
  await expect(ganttRow(chart, 'Docs')).not.toHaveAccessibleDescription(
    /Critical/,
  )
  await expectNoAxeViolations(page)
})

test.describe('Gantt planning visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 })

  /** Gray and forced colors show that nothing depends on a color. */
  for (const look of ['light', 'dark', 'gray', 'forced-colors'] as const) {
    test(`${look} matches its snapshot`, async ({ page, playgroundUrl }) => {
      await page.emulateMedia({
        reducedMotion: 'reduce',
        ...(look === 'forced-colors' && { forcedColors: 'active' }),
      })
      const { chart } = await openPlan(
        page,
        playgroundUrl,
        look === 'dark' ? 'mode=dark' : '',
      )
      if (look === 'gray') {
        await page.addStyleTag({ content: 'body { filter: grayscale(1) }' })
      }
      await expect(ganttRoot(chart)).toHaveScreenshot(
        `gantt-planning-${look}.png`,
      )
    })
  }
})
