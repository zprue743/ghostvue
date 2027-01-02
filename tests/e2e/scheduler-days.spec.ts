import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * Day columns of GhostScheduler in a browser
 * (docs/components/scheduler-spec.md#scheduler-additions-0-10-guardrails).
 * The page (apps/playground/src/SchedulerDays.vue) takes its range and events
 * from the address, accepts every request and lists it. The zone is
 * America/Chicago, where the clocks go forward on March 14, 2027 and back on
 * November 7, 2027.
 */

type Event = readonly [id: string, start: string, end: string]

interface Fixture {
  from: string
  /** The first date that is not shown. */
  to: string
  events?: readonly Event[]
  shaded?: readonly (readonly [start: string, end: string])[]
  now?: string
  hour?: number
  resizable?: boolean
  create?: boolean
  dir?: 'rtl'
}

/** Pixels of an hour that let a whole day fit on the page. */
const HOUR = 20
const JUNE = { from: '2027-06-07', to: '2027-06-14' } as const
const SPRING = { from: '2027-03-08', to: '2027-03-15' } as const
const FALL = { from: '2027-11-01', to: '2027-11-08' } as const

async function open(page: Page, playgroundUrl: string, fixture: Fixture) {
  const url = new URL('/scheduler-days.html', playgroundUrl)
  for (const [name, value] of Object.entries(fixture)) {
    if (value === undefined || value === false) continue
    url.searchParams.set(
      name,
      typeof value === 'object' ? JSON.stringify(value) : String(value),
    )
  }
  await page.goto(url.href)
  const root = page.locator('[data-ghost-scheduler]')
  await expect(root).toHaveAttribute('data-view', 'days')
  return root
}

const row = (scope: Page | Locator, id: string) =>
  scope.locator(`[data-part="row"][data-event-id="${id}"]`)
const continuation = (scope: Page | Locator, id: string) =>
  scope.locator(`[data-part="continuation"][data-event-id="${id}"]`)
const heading = (scope: Page | Locator, date: string) =>
  scope.locator(`[data-part="column-heading"][data-day="${date}"]`)
/** The time that a day column shows, without the date of the column. */
const seenTime = (scope: Page | Locator, id: string) =>
  row(scope, id).locator('[data-part="time"] [aria-hidden="true"]')
const requests = (page: Page) => page.getByTestId('requests').locator('li')

async function box(target: Locator) {
  const value = await target.boundingBox()
  if (!value) throw new Error('Expected a box')
  return value
}

/** Presses near the start of a block, moves by days and hours, and holds. */
async function holdDrag(
  page: Page,
  target: Locator,
  { days, hours = 0 }: { days: number; hours?: number },
) {
  const block = await box(target)
  const column = await box(page.locator('[data-part="column-heading"]').first())
  const x = block.x + block.width / 2
  const y = block.y + 6
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + days * column.width, y + hours * HOUR, { steps: 6 })
}

