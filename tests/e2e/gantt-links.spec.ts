import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { ganttBar as partOf, ganttLane, ganttView } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Drawing links (docs/components/gantt-spec.md#gantt-additions-0-10-links), on
 * the recipe fixture (apps/playground/gantt-recipe.html) with `?links`, which
 * lists each request and each drawn link and applies none, and in the
 * `gantt/draw-links` example.
 */

type Scale = 'day' | 'week' | 'month' | 'quarter'
type Dir = 'ltr' | 'rtl'
interface Point {
  readonly x: number
  readonly y: number
}

interface Fixture {
  remove: (id: string) => void
  unschedule: (id: string) => void
  moveToLastDay: (id: string) => void
  refresh: () => void
  extendRange: () => void
  setScale: (scale: Scale) => void
}
type FixtureCall = {
  [Name in keyof Fixture]: readonly [Name, ...Parameters<Fixture[Name]>]
}[keyof Fixture]

/** Changes the chart from the application, also in the middle of a gesture. */
function change(page: Page, call: FixtureCall): Promise<void> {
  return page.evaluate(([name, argument]) => {
    const { ganttFixture } = window as unknown as {
      ganttFixture: Record<string, (value?: string) => void>
    }
    ganttFixture[name]?.(argument)
  }, call)
}

async function openChart(
  page: Page,
  playgroundUrl: string,
  options: { scale?: Scale; dir?: Dir } = {},
): Promise<{ chart: Locator; log: Locator }> {
  const url = new URL('/gantt-recipe.html?links&columns=none', playgroundUrl)
  if (options.scale) url.searchParams.set('scale', options.scale)
  if (options.dir === 'rtl') url.searchParams.set('dir', 'rtl')
  await page.goto(url.href)
  const chart = page.getByRole('treegrid', { name: 'Release plan' })
  await expect(chart).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return { chart, log: page.getByTestId('gantt-log').getByRole('listitem') }
}

const rowOf = (chart: Locator, title: string) =>
  chart.getByRole('row', { name: new RegExp(`^${title}\\b`) })
const preview = (chart: Locator) =>
  ganttView(chart).locator('[data-part="link-preview"]')

async function boxOf(target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('Target is not rendered')
  return box
}

/** A point across an element: 0 is its start and 1 its end, also in RTL. */
async function pointAt(target: Locator, along = 0.5, dir: Dir = 'ltr') {
  const { x, y, width, height } = await boxOf(target)
  return {
    x: x + width * (dir === 'ltr' ? along : 1 - along),
    y: y + height / 2,
  }
}

interface Pointer {
  press: (point: Point) => Promise<void>
  move: (point: Point) => Promise<void>
  release: () => Promise<void>
}

function mouse(page: Page): Pointer {
  return {
    press: async ({ x, y }) => {
      await page.mouse.move(x, y)
      await page.mouse.down()
    },
    move: ({ x, y }) => page.mouse.move(x, y, { steps: 6 }),
    release: () => page.mouse.up(),
  }
}

/** A finger that is held until the gesture starts. */
async function finger(page: Page): Promise<Pointer> {
  const cdp = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: Point) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at ? [{ x: at.x, y: at.y, id: 1 }] : [],
    })
  let last: Point = { x: 0, y: 0 }
  return {
    press: async (point) => {
      last = point
      await send('touchStart', point)
      await page.waitForTimeout(650)
    },
    move: async (point) => {
      const from = last
      last = point
      for (let step = 1; step <= 4; step += 1) {
        await send('touchMove', {
          x: from.x + ((point.x - from.x) * step) / 4,
          y: from.y + ((point.y - from.y) * step) / 4,
        })
      }
    },
    release: async () => {
      await send('touchEnd')
    },
  }
}

async function drag(pointer: Pointer, from: Point, to: Point): Promise<void> {
  await pointer.press(from)
  await pointer.move(to)
  await pointer.release()
}

/**
 * Presses each handle, each edge and the body of a one-day bar and a milestone,
 * and checks that only the handles link and only the others edit.
 */
