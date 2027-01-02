import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'
import {
  boxOf,
  event,
  grid,
  heading,
  openRows,
  row,
  scrollTo,
  type Booking,
} from '../support/scheduler-rows'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * Moving, resizing and drawing events in GhostScheduler's rows, and
 * `checkReschedule` in every view (docs/components/scheduler-spec.md,
 * #scheduler-0-12-changes and #scheduler-0-12-check). The page prints each
 * request and accepts it.
 */

/* 12rem of headings before the time. */
const HEADINGS = 192

const requests = (page: Page) => page.getByTestId('requests').locator('li')
const place = (page: Page) => grid(page).locator('[data-part="drop-place"]')
const draft = (page: Page) => grid(page).locator('[data-part="draft-interval"]')
const edge = (page: Page, id: string, end: 'start' | 'end') =>
  event(page, id).locator(`> [data-part="${end}-edge"]`)
const status = (page: Page) =>
  page.locator('[data-ghost-scheduler] > [data-part="status"]')

const centerOf = async (element: Locator) => {
  const { x, y, width, height } = await boxOf(element)
  return { x: x + width / 2, y: y + height / 2 }
}

/** Presses on an element, moves, and holds. Down is to another row. */
async function drag(
  page: Page,
  element: Locator,
  { x = 0, to }: { x?: number; to?: Locator },
) {
  const from = await centerOf(element)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  // The rows may make room on the way, so the end is read last.
  await page.mouse.move(from.x + x / 2, from.y + 3, { steps: 3 })
  const y = to ? (await centerOf(to)).y : from.y
  await page.mouse.move(from.x + x, y, { steps: 3 })
}

/** One finger, as the browser sees it. Chromium only. */
async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  const send = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    ...touchPoints: { x: number; y: number }[]
  ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  return {
    hold: async (x: number, y: number) => {
      await send('touchStart', { x, y })
      await page.waitForTimeout(650)
    },
    down: (x: number, y: number) => send('touchStart', { x, y }),
    move: (x: number, y: number) => send('touchMove', { x, y }),
    up: () => send('touchEnd'),
  }
}

interface Change {
  readonly date?: string
  readonly time?: string
  readonly minutes?: string
  readonly resource?: string
}

/** The same change with the keyboard. */
async function edit(page: Page, id: string, change: Change) {
  await event(page, id).focus()
  await page.keyboard.press('Enter')
  const editor = page.getByRole('dialog')
  const { date, time, minutes, resource } = change
  if (date !== undefined) {
    await editor.getByRole('textbox', { name: 'Date' }).fill(date)
    await page.keyboard.press('Tab')
  }
  if (time !== undefined) await editor.getByLabel('Start time').fill(time)
  if (minutes !== undefined)
    await editor
      .getByRole('textbox', { name: 'Duration in minutes' })
      .fill(minutes)
  if (resource !== undefined)
    await editor
      .getByRole('combobox', { name: 'Resource' })
      .selectOption(resource)
  await editor.getByRole('button', { name: 'Save' }).press('Enter')
  return editor
}

/** No event, and no place for one, is over another event of its row. */
async function expectNothingCovered(page: Page) {
  const covered = await grid(page).evaluate((surface) =>
    [...surface.querySelectorAll('[data-part="resource-row"]')].flatMap(
      (shown) => {
        const boxes = [
          ...shown.querySelectorAll(
            '[data-part="event-cell"]:not([data-state="previewing"]), [data-part="drop-place"]',
          ),
        ].map((element) => element.getBoundingClientRect())
        return boxes.filter((a, index) =>
          boxes
            .slice(index + 1)
            .some(
              (b) =>
                a.left < b.right - 1 &&
                b.left < a.right - 1 &&
                a.top < b.bottom - 1 &&
                b.top < a.bottom - 1,
            ),
        )
      },
    ),
  )
  expect(covered).toEqual([])
}

const PEOPLE = [['mei'], ['tom'], ['ana']] as [string][]