test.describe('GhostScheduler day columns @component:GhostScheduler', () => {
  test('@cross-browser a move to the day of a clock change keeps the clock time and the duration, by drag and by editor', async ({
    page,
    playgroundUrl,
  }) => {
    const fixture: Fixture = {
      ...SPRING,
      hour: HOUR,
      events: [['Release', '2027-03-13T01:00', '2027-03-13T04:00']],
    }
    const expected =
      'Release: 2027-03-13T01:00:00-06:00 to 2027-03-13T04:00:00-06:00 becomes 2027-03-14T01:00:00-06:00 to 2027-03-14T05:00:00-05:00'

    await open(page, playgroundUrl, fixture)
    await holdDrag(page, row(page, 'Release'), { days: 1 })
    await expect(row(page, 'Release').locator('[data-part="time"]')).toHaveText(
      /Sunday, March 14 at 1:00 AM \(UTC-6\) to Sunday, March 14 at 5:00 AM \(UTC-5\), 3 hours/,
    )
    // Three hours that cross a skipped one are four hours high.
    expect((await box(row(page, 'Release'))).height).toBeCloseTo(4 * HOUR, 0)
    await expect(seenTime(page, 'Release')).toHaveText(
      '1:00 AM (UTC-6) to 5:00 AM (UTC-5), 3 hours',
    )
    await page.mouse.up()
    await expect(requests(page)).toHaveText([expected])
    await expect(row(page, 'Release')).toBeFocused()
    await expect(seenTime(page, 'Release')).toHaveText(
      '1:00 AM (UTC-6) to 5:00 AM (UTC-5), 3 hours',
    )

    await open(page, playgroundUrl, fixture)
    await row(page, 'Release').focus()
    await page.keyboard.press('Enter')
    const editor = page.getByRole('dialog')
    const date = editor.getByRole('textbox', { name: 'Date' })
    await date.fill('2027-03-14')
    await date.press('Tab')
    await editor.locator('[data-scheduler-part="save"]').click()
    await expect(requests(page)).toHaveText([expected])
    await expect(row(page, 'Release')).toBeFocused()
  })

  for (const { name, range, from, hours, day, days, start } of [
    {
      name: 'the first half of a skipped hour takes the time before it',
      range: SPRING,
      from: '2027-03-13T01:00',
      hours: 1.25,
      day: '2027-03-14',
      days: 1,
      start: '01:45:00-06:00',
    },
    {
      name: 'the second half of a skipped hour takes the time after it',
      range: SPRING,
      from: '2027-03-13T01:00',
      hours: 1.75,
      day: '2027-03-14',
      days: 1,
      start: '03:00:00-05:00',
    },
    {
      name: 'the first half of an hour that only another day repeats takes the time before it',
      range: FALL,
      from: '2027-11-02T01:00',
      hours: 1.25,
      day: '2027-11-01',
      days: -1,
      start: '01:45:00-05:00',
    },
    {
      name: 'the second half of an hour that only another day repeats takes the time after it',
      range: FALL,
      from: '2027-11-02T01:00',
      hours: 1.75,
      day: '2027-11-01',
      days: -1,
      start: '02:00:00-05:00',
    },
  ]) {
    test(`@cross-browser a drop on ${name}`, async ({
      page,
      playgroundUrl,
    }) => {
      const end = from.replace('01:00', '01:30')
      const root = await open(page, playgroundUrl, {
        ...range,
        hour: HOUR,
        events: [['Backup', from, end]],
      })
      // The hour is hatched in that column, so the drop really lands on it.
      const hatch = root
        .locator('[data-part="missing-time"]')
        .nth(day === '2027-11-01' ? 0 : -1)
      await holdDrag(page, row(page, 'Backup'), { days, hours })
      const area = await box(hatch)
      const column = await box(heading(root, day))
      expect(area.x).toBeCloseTo(column.x, 0)
      expect(area.height).toBeCloseTo(HOUR, 0)
      await page.mouse.up()
      await expect(requests(page)).toHaveCount(1)
      await expect(requests(page)).toContainText(
        `becomes ${day}T${start} to ${day}T`,
      )
    })
  }

  test('@cross-browser an event over midnight is one row, and each of its pieces moves all of it', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await open(page, playgroundUrl, {
      ...JUNE,
      hour: HOUR,
      events: [['On call', '2027-06-08T21:00', '2027-06-10T03:00']],
    })
    await expect(row(root, 'On call')).toHaveCount(1)
    await expect(continuation(root, 'On call')).toHaveCount(2)
    // A click on a later piece focuses the row, which is its one tab stop.
    await continuation(root, 'On call')
      .last()
      .click({ position: { x: 20, y: 20 } })
    await expect(row(root, 'On call')).toBeFocused()

    const pieces = [
      { piece: row(root, 'On call'), start: '09', end: '11' },
      { piece: continuation(root, 'On call').first(), start: '10', end: '12' },
      { piece: continuation(root, 'On call').last(), start: '11', end: '13' },
    ]
    for (const [index, { piece, start, end }] of pieces.entries()) {
      await holdDrag(page, piece, { days: 1 })
      await expect(row(root, 'On call')).toHaveAttribute(
        'data-state',
        'previewing',
      )
      await page.mouse.up()
      await expect(requests(page)).toHaveCount(index + 1)
      await expect(requests(page).last()).toContainText(
        `becomes 2027-06-${start}T21:00:00-05:00 to 2027-06-${end}T03:00:00-05:00`,
      )
    }
  })

  test('@cross-browser an end can be dragged over midnight into the next day, and back', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await open(page, playgroundUrl, {
      ...JUNE,
      hour: HOUR,
      resizable: true,
      events: [['Release', '2027-06-08T16:00', '2027-06-08T22:00']],
    })
    const drag = async (edge: Locator, days: number, hours: number) => {
      const grip = await box(edge)
      const { width } = await box(heading(root, '2027-06-08'))
      const x = grip.x + grip.width / 2
      const y = grip.y + grip.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + days * width, y + hours * HOUR, { steps: 8 })
    }
    await expect(seenTime(root, 'Release')).toHaveText(
      '4:00 PM to 10:00 PM, 6 hours',
    )
    await drag(row(root, 'Release').locator('[data-part="end-edge"]'), 1, -17)
    // Still held: the end is on a date that the column does not name.
    await expect(seenTime(root, 'Release')).toHaveText(
      '4:00 PM to Wednesday, June 9 at 5:00 AM, 13 hours',
    )
    await page.mouse.up()
    await expect(requests(page)).toHaveCount(1)
    await expect(requests(page).last()).toContainText(
      'becomes 2027-06-08T16:00:00-05:00 to 2027-06-09T05:00:00-05:00',
    )
    // The edge goes with the end: it is on the last piece now.
    await expect(
      row(root, 'Release').locator('[data-part="end-edge"]'),
    ).toHaveCount(0)
    await drag(
      continuation(root, 'Release').locator('[data-part="end-edge"]'),
      -1,
      16,
    )
    await page.mouse.up()
    await expect(requests(page)).toHaveCount(2)
    await expect(requests(page).last()).toContainText(
      'becomes 2027-06-08T16:00:00-05:00 to 2027-06-08T21:00:00-05:00',
    )
    await expect(continuation(root, 'Release')).toHaveCount(0)
  })

  test('@cross-browser a date that the column names is not shown, and assistive technology still gets it', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await open(page, playgroundUrl, {
      ...JUNE,
      hour: HOUR,
      events: [
        ['Early', '2027-06-06T22:00', '2027-06-07T06:00'],
        ['Raku', '2027-06-08T09:00', '2027-06-08T12:00'],
        ['Firing', '2027-06-09T16:00', '2027-06-10T06:00'],
      ],
    })
    await expect(seenTime(root, 'Raku')).toHaveText(
      '9:00 AM to 12:00 PM, 3 hours',
    )
    await expect(seenTime(root, 'Firing')).toHaveText(
      '4:00 PM to Thursday, June 10 at 6:00 AM, 14 hours',
    )
    // It starts on a date that has no column, so there is one text.
    await expect(seenTime(root, 'Early')).toHaveCount(0)

    // The same tree as before the shorter text.
    for (const [title, time] of [
      [
        'Early',
        'Sunday, June 6 at 10:00 PM to Monday, June 7 at 6:00 AM, 8 hours',
      ],
      [
        'Raku',
        'Tuesday, June 8 at 9:00 AM to Tuesday, June 8 at 12:00 PM, 3 hours',
      ],
      [
        'Firing',
        'Wednesday, June 9 at 4:00 PM to Thursday, June 10 at 6:00 AM, 14 hours',
      ],
    ] as const) {
      const target = row(root, title)
      await expect(target).toHaveAccessibleName(`${title} ${time}`)
      await expect(target).toMatchAriaSnapshot(`
        - row "${title} ${time}":
          - rowheader "${title}"
          - gridcell "${time} Reschedule ${title}":
            - text: ${time}
            - button "Reschedule ${title}"
          - gridcell
      `)
    }

    // The new date is in both texts as soon as the row is over its column.
    await holdDrag(page, row(root, 'Raku'), { days: 2, hours: 1 })
    await expect(seenTime(root, 'Raku')).toHaveText(
      '10:00 AM to 1:00 PM, 3 hours',
    )
    await expect(row(root, 'Raku')).toHaveAccessibleName(
      'Raku Thursday, June 10 at 10:00 AM to Thursday, June 10 at 1:00 PM, 3 hours',
    )
    await page.mouse.up()
    await expect(seenTime(root, 'Raku')).toHaveText(
      '10:00 AM to 1:00 PM, 3 hours',
    )
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`@cross-browser narrow lanes break long words, and no word is cut at the side of its block, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 1060, height: 900 })
      const root = await open(page, playgroundUrl, {
        from: '2027-02-08',
        to: '2027-02-13',
        ...(dir === 'rtl' && { dir }),
        events: [
          ['Stoneware', '2027-02-08T08:00', '2027-02-08T17:00'],
          ['Raku', '2027-02-08T09:00', '2027-02-08T12:00'],
          ['Earthenware', '2027-02-08T10:00', '2027-02-08T15:00'],
        ],
      })
      const stoneware = row(root, 'Stoneware')
      for (const density of ['compact', 'comfortable'] as const) {
        await page.locator('body').evaluate((body, value) => {
          body.dataset['ghostDensity'] = value
        }, density)
        // Narrower than "Overlaps" and "Earthenware".
        expect((await box(stoneware)).width).toBeLessThan(70)
        const { cut, lines } = await root.evaluate((scheduler) => {
          const cut: string[] = []
          let lines = 0
          for (const block of scheduler.querySelectorAll(
            '[data-part="row"] > [data-part="event"]',
          )) {
            const details = block.querySelector('[data-part="event-details"]')
            if (!details) continue
            const edge = block.getBoundingClientRect()
            const column = details.getBoundingClientRect()
            const texts = document.createTreeWalker(
              details,
              NodeFilter.SHOW_TEXT,
            )
            while (texts.nextNode()) {
              const text = texts.currentNode
              // Not what is only for a screen reader, and not the buttons.
              const parent = text.parentElement
              if (!parent || parent.closest('button')) continue
              if (getComputedStyle(parent).clipPath !== 'none') continue
              const range = document.createRange()
              range.selectNodeContents(text)
              for (const line of range.getClientRects()) {
                // What does not fit the height is in a next column, and clipped.
                if (line.left >= column.right || line.right <= column.left)
                  continue
                lines += 1
                if (
                  line.left < edge.left - 0.5 ||
                  line.right > edge.right + 0.5
                )
                  cut.push(text.textContent ?? '')
              }
            }
          }
          return { cut, lines }
        })
        expect(cut, density).toEqual([])
        expect(lines, density).toBeGreaterThan(9)

        // With focus the buttons show, and their words stay whole.
        await stoneware.focus()
        const button = stoneware.getByRole('button', { name: /^Reschedule/ })
        await expect(button).toBeVisible()
        expect(
          await button.evaluate((element) => {
            const label = element.firstChild
            if (!label) return 0
            const range = document.createRange()
            range.selectNodeContents(label)
            return range.getClientRects().length
          }),
          density,
        ).toBe(1)
        await stoneware.blur()
      }
    })
  }

  test('@cross-browser drawing stays in the column of the press', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await open(page, playgroundUrl, {
      ...JUNE,
      hour: HOUR,
      create: true,
    })
    const column = await box(heading(root, '2027-06-09'))
    const top = column.y + column.height
    await page.mouse.move(column.x + 20, top + 22 * HOUR + 2)
    await page.mouse.down()
    await page.mouse.move(column.x + 2 * column.width, top + 23 * HOUR, {
      steps: 6,
    })
    await expect(root.locator('[data-part="draft-interval"]')).toHaveText(
      /^10:00 PM to 11:\d\d PM$/,
    )
    await page.mouse.move(column.x + 2 * column.width, top + 24 * HOUR + 10, {
      steps: 6,
    })
    await page.mouse.up()
    await expect(requests(page)).toHaveText([
      'drawn: 2027-06-09T22:00:00-05:00 to 2027-06-10T00:00:00-05:00',
    ])
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`@cross-browser Left and Right reach the events of the other columns past empty ones, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      const root = await open(page, playgroundUrl, {
        from: '2027-06-07',
        to: '2027-06-12',
        ...(dir === 'rtl' ? { dir } : {}),
        // Monday, Wednesday and Friday have none.
        events: [
          ['Workshop', '2027-06-08T09:00', '2027-06-08T10:00'],
          ['Review', '2027-06-08T14:00', '2027-06-08T15:00'],
          ['Standup', '2027-06-10T09:30', '2027-06-10T09:45'],
          ['Lunch', '2027-06-10T12:00', '2027-06-10T13:00'],
        ],
      })
      const [next, previous] =
        dir === 'ltr'
          ? (['ArrowRight', 'ArrowLeft'] as const)
          : (['ArrowLeft', 'ArrowRight'] as const)
      // The tab stop of the grid. Not reached with Tab here, because Firefox
      // stops at every box that scrolls first.
      await expect(row(root, 'Workshop')).toHaveAttribute('tabindex', '0')
      await row(root, 'Workshop').focus()
      // Monday is empty, and nothing wraps.
      await page.keyboard.press(previous)
      await expect(row(root, 'Workshop')).toBeFocused()
      await page.keyboard.press(next)
      await expect(row(root, 'Standup')).toBeFocused()
      await page.keyboard.press(next)
      await expect(row(root, 'Standup')).toBeFocused()
      await page.keyboard.press(previous)
      await expect(row(root, 'Workshop')).toBeFocused()
      // Up and Down go through every event in order.
      await page.keyboard.press('ArrowDown')
      await expect(row(root, 'Review')).toBeFocused()
      await page.keyboard.press(next)
      await expect(row(root, 'Lunch')).toBeFocused()
      await page.keyboard.press(previous)
      await expect(row(root, 'Review')).toBeFocused()
      await expect(root.locator('[data-part="row"][tabindex="0"]')).toHaveCount(
        1,
      )
    })
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    const week: Fixture = {
      ...JUNE,
      ...(dir === 'rtl' ? { dir } : {}),
      // A band in each column, as wide as the column.
      shaded: [['2027-06-07T00:00', '2027-06-14T00:00']],
    }

    /** The place of each heading and band, at both ends and between. */
    const expectAligned = async (page: Page, root: Locator) => {
      const grid = root.getByRole('grid')
      for (const share of [0, 0.4, 1]) {
        await grid.evaluate((element, part) => {
          const max = element.scrollWidth - element.clientWidth
          const sign = getComputedStyle(element).direction === 'rtl' ? -1 : 1
          element.scrollLeft = Math.round(max * part) * sign
        }, share)
        await expect
          .poll(() =>
            root.evaluate((element) => {
              const sides = (part: string) =>
                Array.from(
                  element.querySelectorAll(`[data-part="${part}"]`),
                  (item) => {
                    const { left, right } = item.getBoundingClientRect()
                    return [left, right] as const
                  },
                )
              const bands = sides('shaded-interval')
              const off = sides('column-heading').map(([left, right], index) =>
                Math.max(
                  Math.abs(left - (bands[index]?.[0] ?? NaN)),
                  Math.abs(right - (bands[index]?.[1] ?? NaN)),
                ),
              )
              return { columns: off.length, off: Math.round(Math.max(...off)) }
            }),
          )
          .toEqual({ columns: 7, off: 0 })
      }
    }

    test(`@cross-browser the headings stand over their columns while they scroll, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 700, height: 720 })
      const root = await open(page, playgroundUrl, week)
      await expectAligned(page, root)
    })

    test(`the headings stand over their columns beside a scroll bar that takes space, ${dir}`, async ({
      playwright,
      playgroundUrl,
    }) => {
      // `--hide-scrollbars` is a launch flag, so this needs its own browser.
      const browser = await playwright.chromium.launch({
        ignoreDefaultArgs: ['--hide-scrollbars'],
      })
      try {
        for (const width of [700, 1280]) {
          const page = await browser.newPage({
            viewport: { width, height: 720 },
          })
          const root = await open(page, playgroundUrl, week)
          const bar = await root
            .getByRole('grid')
            .evaluate(
              (element) =>
                (element as HTMLElement).offsetWidth - element.clientWidth,
            )
          expect(bar).toBeGreaterThan(8)
          await expectAligned(page, root)
        }
      } finally {
        await browser.close()
      }
    })

    test(`@cross-browser seven columns scroll in their box beside the hour labels, never the page, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 320, height: 720 })
      const root = await open(page, playgroundUrl, {
        ...week,
        events: [
          ['Workshop', '2027-06-07T09:00', '2027-06-07T10:00'],
          ['Release', '2027-06-13T09:00', '2027-06-13T10:00'],
        ],
      })
      const grid = root.getByRole('grid')
      const pageOverflow = () =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        )
      expect(await pageOverflow()).toBe(0)
      const label = root.locator('[data-part="hour"] > span').nth(9)
      const labelLeft = (await box(label)).x

      await row(root, 'Workshop').focus()
      await page.keyboard.press(dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
      await expect(row(root, 'Release')).toBeFocused()
      expect(await pageOverflow()).toBe(0)
      expect((await box(label)).x).toBeCloseTo(labelLeft, 0)
      // The focused event is beside the labels, not below them or outside.
      const outer = await box(grid)
      const event = await box(row(root, 'Release'))
      const labels = await box(label)
      const [start, end] =
        dir === 'rtl'
          ? [outer.x, labels.x]
          : [labels.x + labels.width, outer.x + outer.width]
      expect(event.x).toBeGreaterThanOrEqual(start - 1)
      expect(event.x + event.width).toBeLessThanOrEqual(end + 1)
    })
  }

  test('a drag at the side edge scrolls to the later days', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 400, height: 720 })
    const root = await open(page, playgroundUrl, {
      ...JUNE,
      hour: HOUR,
      events: [['Workshop', '2027-06-07T09:00', '2027-06-07T10:00']],
    })
    const grid = root.getByRole('grid')
    const outer = await box(grid)
    const event = await box(row(root, 'Workshop'))
    await page.mouse.move(event.x + 20, event.y + 6)
    await page.mouse.down()
    await page.mouse.move(outer.x + outer.width - 4, event.y + 6, { steps: 8 })
    await expect
      .poll(() =>
        grid.evaluate(
          (element) =>
            element.scrollWidth - element.clientWidth - element.scrollLeft,
        ),
      )
      .toBeLessThanOrEqual(1)
    await page.mouse.up()
    await expect(requests(page)).toHaveText([
      /becomes 2027-06-13T09:00:00-05:00 to 2027-06-13T10:00:00-05:00/,
    ])
  })

  test('scrollToTime scrolls to the height and the column', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 400, height: 720 })
    const root = await open(page, playgroundUrl, {
      ...JUNE,
      now: '2027-06-13T12:00',
    })
    const now = root.locator('[data-part="now"]')
    await expect(now).not.toBeInViewport()
    await page.getByRole('button', { name: 'Last noon' }).click()
    await expect(now).toBeInViewport({ ratio: 0.9 })
    await expect(heading(root, '2027-06-13')).toBeInViewport({ ratio: 0.9 })
    const top = (await box(root.getByRole('grid'))).y
    expect((await box(now)).y - top).toBeLessThanOrEqual(2)
  })

  test('forced colors keep the lines between columns, the hatches and one mark for today', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const root = await open(page, playgroundUrl, {
      ...SPRING,
      now: '2027-03-09T09:00',
      shaded: [['2027-03-10T09:00', '2027-03-10T11:00']],
    })
    /** Forced colors take a gradient away unless the recipe keeps it. */
    const image = (part: string, pseudo?: string) =>
      root
        .locator(`[data-part="${part}"]`)
        .first()
        .evaluate(
          (element, name) => getComputedStyle(element, name).backgroundImage,
          pseudo,
        )
    expect(await image('axis', '::after')).toContain('gradient')
    expect(await image('missing-time')).toContain('gradient')
    expect(await image('shaded-interval')).toContain('gradient')
    const marked = await root
      .locator('[data-part="column-heading"]')
      .evaluateAll((headings) =>
        headings
          .filter(
            (item) => getComputedStyle(item).borderBlockEndStyle !== 'none',
          )
          .map((item) => item.getAttribute('data-day')),
      )
    expect(marked).toEqual(['2027-03-09'])
  })

  test('has no accessibility violations, with an event over midnight and a clock change', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await open(page, playgroundUrl, {
      ...SPRING,
      now: '2027-03-14T03:20',
      resizable: true,
      events: [
        ['Release', '2027-03-08T01:00', '2027-03-08T04:00'],
        ['On call', '2027-03-12T20:00', '2027-03-14T05:00'],
      ],
    })
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
    await row(root, 'Release').focus()
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
  })
})