async function expectSeparateTargets(
  chart: Locator,
  log: Locator,
  pointer: Pointer,
  dir: Dir,
  scale: Scale,
): Promise<void> {
  const entries: string[] = []
  const onto = await pointAt(partOf(chart, 'Design', 'bar'), 0.9, dir)
  for (const title of ['Review', 'Launch']) {
    const id = title.toLowerCase()
    for (const end of ['start', 'finish'] as const) {
      const handle = await pointAt(partOf(chart, title, `link-${end}`))
      // Far enough to move the task, but still in its own row.
      await drag(pointer, handle, { x: handle.x + 90, y: handle.y })
      await expect(preview(chart)).toHaveCount(0)
      await expect(log).toHaveText(entries)
      await drag(pointer, handle, onto)
      entries.push(`link ${id} ${end}-to-finish design`)
      await expect(log).toHaveText(entries)
    }
  }
  if (scale === 'month' || scale === 'quarter') return
  for (const [title, part, intent] of [
    ['Review', 'start-edge', 'change-start'],
    ['Review', 'finish-edge', 'change-finish'],
    ['Review', 'bar', 'move'],
    ['Launch', 'milestone', 'move'],
  ] as const) {
    // A milestone's marker is at its start, and its text follows.
    const from = await pointAt(
      partOf(chart, title, part),
      part === 'milestone' ? 0.1 : 0.5,
      dir,
    )
    const outward = (part === 'start-edge') === (dir === 'ltr') ? -1 : 1
    const days = scale === 'day' ? 70 : 40
    // Into another row: that would be a target for a link.
    await drag(pointer, from, { x: from.x + outward * days, y: onto.y })
    await expect(log).toHaveCount(entries.length + 1)
    const last = `edit ${title.toLowerCase()} ${intent}`
    await expect(log.last()).toHaveText(last)
    entries.push(last)
  }
}