test.describe('Changing events in Scheduler rows @component:GhostScheduler', () => {
  test.use({ viewport: { width: 1280, height: 720 } })

  /* At each width of a day an event with both edges, and how far it goes. */
  const SIZES = [
    {
      // An hour is 40 pixels wide, and a step is 15 minutes.
      zoom: 960,
      times: ['2027-06-07T06:00', '2027-06-07T20:00'],
      x: 50,
      moved: ['2027-06-07T07:15', '2027-06-07T21:15', { time: '7:15 AM' }],
      start: [
        '2027-06-07T07:15',
        '2027-06-07T20:00',
        { time: '7:15 AM', minutes: '765' },
      ],
      end: ['2027-06-07T06:00', '2027-06-07T21:15', { minutes: '915' }],
    },
    {
      // 15 minutes would be 2 pixels wide, so a step is half an hour.
      zoom: 200,
      times: ['2027-06-07T06:00', '2027-06-07T20:00'],
      x: 30,
      moved: ['2027-06-07T09:30', '2027-06-07T23:30', { time: '9:30 AM' }],
      start: [
        '2027-06-07T09:30',
        '2027-06-07T20:00',
        { time: '9:30 AM', minutes: '630' },
      ],
      end: ['2027-06-07T06:00', '2027-06-07T23:30', { minutes: '1050' }],
    },
    {
      // Events cover whole days, and keep their clock time.
      zoom: 80,
      times: ['2027-06-08T09:00', '2027-06-10T12:00'],
      x: 70,
      moved: ['2027-06-09T09:00', '2027-06-11T12:00', { date: '2027-06-09' }],
      start: [
        '2027-06-09T09:00',
        '2027-06-10T12:00',
        { date: '2027-06-09', minutes: '1620' },
      ],
      end: ['2027-06-08T09:00', '2027-06-11T12:00', { minutes: '4500' }],
    },
  ] as const
  for (const { zoom, times, x, ...changes } of SIZES)
    for (const dir of ['ltr', 'rtl'] as const)
      test(`a drag and the editor send the same request at ${String(zoom)} pixels for a day, ${dir} @cross-browser`, async ({
        page,
        playgroundUrl,
      }) => {
        await openRows(page, playgroundUrl, {
          zoom,
          dir,
          resources: PEOPLE,
          events: [['Shift', ...times, 'mei']],
        })
        // Put back before each change.
        const before = await page.evaluateHandle(
          () => window.schedulerRows.events.value,
        )
        const reset = () =>
          page.evaluate((events) => {
            window.schedulerRows.events.value = events
          }, before)
        const forward = dir === 'ltr' ? x : -x
        const original = times.map((time) => `${time}:00-05:00`).join(' to ')
        const shift = event(page, 'Shift')

        const both = async (
          [start, end, change]: readonly [string, string, Change],
          act: () => Promise<void>,
        ) => {
          const expected = `Shift: ${original} becomes ${start}:00-05:00 to ${end}:00-05:00, mei becomes ${change.resource ?? 'mei'}`
          const count = await requests(page).count()
          await act()
          await expect(place(page)).toBeVisible()
          await expect(shift).toHaveAttribute('data-state', 'previewing')
          await page.mouse.up()
          await expect(requests(page)).toHaveCount(count + 1)
          await expect(requests(page).last()).toHaveText(expected)
          await expect(shift).toBeFocused()
          await expect(shift).not.toHaveAttribute('data-state')
          const said = await status(page).textContent()
          await reset()
          await edit(page, 'Shift', change)
          await expect(requests(page)).toHaveCount(count + 2)
          await expect(requests(page).last()).toHaveText(expected)
          await expect(shift).toBeFocused()
          await expect(status(page)).toHaveText(said ?? '')
          await reset()
        }

        await both(changes.moved, () => drag(page, shift, { x: forward }))
        for (const end of ['start', 'end'] as const)
          await both(changes[end], () =>
            drag(page, edge(page, 'Shift', end), { x: forward }),
          )
        await both([...times, { resource: 'tom' }], () =>
          drag(page, shift, { to: row(page, 'tom') }),
        )
      })

  const SPRING = { from: '2027-03-13', to: '2027-03-16', resources: PEOPLE }

  test('a move over the skipped hour: hours by hours, or days that keep the clock time (traces 1 to 3) @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1700, height: 720 })
    const events: Booking[] = [
      ['Class', '2027-03-13T09:00', '2027-03-13T10:30', 'mei'],
      ['Night check', '2027-03-13T02:30', '2027-03-13T03:00', 'tom'],
    ]
    const become = (id: string) => requests(page).filter({ hasText: id }).last()
    await openRows(page, playgroundUrl, { ...SPRING, events })
    await drag(page, event(page, 'Class'), { x: 960 })
    await expect(place(page)).toHaveText('10:00 AM to 11:30 AM')
    await page.mouse.up()
    await expect(become('Class')).toContainText(
      'becomes 2027-03-14T10:00:00-05:00 to 2027-03-14T11:30:00-05:00',
    )

    await openRows(page, playgroundUrl, { ...SPRING, events, zoom: 80 })
    await drag(page, event(page, 'Class'), { x: 80 })
    await expect(place(page)).toHaveText(
      'Sunday, March 14 at 9:00 AM to Sunday, March 14 at 10:30 AM',
    )
    await page.mouse.up()
    await expect(become('Class')).toContainText(
      'becomes 2027-03-14T09:00:00-05:00 to 2027-03-14T10:30:00-05:00',
    )
    await drag(page, event(page, 'Night check'), { x: 80 })
    await expect(place(page)).toHaveText(
      'Sunday, March 14 at 3:00 AM to Sunday, March 14 at 3:30 AM',
    )
    await page.mouse.up()
    await expect(become('Night check')).toContainText(
      'becomes 2027-03-14T03:00:00-05:00 to 2027-03-14T03:30:00-05:00',
    )

    await openRows(page, playgroundUrl, {
      from: '2027-11-06',
      to: '2027-11-09',
      resources: PEOPLE,
      zoom: 80,
      events: [['Night shift', '2027-11-06T01:30', '2027-11-06T03:00', 'mei']],
    })
    await drag(page, event(page, 'Night shift'), { x: 80 })
    await page.mouse.up()
    await expect(become('Night shift')).toContainText(
      'becomes 2027-11-07T01:30:00-05:00 to 2027-11-07T02:00:00-06:00',
    )
  })

  test('the other events of a row make room, and nothing is covered @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openRows(page, playgroundUrl)
    await expectNothingCovered(page)
    const tour = await boxOf(event(page, 'Tour'))
    const talk = await boxOf(event(page, 'Talk'))
    await drag(page, event(page, 'Talk'), {
      x: tour.x - talk.x,
      to: event(page, 'Tour'),
    })
    await expect(
      row(page, 'Room B').locator('[data-part="drop-place"]'),
    ).toHaveText('1:00 PM to 2:00 PM')
    await expectNothingCovered(page)
    // The row that it left keeps its height, or the others would jump.
    expect((await boxOf(row(page, 'Room A'))).height).toBeCloseTo(
      (await boxOf(row(page, 'Room B'))).height,
      0,
    )
    await page.mouse.up()
    await expect(place(page)).toHaveCount(0)
    await expect(status(page)).toHaveText(
      'Talk moved to Room B, Monday, June 7 at 1:00 PM to Monday, June 7 at 2:00 PM. Overlaps Tour.',
    )
    await expectNothingCovered(page)
    await expect(row(page, 'Room B').locator('[data-event-id]')).toHaveCount(2)
  })

  for (const way of ['mouse', 'touch'] as const)
    test.describe(way, () => {
      test.use({ hasTouch: way === 'touch' })

      test(`a drag reaches a row that is not mounted, and Escape puts the event back, ${way}${way === 'mouse' ? ' @cross-browser' : ''}`, async ({
        page,
        playgroundUrl,
      }) => {
        await openRows(page, playgroundUrl, { large: 500 })
        const moved = grid(page).locator('[data-event-id]').first()
        const id = (await moved.getAttribute('data-event-id')) ?? ''
        const from = await centerOf(moved)
        const surface = await boxOf(grid(page))
        const bottom = surface.y + surface.height - 20
        const touch = way === 'touch' ? await finger(page) : undefined
        const moveTo = async (x: number, y: number) => {
          if (touch) await touch.move(x, y)
          else await page.mouse.move(x, y, { steps: 3 })
        }
        const press = async () => {
          if (touch) return touch.hold(from.x, from.y)
          await page.mouse.move(from.x, from.y)
          await page.mouse.down()
        }
        const released = async () => {
          if (touch) await touch.up()
          else await page.mouse.up()
        }
        const top = () => grid(page).evaluate(({ scrollTop }) => scrollTop)
        const original = await event(page, id).evaluate(
          (cell) => cell.parentElement?.ariaRowIndex,
        )

        await press()
        await moveTo(from.x, bottom)
        /*
         * At the start the page has the rows of the first 582 pixels, and the view is
         * 384 high. From 300 on, the row of the event is not mounted either. The
         * view scrolls a step per frame, so more than that only takes long.
         */
        await expect.poll(top, { timeout: 20_000 }).toBeGreaterThan(450)
        await expect(
          page.locator('[data-part="resource-row"][aria-rowindex="3"]'),
        ).toHaveCount(0)
        // It is the same element, and under the pointer.
        const held = await boxOf(event(page, id))
        expect(held.y).toBeLessThan(bottom)
        expect(held.y + held.height).toBeGreaterThan(bottom)
        await expect(event(page, id)).toBeFocused()
        await page.keyboard.press('Escape')
        await released()
        await expect(place(page)).toHaveCount(0)
        await expect(requests(page)).toHaveCount(0)
        await expect(event(page, id)).toBeFocused()
        expect(
          await event(page, id).evaluate(
            (cell) => cell.parentElement?.ariaRowIndex,
          ),
        ).toBe(original)

        // Once more, and dropped.
        await scrollTo(page, { top: 0 })
        await press()
        await moveTo(from.x, bottom)
        await expect.poll(top, { timeout: 20_000 }).toBeGreaterThan(500)
        await moveTo(from.x, surface.y + surface.height / 2)
        await released()
        await expect(requests(page)).toHaveCount(1)
        await expect(event(page, id)).toBeInViewport()
        expect(
          Number(
            await event(page, id).evaluate(
              (cell) => cell.parentElement?.ariaRowIndex,
            ),
          ),
        ).toBeGreaterThan(10)
      })
    })

  test('a drag to the side scrolls the time in both directions, and only between the headings and the edge @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openRows(page, playgroundUrl)
    const left = () => grid(page).evaluate(({ scrollLeft }) => scrollLeft)
    const talk = await centerOf(event(page, 'Talk'))
    const surface = await boxOf(grid(page))
    await page.mouse.move(talk.x, talk.y)
    await page.mouse.down()
    await page.mouse.move(surface.x + surface.width - 10, talk.y, { steps: 4 })
    await expect.poll(left, { timeout: 15_000 }).toBeGreaterThan(500)
    await page.mouse.move(surface.x + HEADINGS + 10, talk.y, { steps: 4 })
    await expect.poll(left, { timeout: 15_000 }).toBe(0)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(requests(page)).toHaveCount(0)
  })

  for (const zoom of [24, 32, 159])
    for (const way of ['mouse', 'touch'] as const)
      test.describe(`${way} in a month`, () => {
        test.use({ hasTouch: way === 'touch' })

        test(`a class of 15 minutes can be seen, hit and moved at ${String(zoom)} pixels for a day, ${way}${way === 'mouse' ? ' @cross-browser' : ''}`, async ({
          page,
          playgroundUrl,
        }) => {
          await openRows(page, playgroundUrl, {
            zoom,
            from: '2027-06-01',
            to: '2027-07-01',
            resources: PEOPLE,
            events: [['Class', '2027-06-02T09:00', '2027-06-02T09:15', 'mei']],
          })
          const box = await boxOf(event(page, 'Class'))
          expect(box.width).toBeGreaterThanOrEqual(23)
          const from = await centerOf(event(page, 'Class'))
          const { y } = await centerOf(row(page, 'tom'))
          if (way === 'mouse') {
            await drag(page, event(page, 'Class'), {
              x: zoom * 2,
              to: row(page, 'tom'),
            })
            await page.mouse.up()
          } else {
            const touch = await finger(page)
            await touch.hold(from.x, from.y)
            await touch.move(from.x + zoom, y)
            await touch.move(from.x + zoom * 2, y)
            await expect(place(page)).toBeVisible()
            await touch.up()
          }
          await expect(requests(page)).toHaveText([
            'Class: 2027-06-02T09:00:00-05:00 to 2027-06-02T09:15:00-05:00 becomes 2027-06-04T09:00:00-05:00 to 2027-06-04T09:15:00-05:00, mei becomes tom',
          ])
        })
      })

  test('nothing is dropped, drawn or chosen in a row that takes no events @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openRows(page, playgroundUrl, { create: 1 })
    const rooms = row(page, 'Rooms')
    await drag(page, event(page, 'Talk'), { to: rooms })
    // It stays in its own row, where the time has not changed.
    await expect(
      row(page, 'Room A').locator('[data-part="drop-place"]'),
    ).toHaveCount(1)
    await page.mouse.up()
    await expect(place(page)).toHaveCount(0)
    await expect(requests(page)).toHaveCount(0)

    const draw = async (name: string) => {
      const { x, y, height } = await boxOf(row(page, name))
      // From 2:05 to 3:50 PM.
      await page.mouse.move(x + 563, y + height / 2)
      await page.mouse.down()
      await page.mouse.move(x + 633, y + height / 2, { steps: 3 })
    }
    await draw('Rooms')
    await expect(draft(page)).toHaveCount(0)
    await page.mouse.up()
    await expect(requests(page)).toHaveCount(0)
    await draw('Projector')
    await expect(draft(page)).toHaveText('2:00 PM to 4:00 PM')
    await page.mouse.up()
    await expect(draft(page)).toHaveCount(0)
    await expect(requests(page)).toHaveText([
      'new: 2027-06-07T14:00:00-05:00 to 2027-06-07T16:00:00-05:00, Projector',
    ])

    await event(page, 'Talk').focus()
    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('combobox', { name: 'Resource' }).locator('option'),
    ).toHaveText(['Room A', 'Room B', 'People', 'Mei', 'Van', 'Projector'])
  })

  test('draws whole days when zoomed out @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openRows(page, playgroundUrl, { create: 1, zoom: 80 })
    const { x, y, height } = await boxOf(row(page, 'Projector'))
    await page.mouse.move(x + 130, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + 190, y + height / 2, { steps: 3 })
    await expect
      .poll(async () => Math.round((await boxOf(draft(page))).width))
      .toBe(160)
    await page.mouse.up()
    await expect(requests(page)).toHaveText([
      'new: 2027-06-08T00:00:00-05:00 to 2027-06-10T00:00:00-05:00, Projector',
    ])
  })

  test('resting on a closed group opens it, and the event goes to a row inside @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openRows(page, playgroundUrl, { open: ['Rooms'] })
    await expect(row(page, 'Mei')).toHaveCount(0)
    await drag(page, event(page, 'Talk'), { to: row(page, 'People') })
    await expect(row(page, 'Mei')).toBeVisible()
    const { y } = await centerOf(row(page, 'Mei'))
    const { x } = await centerOf(event(page, 'Talk'))
    await page.mouse.move(x, y, { steps: 3 })
    await page.mouse.up()
    await expect(requests(page)).toHaveText([
      /becomes 2027-06-07T10:00:00-05:00 to 2027-06-07T11:00:00-05:00, Room A becomes Mei$/,
    ])
  })

  test('without `reassignable` an event stays in its row @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openRows(page, playgroundUrl, { keep: 1 })
    const before = await boxOf(event(page, 'Talk'))
    await drag(page, event(page, 'Talk'), { x: 40, to: row(page, 'Van') })
    expect((await boxOf(event(page, 'Talk'))).y).toBeCloseTo(before.y, 0)
    await page.mouse.up()
    await expect(requests(page)).toHaveText([
      /becomes 2027-06-07T11:00:00-05:00 to 2027-06-07T12:00:00-05:00, Room A becomes Room A$/,
    ])
  })

  test('an event keeps its place below the pointer over a zoom during the drag', async ({
    page,
    playgroundUrl,
  }) => {
    await openRows(page, playgroundUrl)
    const talk = event(page, 'Talk')
    await drag(page, talk, { x: 80 })
    await page.evaluate(() => {
      window.schedulerRows.show(480, '2027-06-07T00:00')
    })
    // 552 pixels from midnight are 27 and a half hours now.
    await expect(place(page)).not.toHaveText('12:00 PM to 1:00 PM')
    const [held, shown] = [await boxOf(talk), await boxOf(place(page))]
    expect(Math.abs(held.x - shown.x)).toBeLessThan(6)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(requests(page)).toHaveCount(0)
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true })

    test('a swipe scrolls, and a hold drags, resizes and draws', async ({
      page,
      playgroundUrl,
    }) => {
      await openRows(page, playgroundUrl, {
        create: 1,
        time: '2027-06-07T06:00',
      })
      const touch = await finger(page)
      const left = () => grid(page).evaluate(({ scrollLeft }) => scrollLeft)
      const at = await left()
      const class_ = await centerOf(event(page, 'Class'))
      await touch.down(class_.x + 200, class_.y)
      for (let step = 1; step <= 6; step += 1)
        await touch.move(class_.x + 200 - step * 20, class_.y)
      await touch.up()
      await expect.poll(left).toBeGreaterThan(at + 50)
      await expect(requests(page)).toHaveCount(0)
      // A swipe can go on by itself for a while.
      await expect
        .poll(async () => {
          await scrollTo(page, { left: 0 })
          await page.waitForTimeout(100)
          return left()
        })
        .toBe(0)

      const end = await centerOf(edge(page, 'Class', 'end'))
      await touch.hold(end.x, end.y)
      await touch.move(end.x + 20, end.y)
      await touch.move(end.x + 40, end.y)
      await touch.up()
      await expect(requests(page)).toHaveText([
        /becomes 2027-06-07T09:00:00-05:00 to 2027-06-07T11:30:00-05:00/,
      ])
      const van = await boxOf(row(page, 'Projector'))
      const y = van.y + van.height / 2
      await touch.hold(600, y)
      await touch.move(640, y)
      await touch.move(680, y)
      await expect(draft(page)).toHaveCount(1)
      await touch.up()
      await expect(requests(page)).toHaveText([
        /^Class/,
        /^new: .*, Projector$/,
      ])
    })
  })

  test('a drag in progress and a refused place have no axe violations', async ({
    page,
    playgroundUrl,
  }) => {
    // Over an empty row, because axe takes what lies over another event for a
    // part of the label of that event.
    for (const refuse of ['', 'Projector']) {
      await openRows(page, playgroundUrl, { refuse: refuse || 'nobody' })
      await drag(page, event(page, 'Talk'), { to: row(page, 'Projector') })
      await expect(place(page)).toHaveCount(1)
      await expect(
        grid(page).locator('[data-part="drop-place"][data-refused]'),
      ).toHaveCount(refuse ? 1 : 0)
      await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
      await page.keyboard.press('Escape')
      await page.mouse.up()
    }
  })
})