test.describe('GhostGantt links', () => {
  test.use({ viewport: { width: 1400, height: 900 } })

  for (const dir of ['ltr', 'rtl'] as const) {
    for (const scale of ['day', 'week', 'month', 'quarter'] as const) {
      test(`a handle never moves a task and an edge never draws a link (${scale}, ${dir})`, async ({
        page,
        playgroundUrl,
      }) => {
        const { chart, log } = await openChart(page, playgroundUrl, {
          scale,
          dir,
        })
        await expectSeparateTargets(chart, log, mouse(page), dir, scale)
      })
    }

    test(`the type names the two ends that were used (${dir}) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const { chart, log } = await openChart(page, playgroundUrl, { dir })
      const pointer = mouse(page)
      const entries: string[] = []
      for (const from of ['start', 'finish'] as const) {
        for (const to of ['start', 'finish'] as const) {
          await pointer.press(
            await pointAt(partOf(chart, 'Review', `link-${from}`)),
          )
          await pointer.move(
            await pointAt(
              partOf(chart, 'Build', 'bar'),
              to === 'start' ? 0.2 : 0.8,
              dir,
            ),
          )
          await expect(rowOf(chart, 'Build')).toHaveAttribute(
            'data-link-target',
            to,
          )
          await expect(partOf(chart, 'Build', `link-${to}`)).toHaveCSS(
            'opacity',
            '1',
          )
          await expect(rowOf(chart, 'Review')).toBeFocused()
          await pointer.release()
          entries.push(`link review ${from}-to-${to} build`)
          await expect(log).toHaveText(entries)
          await expect(chart.locator('[data-link-target]')).toHaveCount(0)
        }
      }
    })

    test(`handles at both ends of the range can be pressed (${dir})`, async ({
      page,
      playgroundUrl,
    }) => {
      const { chart, log } = await openChart(page, playgroundUrl, { dir })
      const pointer = mouse(page)
      // Design starts on the first day.
      const first = partOf(chart, 'Design', 'link-start')
      await drag(
        pointer,
        await pointAt(first),
        await pointAt(partOf(chart, 'Build', 'bar'), 0.2, dir),
      )
      await expect(log).toHaveText(['link design start-to-start build'])

      await change(page, ['moveToLastDay', 'review'])
      const last = partOf(chart, 'Review', 'link-finish')
      await ganttView(chart).evaluate(
        (element, sign) => {
          element.scrollLeft = sign * element.scrollWidth
        },
        dir === 'ltr' ? 1 : -1,
      )
      await drag(
        pointer,
        await pointAt(last),
        await pointAt(ganttLane(chart, 'Build'), 0.95, dir),
      )
      await expect(log.last()).toHaveText('link review finish-to-finish build')
    })

    test(`the line goes from the handle's end to the pointer (${dir})`, async ({
      page,
      playgroundUrl,
    }) => {
      const { chart } = await openChart(page, playgroundUrl, { dir })
      const pointer = mouse(page)
      const bar = await pointAt(partOf(chart, 'Design', 'bar'), 1, dir)
      await pointer.press(await pointAt(partOf(chart, 'Design', 'link-finish')))
      const sign = dir === 'ltr' ? 1 : -1
      const review = await pointAt(partOf(chart, 'Review', 'bar'))
      for (const to of [
        review,
        // Backward and up, and in the row it started from.
        { x: bar.x - sign * 60, y: (await boxOf(chart)).y + 90 },
        { x: bar.x + sign * 120, y: bar.y + 4 },
      ]) {
        await pointer.move(to)
        await expect(preview(chart)).toBeVisible()
        const line = await boxOf(preview(chart))
        const ends = dir === 'ltr' ? [bar.x, to.x] : [to.x, bar.x]
        const [left = 0, right = 0] = ends.sort((a, b) => a - b)
        expect(Math.abs(line.x - left)).toBeLessThanOrEqual(2)
        expect(Math.abs(line.x + line.width - right)).toBeLessThanOrEqual(2)
        const [top = 0, bottom = 0] = [bar.y, to.y].sort((a, b) => a - b)
        expect(Math.abs(line.y - top)).toBeLessThanOrEqual(2)
        expect(Math.abs(line.y + line.height - bottom)).toBeLessThanOrEqual(2)
      }
      await page.keyboard.press('Escape')
      await expect(preview(chart)).toHaveCount(0)
      await pointer.release()
    })
  }

  test('every cancellation calls nothing and leaves nothing @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const pointer = mouse(page)
    const cases: readonly (readonly [string, () => Promise<unknown>])[] = [
      ['Escape', () => page.keyboard.press('Escape')],
      ['the pressed task removed', () => change(page, ['remove', 'design'])],
      ['the target removed', () => change(page, ['remove', 'review'])],
      ['no dates to link', () => change(page, ['unschedule', 'design'])],
      ['no dates to join', () => change(page, ['unschedule', 'review'])],
      ['another scale', () => change(page, ['setScale', 'week'])],
      ['another range', () => change(page, ['extendRange'])],
      [
        'a lost pointer',
        () =>
          page.evaluate(() => {
            window.dispatchEvent(new Event('blur'))
          }),
      ],
    ]
    for (const [name, cancel] of cases) {
      const { chart, log } = await openChart(page, playgroundUrl)
      await pointer.press(await pointAt(partOf(chart, 'Design', 'link-finish')))
      const review = await pointAt(partOf(chart, 'Review', 'bar'))
      await pointer.move(review)
      await expect(rowOf(chart, 'Review')).toHaveAttribute('data-link-target')
      // An update that changes neither task goes on.
      await change(page, ['refresh'])
      await expect(preview(chart), name).toHaveCount(1)
      await cancel()
      await expect(preview(chart), name).toHaveCount(0)
      await expect(chart.locator('[data-link-target]'), name).toHaveCount(0)
      await pointer.release()
      await expect(log, name).toHaveCount(0)
      await expect(
        page.locator('[data-ghost-gantt] [role="status"]'),
        name,
        // The focus was on it, which is announced for every removed row.
      ).toHaveText(
        name === 'the pressed task removed' ? 'Design is no longer shown.' : '',
      )
    }
  })

  test('the chart scrolls while the pointer is at its bottom or top edge', async ({
    page,
    playgroundUrl,
  }) => {
    const { chart, log } = await openChart(page, playgroundUrl)
    await page.addStyleTag({
      content: '.release-plan-chart { max-block-size: 260px; }',
    })
    const pointer = mouse(page)
    await rowOf(chart, 'Discovery').hover()
    await pointer.press(
      await pointAt(partOf(chart, 'Discovery', 'link-finish')),
    )
    const view = ganttView(chart)
    const box = await boxOf(view)
    const scrolled = () => view.evaluate((element) => element.scrollTop)
    const end = await view.evaluate(
      (element) => element.scrollHeight - element.clientHeight,
    )
    const x = (await pointAt(partOf(chart, 'Launch', 'milestone'))).x
    await pointer.move({ x, y: box.y + box.height - 24 })
    await expect.poll(scrolled).toBeGreaterThan(end - 2)
    // The row that came under the still pointer is the target.
    const under = () =>
      chart
        .locator('[data-link-target]')
        .evaluateAll((rows) =>
          rows.map(
            (row) =>
              row.querySelector('[data-part="title"]')?.textContent.trim() ??
              '',
          ),
        )
    const launch = await pointAt(partOf(chart, 'Launch', 'milestone'))
    await pointer.move(launch)
    await expect.poll(under).toEqual(['Launch'])

    const header = await boxOf(chart.locator('[data-part="header"]'))
    await pointer.move({ x, y: header.y + header.height + 6 })
    await expect.poll(scrolled).toBe(0)
    await pointer.release()
    await expect(log).toHaveCount(0)
  })

  test('handles show on hover and focus, and never in print', async ({
    page,
    playgroundUrl,
  }) => {
    const { chart } = await openChart(page, playgroundUrl)
    const handle = partOf(chart, 'Build', 'link-finish')
    await expect(handle).toHaveCSS('opacity', '0')
    await rowOf(chart, 'Build').hover()
    await expect(handle).toHaveCSS('opacity', '1')
    await page.mouse.move(0, 0)
    await rowOf(chart, 'Build').focus()
    await expect(handle).toHaveCSS('opacity', '1')

    // A milestone's text starts after its handle.
    const marker = partOf(chart, 'Launch', 'milestone')
    const text = await marker.evaluate((element) => {
      const words = document.createRange()
      words.selectNodeContents(element)
      return words.getBoundingClientRect().left
    })
    const { x, width } = await boxOf(partOf(chart, 'Launch', 'link-finish'))
    expect(text).toBeGreaterThanOrEqual(x + width)

    await page.emulateMedia({ media: 'print' })
    await expect(handle).toBeHidden()
    await page.emulateMedia({ media: null })
    await expectNoAxeViolations(page)
  })

  test('the example draws a link, explains a refusal, and does both by keyboard', async ({
    page,
    playgroundUrl,
  }) => {
    const example = await waitForExamplePreview(
      page,
      playgroundUrl,
      'gantt/draw-links',
    )
    const chart = example.getByRole('treegrid', { name: 'Release plan' })
    const links = example
      .getByRole('list', { name: 'Links' })
      .getByRole('listitem')
    const pointer = mouse(page)
    await ganttView(chart).evaluate((element) => {
      element.scrollLeft = 0
    })
    await drag(
      pointer,
      await pointAt(partOf(chart, 'Design', 'link-finish')),
      await pointAt(partOf(chart, 'Docs', 'bar'), 0.2),
    )
    await expect(links).toHaveCount(2)
    await expect(rowOf(chart, 'Docs')).toHaveAccessibleDescription(
      /After Design finishes \(finish-to-start\)/,
    )
    await expect(rowOf(chart, 'Design')).toBeFocused()
    // Docs waits for Design, so the way back would be a circle.
    await drag(
      pointer,
      await pointAt(partOf(chart, 'Docs', 'link-finish')),
      await pointAt(partOf(chart, 'Design', 'bar'), 0.2),
    )
    await expect(links).toHaveCount(2)
    await expect(example.getByRole('status').first()).toHaveText(
      'No link added: Docs already waits for Design.',
    )
    await expectNoAxeViolations(page)

    const choose = async (name: string, option: string) => {
      const select = example.getByRole('combobox', { name })
      await expect(select).toBeFocused()
      await page.keyboard.press('Enter')
      const choice = page.getByRole('option', { name: option, exact: true })
      await expect(choice).toBeVisible()
      await page.keyboard.type(option)
      await expect(choice).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(choice).toBeHidden()
      await expect(select).toHaveText(option)
    }
    await page.keyboard.press('Tab')
    await expect(
      example.getByRole('separator', { name: 'Table width' }),
    ).toBeFocused()
    await page.keyboard.press('Tab')
    await choose('First task', 'Docs')
    await page.keyboard.press('Tab')
    await choose('Type of link', 'Start to start')
    await page.keyboard.press('Tab')
    await choose('Task that waits', 'Launch')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(links).toHaveCount(3)
    await expect(rowOf(chart, 'Launch')).toHaveAccessibleDescription(
      /After Docs starts \(start-to-start\)/,
    )

    const remove = example.getByRole('button', {
      name: 'Remove link from Docs to Launch',
    })
    for (let presses = 0; presses < 6; presses += 1) {
      await page.keyboard.press('Tab')
      if (await remove.evaluate((e) => e === document.activeElement)) break
    }
    await expect(remove).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(links).toHaveCount(2)
    await expect(rowOf(chart, 'Launch')).toBeFocused()
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true })

    for (const [scale, dir] of [
      ['day', 'ltr'],
      ['week', 'rtl'],
      ['month', 'ltr'],
      ['quarter', 'rtl'],
    ] as const) {
      test(`a handle never moves a task and an edge never draws a link by touch (${scale}, ${dir})`, async ({
        page,
        playgroundUrl,
      }) => {
        const { chart, log } = await openChart(page, playgroundUrl, {
          scale,
          dir,
        })
        await expectSeparateTargets(chart, log, await finger(page), dir, scale)
      })
    }

    test('a tap or swipe on a handle draws nothing', async ({
      page,
      playgroundUrl,
    }) => {
      const { chart, log } = await openChart(page, playgroundUrl)
      const cdp = await page.context().newCDPSession(page)
      const from = await pointAt(partOf(chart, 'Design', 'link-finish'))
      for (const steps of [0, 6]) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [from],
        })
        for (let step = 1; step <= steps; step += 1) {
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [{ x: from.x, y: from.y + step * 15 }],
          })
        }
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        })
      }
      await page.waitForTimeout(650)
      await expect(preview(chart)).toHaveCount(0)
      await expect(log).toHaveCount(0)
    })
  })
})