test.describe('checkReschedule @component:GhostScheduler', () => {
  test.use({ viewport: { width: 1280, height: 720 } })

  for (const view of ['rows', 'timeline', 'days'] as const)
    test(`a refused place shows why, a release calls nothing, and so does Save, in ${view} (trace 5) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      // `days` has no columns for the resources, so there it is a date.
      const refuse = view === 'days' ? '2027-06-08' : 'Tom'
      const sentence = `${refuse} is closed.`
      await openRows(page, playgroundUrl, {
        view,
        refuse,
        from: '2027-06-07',
        to: '2027-06-10',
        resources: [['Mei'], ['Tom']],
        events: [['Class', '2027-06-07T01:00', '2027-06-07T03:00', 'Mei']],
      })
      const scheduler = page.locator('[data-ghost-scheduler]')
      const cell = scheduler.locator(
        view === 'rows'
          ? '[data-part="event-cell"]'
          : '[data-part="row"][data-event-id]',
      )
      const target = scheduler.locator('[data-part="drop-place"]')
      const before = await boxOf(cell)
      if (view === 'rows') {
        await drag(page, cell, { to: row(page, 'Tom') })
      } else {
        const column = await boxOf(
          scheduler.locator('[data-part="column-heading"]').first(),
        )
        const from = { x: before.x + before.width / 2, y: before.y + 8 }
        await page.mouse.move(from.x, from.y)
        await page.mouse.down()
        await page.mouse.move(from.x + column.width, from.y, { steps: 4 })
      }
      await expect(target).toHaveAttribute('data-refused')
      await expect(target).toHaveText(sentence)
      await page.mouse.up()
      await expect(target).toHaveCount(0)
      await expect(status(page)).toHaveText(sentence)
      await expect(requests(page)).toHaveCount(0)
      expect(await boxOf(cell)).toEqual(before)
      await expect(cell).toBeFocused()

      await page.keyboard.press('Enter')
      const editor = page.getByRole('dialog')
      if (view === 'days') {
        await editor.getByRole('textbox', { name: 'Date' }).fill(refuse)
        await page.keyboard.press('Tab')
      } else {
        await editor
          .getByRole('combobox', { name: 'Resource' })
          .selectOption('Tom')
      }
      await editor.getByRole('button', { name: 'Save' }).press('Enter')
      await expect(editor.getByText(sentence).first()).toBeVisible()
      await expect(requests(page)).toHaveCount(0)
      // Another place is fine.
      if (view === 'days') {
        await editor.getByRole('textbox', { name: 'Date' }).fill('2027-06-09')
        await page.keyboard.press('Tab')
      } else {
        await editor
          .getByRole('combobox', { name: 'Resource' })
          .selectOption('Mei')
        await editor.getByLabel('Start time').fill('2:00 AM')
      }
      await editor.getByRole('button', { name: 'Save' }).press('Enter')
      await expect(editor).toHaveCount(0)
      await expect(requests(page)).toHaveCount(1)
      await expect(heading(page, 'Mei')).toHaveCount(view === 'rows' ? 1 : 0)
    })
})
