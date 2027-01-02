import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * GhostScheduler with a row for each resource, in a browser
 * (docs/components/scheduler-spec.md#scheduler-0-12-rows). The page is
 * `apps/playground/src/SchedulerRows.vue`, which explains its address.
 */

declare global {
  interface Window {
    /** From `apps/playground/src/SchedulerRows.vue`. */
    schedulerRows: {
      events: { value: readonly { id: string }[] }
      resources: { value: readonly { id: string }[] }
      expanded: { value: readonly string[] }
      setDates: (from: string, to: string) => void
      show: (zoom: number, time: string) => void
    }
  }
}

type Resource = [id: string, parentId?: string | null, acceptsEvents?: boolean]
type Booking = [id: string, start: string, end: string, resource: string]

interface Plan {
  resources?: Resource[]
  events?: Booking[]
  shaded?: [start: string, end: string, resource?: string][]
  allDay?: [title: string, first: string, last: string][]
  open?: string[]
  [name: string]: string | number | readonly unknown[] | undefined
}

const RESOURCES: Resource[] = [
  ['Rooms', null, false],
  ['Room A', 'Rooms'],
  ['Room B', 'Rooms'],
  ['People'],
  ['Mei', 'People'],
  ['Van'],
  ['Projector'],
]

/* June 7, 2027 is a Monday. */
const EVENTS: Booking[] = [
  ['Class', '2027-06-07T09:00', '2027-06-07T10:30', 'Room A'],
  ['Talk', '2027-06-07T10:00', '2027-06-07T11:00', 'Room A'],
  ['Late', '2027-06-09T16:00', '2027-06-09T17:00', 'Room A'],
  ['Tour', '2027-06-07T13:00', '2027-06-07T14:00', 'Room B'],
  ['Trip', '2027-06-07T10:15', '2027-06-08T12:00', 'Van'],
  ['Lesson', '2027-06-07T08:00', '2027-06-07T09:00', 'Mei'],
]

async function open(page: Page, playgroundUrl: string, plan: Plan = {}) {
  const query = new URLSearchParams()
  const all: Plan = {
    ...(plan['large'] === undefined && {
      resources: RESOURCES,
      events: EVENTS,
    }),
    ...plan,
  }
  for (const [name, value] of Object.entries(all))
    query.set(
      name,
      typeof value === 'object' ? JSON.stringify(value) : String(value),
    )
  await page.goto(`${playgroundUrl}/scheduler-rows.html?${query.toString()}`)
  await expect(grid(page)).toBeVisible()
  await settled(page)
}

const grid = (page: Page) =>
  page.locator('[data-part="timeline"][data-view="rows"]')
const event = (page: Page, id: string) =>
  grid(page).locator(`[data-part="event-cell"][data-event-id="${id}"]`)
const bar = (page: Page, id: string) =>
  event(page, id).locator('> [data-part="event"]')
/* By its title only: a closed group and an empty row say more. */
const headings = (page: Page, name: string) =>
  page.getByRole('rowheader').filter({
    has: page.locator('[data-part="title"]').getByText(name, { exact: true }),
  })
const heading = (page: Page, name: string) =>
  grid(page).locator(headings(page, name))
const row = (page: Page, name: string) =>
  grid(page)
    .locator('[data-part="resource-row"]')
    .filter({ has: headings(page, name) })

/** After the page has said what is in view, which is once a scroll is at rest. */
async function settled(page: Page) {
  await expect(page.getByTestId('visible')).not.toBeEmpty()
  await page.evaluate(async () => {
    for (let frame = 0; frame < 3; frame += 1)
      await new Promise((resolve) => requestAnimationFrame(resolve))
  })
}

async function boxOf(element: Locator) {
  const box = await element.boundingBox()
  if (!box) throw new Error('Not in the page.')
  return box
}

const scrollTo = (page: Page, place: { left?: number; top?: number }) =>
  grid(page).evaluate((surface, { left, top }) => {
    if (left !== undefined) surface.scrollLeft = left
    if (top !== undefined) surface.scrollTop = top
  }, place)

/** The title of what has the focus, in the grid only. */
const focused = (page: Page) =>
  grid(page).evaluate((surface) => {
    const active = document.activeElement
    if (!active || !surface.contains(active)) return active?.tagName
    return (
      active.getAttribute('data-event-id') ??
      active.querySelector('[data-part="title"]')?.textContent
    )
  })

async function press(page: Page, ...keys: string[]) {
  const stops: (string | null | undefined)[] = []
  for (const key of keys) {
    await page.keyboard.press(key)
    stops.push(await focused(page))
  }
  return stops
}

test.describe('Scheduler rows @component:GhostScheduler', () => {
  test.use({ viewport: { width: 1280, height: 720 } })

  test('draws each hour equally wide over a clock change @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, {
      from: '2027-03-13',
      to: '2027-03-16',
      resources: [['mei'], ['tom']],
      events: [
        ['Class', '2027-03-13T09:00', '2027-03-13T10:30', 'mei'],
        ['Breakfast', '2027-03-14T09:00', '2027-03-14T10:00', 'mei'],
        ['Night', '2027-03-14T01:30', '2027-03-14T03:30', 'tom'],
      ],
    })
    // 71 hours of 40 pixels, after 12rem of headings.
    const places = await grid(page).evaluate((surface) => {
      const content = surface.firstElementChild as HTMLElement
      const start = content.getBoundingClientRect().left + 192
      const placeOf = (element: Element) => {
        const { left, width } = element.getBoundingClientRect()
        return [Math.round(left - start), Math.round(width)]
      }
      return {
        width: content.clientWidth - 192,
        shown: [
          ...surface.querySelectorAll<HTMLElement>('[data-part="event-cell"]'),
        ].map((cell) => [cell.dataset['eventId'], ...placeOf(cell)]),
        // The ones near the view.
        hours: [...surface.querySelectorAll('[data-part="hour"]')]
          .map((hour) => placeOf(hour)[0] ?? NaN)
          .sort((a, b) => a - b),
      }
    })
    expect(places.width).toBe(2840)
    expect(places.shown).toContainEqual(['Class', 360, 60])
    expect(new Set(places.hours.map((hour) => hour % 40))).toEqual(new Set([0]))
    await scrollTo(page, { left: 1000 })
    await expect(event(page, 'Breakfast')).toBeVisible()
    const content = await boxOf(grid(page).locator('> div'))
    const at = async (id: string) => {
      const { x, width } = await boxOf(event(page, id))
      return [Math.round(x - content.x - 192), Math.round(width)]
    }
    expect(await at('Breakfast')).toEqual([1280, 40])
    // From 1:30 to 3:30 AM is one hour, because the clocks skip one.
    expect(await at('Night')).toEqual([1020, 40])
    await expect(grid(page).locator('[data-part="clock-change"]')).toHaveCount(
      1,
    )
  })

  test('scrolls in both directions with the wheel, and the headings and dates stay in line @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { large: 200 })
    await grid(page).hover()
    await page.mouse.wheel(600, 0)
    await expect
      .poll(() => grid(page).evaluate((surface) => surface.scrollLeft))
      .toBeGreaterThan(500)
    await page.mouse.wheel(0, 600)
    await expect
      .poll(() => grid(page).evaluate((surface) => surface.scrollTop))
      .toBeGreaterThan(500)

    const found = await grid(page).evaluate(async (surface) => {
      const box = (element: Element) => element.getBoundingClientRect()
      const wrong: string[] = []
      let seen = 0
      for (let frame = 0; frame < 40; frame += 1) {
        surface.scrollTop += frame % 2 === 0 ? 170 : 90
        surface.scrollLeft += 70
        await new Promise((resolve) => requestAnimationFrame(resolve))
        const view = box(surface)
        const header = surface.querySelector('[data-part="time-header"]')
        if (!header || Math.abs(box(header).top - view.top - 1) > 1)
          wrong.push(`${String(frame)}: header`)
        const rows = [...surface.querySelectorAll('[data-part="resource-row"]')]
        const shown = rows.filter(
          (row) => box(row).bottom > view.top && box(row).top < view.bottom,
        )
        // Something is always there, from the header to the lower edge.
        if (
          shown.length === 0 ||
          Math.max(...shown.map((row) => box(row).bottom)) < view.bottom - 1
        )
          wrong.push(`${String(frame)}: empty`)
        for (const row of shown) {
          const title = row.querySelector('[data-part="resource-heading"]')
          if (
            !title ||
            Math.abs(box(title).left - view.left - 1) > 1 ||
            Math.abs(box(title).top - box(row).top) > 1
          )
            wrong.push(`${String(frame)}: heading`)
        }
        // A day in the header begins at its line.
        const lines = [...surface.querySelectorAll('[data-part="day-start"]')]
          .map((line) => Math.round(box(line).left))
          .filter((left) => left > view.left + 200)
        const days = [
          ...surface.querySelectorAll(
            '[data-part="time-header"] > div:nth-child(2) > span',
          ),
        ]
          .map((day) => Math.round(box(day).left))
          .filter((left) => left > view.left + 200)
        seen += lines.length
        if (lines.join() !== days.join())
          wrong.push(
            `${String(frame)}: days ${days.join()} lines ${lines.join()}`,
          )
      }
      return { wrong, seen }
    })
    expect(found.wrong).toEqual([])
    expect(found.seen).toBeGreaterThan(20)
  })

  test('mounts little of 1,000 rows with 10,000 events, and all of it at rest', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { large: 1000 })
    await expect(grid(page)).toHaveAttribute('aria-rowcount', '1000')
    const count = () =>
      grid(page).evaluate((surface) => ({
        rows: surface.querySelectorAll('[data-part="resource-row"]').length,
        events: surface.querySelectorAll('[data-part="event-cell"]').length,
        without: surface.querySelectorAll(
          '[data-part="event-cell"]:not(:has([data-part="event-details"]))',
        ).length,
      }))
    const first = await count()
    expect(first.rows).toBeLessThan(60)
    expect(first.events).toBeLessThan(200)
    expect(first.without).toBe(0)

    // During a scroll, events come without their details.
    const during = await grid(page).evaluate(async (surface) => {
      let most = 0
      for (let frame = 0; frame < 30; frame += 1) {
        surface.scrollTop += 80
        await new Promise((resolve) => requestAnimationFrame(resolve))
        most = Math.max(
          most,
          surface.querySelectorAll(
            '[data-part="event-cell"]:not(:has([data-part="event-details"]))',
          ).length,
        )
      }
      return most
    })
    expect(during).toBeGreaterThan(0)
    await expect.poll(async () => (await count()).without).toBe(0)
    expect((await count()).rows).toBeLessThan(60)

    await scrollTo(page, { top: 1_000_000 })
    await expect(heading(page, 'Person 999')).toBeVisible()
    await expect(grid(page).locator('[aria-rowindex="1000"]')).toBeVisible()
  })

  for (const size of [24, 32, 159])
    test(`shows a class of 15 minutes at ${String(size)} pixels for a day @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, {
        from: '2027-06-01',
        to: '2027-07-01',
        zoom: size,
        events: [['Short', '2027-06-02T09:00', '2027-06-02T09:15', 'Van']],
      })
      const box = await boxOf(bar(page, 'Short'))
      expect(box.width).toBeGreaterThan(size - 4)
      expect(box.height).toBeGreaterThanOrEqual(24)
      const title = event(page, 'Short').getByText('Short', { exact: true })
      expect(
        await title
          .first()
          .evaluate(
            (text) =>
              text.scrollWidth <= text.clientWidth ||
              getComputedStyle(text).display === 'inline',
          ),
      ).toBe(true)
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await expect(event(page, 'Short')).toBeFocused()
      await expect(
        event(page, 'Short').getByRole('button', { name: 'Reschedule Short' }),
      ).toBeVisible()
    })

  test('keys reach each row and event: Tab, arrows, Home, End, Ctrl+Home, Ctrl+End, Page keys @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await page.getByRole('button', { name: 'Last event' }).focus()
    expect(await press(page, 'Tab')).toEqual(['Rooms'])
    // Along a row, and back to its heading.
    expect(
      await press(
        page,
        ...['ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowRight'],
        ...['ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft'],
      ),
    ).toEqual([
      'Room A',
      'Class',
      'Talk',
      'Late',
      'Late',
      'Talk',
      'Class',
      'Room A',
    ])
    // Down through rows with and without events, and the same way up.
    expect(await press(page, 'End', 'ArrowLeft')).toEqual(['Late', 'Talk'])
    const down = ['Tour', 'People', 'Lesson', 'Trip', 'Projector']
    expect(
      await press(page, ...down.map(() => 'ArrowDown'), 'ArrowDown'),
    ).toEqual([...down, 'Projector'])
    expect(await press(page, ...down.map(() => 'ArrowUp'))).toEqual([
      'Trip',
      'Lesson',
      'People',
      'Tour',
      'Talk',
    ])
    expect(await press(page, 'Home', 'Control+End', 'Control+Home')).toEqual([
      'Room A',
      'Projector',
      'Rooms',
    ])
    expect(await press(page, 'PageDown', 'PageUp')).toEqual([
      'Projector',
      'Rooms',
    ])
    // One Tab stop, which remembers where it was.
    await press(page, 'ArrowDown', 'ArrowRight')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused()
    expect(await press(page, 'Shift+Tab')).toEqual(['Class'])
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByRole('button', { name: 'Last event' })).toBeFocused()
  })

  test('arrow keys, Enter and F2 open and close groups, and Enter on an event opens Reschedule @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await heading(page, 'Room A').focus()
    expect(await press(page, 'ArrowLeft', 'ArrowLeft')).toEqual([
      'Rooms',
      'Rooms',
    ])
    await expect(grid(page)).toHaveAttribute('aria-rowcount', '5')
    await expect(
      grid(page).getByRole('rowheader', { name: 'Rooms 4 events in 2 rows' }),
    ).toHaveAttribute('aria-expanded', 'false')
    // Where the hidden rows have events.
    await expect(
      row(page, 'Rooms').locator('div[data-part="group-summary"] > span'),
    ).toHaveCount(2)
    await expectNoAxeViolations(page)
    expect(await press(page, 'ArrowDown', 'ArrowUp', 'ArrowRight')).toEqual([
      'People',
      'Rooms',
      'Rooms',
    ])
    await expect(grid(page)).toHaveAttribute('aria-rowcount', '7')
    await page.keyboard.press('Enter')
    await expect(grid(page)).toHaveAttribute('aria-rowcount', '5')
    await page.keyboard.press('F2')
    await expect(grid(page)).toHaveAttribute('aria-rowcount', '7')

    const dialog = page.getByRole('dialog', { name: 'Reschedule Class' })
    for (const key of ['Enter', 'F2']) {
      await event(page, 'Class').focus()
      await page.keyboard.press(key)
      await expect(dialog).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(event(page, 'Class')).toBeFocused()
    }
  })

  test('Space selects, and Insert and Ctrl+Enter start a new event in the row', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { select: 1, create: 1 })
    await event(page, 'Talk').focus()
    await page.keyboard.press('Space')
    await expect(event(page, 'Talk')).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Space')
    await expect(event(page, 'Talk')).toHaveAttribute('aria-selected', 'false')

    const requests = page.getByTestId('requests').getByRole('listitem')
    await page.keyboard.press('Insert')
    await expect(requests).toHaveText([
      'new: 2027-06-07T11:00:00-05:00 to 2027-06-07T12:00:00-05:00, Room A',
    ])
    await page.keyboard.press('Control+Enter')
    await expect(requests).toHaveCount(2)
    // On a heading in the middle of the view, and never in a group without events.
    await heading(page, 'Projector').focus()
    await page.keyboard.press('Insert')
    await expect(requests).toHaveCount(3)
    await expect(requests.last()).toContainText('Projector')
    await heading(page, 'Rooms').focus()
    await page.keyboard.press('Insert')
    await page.keyboard.press('Space')
    await expect(requests).toHaveCount(3)
  })

  test('arrow keys turn around from right to left, and the headings are at the right @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { dir: 'rtl' })
    await heading(page, 'Room A').focus()
    expect(
      await press(page, 'ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight'),
    ).toEqual(['Class', 'Talk', 'Class', 'Room A'])
    const view = await boxOf(grid(page))
    const title = await boxOf(heading(page, 'Room A'))
    expect(title.x + title.width).toBeCloseTo(view.x + view.width - 1, -1)
    // The first hour is next to them, and a later event is further left.
    const first = await boxOf(event(page, 'Lesson'))
    const second = await boxOf(event(page, 'Class'))
    expect(second.x + second.width).toBeLessThanOrEqual(first.x + 1)
    await page.getByRole('button', { name: 'Last noon' }).click()
    await expect
      .poll(() => grid(page).evaluate((surface) => surface.scrollLeft))
      .toBeLessThan(-4000)
    expect((await boxOf(heading(page, 'Room A'))).x).toBeCloseTo(title.x, 0)
  })

  test('opens at the time that its page asks for, and glides to it with another zoom @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await open(page, playgroundUrl, { time: '2027-06-07T08:00' })
    /** From the headings to the start of an event. */
    const distance = async (id: string) => {
      const { x, width } = await boxOf(heading(page, 'Mei'))
      return (await boxOf(event(page, id))).x - x - width
    }
    expect(Math.abs(await distance('Lesson'))).toBeLessThanOrEqual(1.5)

    await page.getByRole('button', { name: '24 pixels' }).click()
    await settled(page)
    await page.evaluate(() => {
      window.schedulerRows.show(960, '2027-06-07T13:00')
    })
    await expect
      .poll(async () => Math.abs(await distance('Tour')))
      .toBeLessThanOrEqual(1.5)
    await settled(page)
    expect(Math.abs(await distance('Tour'))).toBeLessThanOrEqual(1.5)
  })

  test('Alt with Plus, Minus and 0 zooms around the event with the focus, and says what is in view @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await open(page, playgroundUrl)
    const width = () =>
      grid(page)
        .locator('> div')
        .evaluate((content) => parseFloat(getComputedStyle(content).width))
    const status = page.locator('[data-ghost-scheduler] > [data-part="status"]')
    await event(page, 'Class').focus()
    const before = await boxOf(event(page, 'Class'))
    const full = await width()
    await page.keyboard.press('Alt+Equal')
    await expect.poll(width).toBeCloseTo((full - 0) * 1.5, -1)
    await expect(status).toContainText('Showing')
    // Safari scrolls by whole pixels.
    const after = await boxOf(event(page, 'Class'))
    expect(Math.abs(after.x - before.x)).toBeLessThan(1.5)
    await expect(event(page, 'Class')).toBeFocused()
    await page.keyboard.press('Alt+Minus')
    await expect.poll(width).toBeCloseTo(full, -1)
    await page.keyboard.press('Alt+0')
    await expect
      .poll(() =>
        grid(page).evaluate(
          (surface) => surface.scrollWidth - surface.clientWidth,
        ),
      )
      .toBeLessThan(2)
  })

  test('scrolls to a row and an event that are not mounted, and stays on them @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { large: 1000 })
    await heading(page, 'Group 0').focus()
    expect(await press(page, 'Control+End')).toEqual(['Person 999'])
    const last = page.locator('[data-part="event-cell"]:focus')
    await page.keyboard.press('End')
    await expect(last).toBeVisible()
    const view = await boxOf(grid(page))
    const inView = async () => {
      const box = await boxOf(last)
      expect(box.x).toBeGreaterThan(view.x + 190)
      expect(box.x + box.width).toBeLessThanOrEqual(view.x + view.width)
      expect(box.y).toBeGreaterThan(view.y + 40)
      expect(box.y + box.height).toBeLessThanOrEqual(view.y + view.height)
    }
    await inView()
    const id = await focused(page)
    // A scroll away from it does not take the focus away.
    await scrollTo(page, { left: 0, top: 0 })
    await expect(heading(page, 'Group 0')).toBeVisible()
    expect(await focused(page)).toBe(id)
    await page.keyboard.press('ArrowLeft')
    await expect(last).not.toHaveAttribute('data-event-id', String(id))
    await inView()
  })

  test('the focus is never lost: an event or a row goes away, a group closes, another view or other dates @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { open: ['Rooms', 'People'] })
    const remove = (name: string) =>
      page.evaluate((name) => {
        const { events } = window.schedulerRows
        events.value = events.value.filter(({ id }) => id !== name)
      }, name)
    await event(page, 'Talk').focus()
    await remove('Talk')
    await expect(event(page, 'Late')).toBeFocused()
    await remove('Late')
    await expect(event(page, 'Class')).toBeFocused()
    await expect(event(page, 'Class')).toBeInViewport()

    await page.evaluate(() => {
      window.schedulerRows.expanded.value = ['People']
    })
    await expect(heading(page, 'Rooms')).toBeFocused()
    await heading(page, 'Mei').focus()
    await page.evaluate(() => {
      const { resources } = window.schedulerRows
      resources.value = resources.value.filter(({ id }) => id !== 'Mei')
    })
    await expect(heading(page, 'People')).toBeFocused()

    // The event is in the other dates too, and in the other view.
    await event(page, 'Trip').focus()
    await page.evaluate(() => {
      window.schedulerRows.setDates('2027-06-08', '2027-06-10')
    })
    await expect(event(page, 'Trip')).toBeFocused()
    await expect(event(page, 'Trip')).toHaveAttribute('data-clipped-start', '')
    await page.evaluate(() => {
      window.schedulerRows.setDates('2027-06-09', '2027-06-10')
    })
    expect(await focused(page)).toBe('Van')
  })

  test('a zoom over the line of whole days, density, text size and a phone keep the rows together @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { large: 200 })
    await scrollTo(page, { top: 2000 })
    await settled(page)
    /** The first row under the header, and where its rows and events are wrong. */
    const look = () =>
      grid(page).evaluate((surface) => {
        const box = (element: Element) => element.getBoundingClientRect()
        const top =
          surface
            .querySelector('[data-part="time-header"]')
            ?.getBoundingClientRect().bottom ?? NaN
        const rows = [...surface.querySelectorAll('[data-part="resource-row"]')]
        // The row of the Tab stop is mounted too, wherever it is.
        const gaps = rows.filter((row, index) => {
          const last = rows[index - 1]
          return (
            last &&
            Number(row.ariaRowIndex) === Number(last.ariaRowIndex) + 1 &&
            Math.abs(box(row).top - box(last).bottom) > 1
          )
        })
        const outside = [
          ...surface.querySelectorAll('[data-part="event-cell"]'),
        ].filter((cell) => {
          const row = box(cell.parentElement as Element)
          return box(cell).top < row.top || box(cell).bottom > row.bottom
        })
        const first = rows.find((row) => box(row).bottom > top + 1)
        return {
          first: first?.getAttribute('aria-rowindex'),
          problems: gaps.length + outside.length,
          cells: surface.querySelectorAll('[data-part="event-cell"]').length,
          below:
            Math.max(...rows.map((row) => box(row).bottom)) -
            box(surface).bottom,
        }
      })
    const { first } = await look()
    expect(Number(first)).toBeGreaterThan(10)
    const same = async () => {
      await expect.poll(async () => (await look()).first).toBe(first)
      const { problems, cells, below } = await look()
      expect(problems).toBe(0)
      expect(cells).toBeGreaterThan(5)
      // Mounted down to the lower edge.
      expect(below).toBeGreaterThan(-1)
    }
    await same()
    await page.getByRole('button', { name: '80 pixels' }).click()
    await same()
    await page.getByRole('button', { name: '200 pixels' }).click()
    await same()
    for (const density of ['compact', 'spacious', 'comfortable']) {
      await page.evaluate((density) => {
        document.body.dataset['ghostDensity'] = density
      }, density)
      await same()
    }
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '24px'
    })
    await same()
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })
    await same()
    await page.setViewportSize({ width: 375, height: 720 })
    await same()
    await page.setViewportSize({ width: 1280, height: 720 })
    await same()
  })

  test('the details of an event open with the mouse, stay in view, and Escape hides them @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, {
      resources: [['mei'], ['tom']],
      events: [
        ['First', '2027-06-07T00:00', '2027-06-07T00:30', 'mei'],
        ['Long', '2027-06-07T02:00', '2027-06-08T09:00', 'mei'],
        ['Under', '2027-06-07T00:15', '2027-06-07T03:00', 'tom'],
      ],
    })
    const panel = (id: string) =>
      event(page, id).locator('[data-part="event-details"]')
    const isOnTop = (id: string) =>
      panel(id).evaluate((element) => {
        const { left, top, right, bottom } = element.getBoundingClientRect()
        const view = element
          .closest('[data-view="rows"]')
          ?.getBoundingClientRect()
        return (
          view !== undefined &&
          left >= view.left &&
          right <= view.right &&
          [
            [left + 8, top + 8],
            [right - 8, top + 8],
            [left + 8, bottom - 8],
            [right - 8, bottom - 8],
          ].every(([x = 0, y = 0]) =>
            element.contains(document.elementFromPoint(x, y)),
          )
        )
      })
    await bar(page, 'First').hover()
    await expect(panel('First')).toHaveAttribute('data-state', 'open')
    expect(await isOnTop('First')).toBe(true)
    // The pointer goes into the panel, and it stays.
    const button = panel('First').getByRole('button', {
      name: 'Reschedule First',
    })
    await button.hover()
    await page.waitForTimeout(300)
    await expect(panel('First')).toHaveAttribute('data-state', 'open')
    await page.keyboard.press('Escape')
    await expect(panel('First')).toHaveAttribute('data-state', 'closed')

    // With the focus, also when the event begins before the view and ends after it.
    await scrollTo(page, { left: 300 })
    await event(page, 'Long').focus()
    await expect(panel('Long')).toHaveAttribute('data-state', 'open')
    await expect.poll(() => isOnTop('Long')).toBe(true)
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(panel('Long')).toHaveAttribute('data-state', 'closed')
    await expect(event(page, 'Long')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(panel('First')).toHaveAttribute('data-state', 'open')
    await panel('First')
      .getByRole('button', { name: 'Reschedule First' })
      .click()
    await expect(
      page.getByRole('dialog', { name: 'Reschedule First' }),
    ).toBeVisible()
  })

  test('eventAttrs mark an event for the CSS of the page in all four views', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await page.addStyleTag({
      content: `[data-room='Van'] > [data-part='event'],
        [data-room='Van'][data-part='item'] { border-color: rgb(1, 2, 3) }`,
    })
    for (const name of ['rows', 'timeline', 'days', 'agenda']) {
      await page.getByRole('button', { name, exact: true }).click()
      const events = page.locator(
        name === 'agenda' ? '[data-part="item"]' : '[data-part="event"]',
      )
      await expect(events.first()).toBeVisible()
      const colored = await events.evaluateAll((all) =>
        all
          .filter(
            (event) =>
              getComputedStyle(event).borderInlineStartColor === 'rgb(1, 2, 3)',
          )
          .map(({ textContent }) => textContent.includes('Trip')),
      )
      expect(colored.length, name).toBeGreaterThan(0)
      expect(colored, name).not.toContain(false)
    }
  })

  test('has no axe violations in light and dark, also in an empty view', async ({
    page,
    playgroundUrl,
  }) => {
    const content = {
      shaded: [['2027-06-07T12:00', '2027-06-07T13:00', 'Room A']],
      allDay: [['Fair', '2027-06-07', '2027-06-08']],
      now: '2027-06-07T09:20',
      select: 1,
    } satisfies Plan
    for (const mode of ['light', 'dark']) {
      await open(page, playgroundUrl, { ...content, mode })
      await expectNoAxeViolations(page)
    }
    await open(page, playgroundUrl, { resources: [], events: [] })
    await expectNoAxeViolations(page)
    await page.getByRole('button', { name: 'Last event' }).focus()
    await page.keyboard.press('Tab')
    await expect(grid(page)).toBeFocused()
  })
})

test.describe('Scheduler rows on a phone @component:GhostScheduler', () => {
  test.use({ viewport: { width: 375, height: 720 }, hasTouch: true })

  test('a heading is a line of its own over the full width, and stays while time scrolls', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const view = await boxOf(grid(page))
    const lane = await boxOf(event(page, 'Class'))
    const title = await boxOf(heading(page, 'Room A'))
    expect(title.width).toBeGreaterThan(view.width - 4)
    expect(title.y + title.height).toBeLessThanOrEqual(lane.y + 1)
    await scrollTo(page, { left: 1500 })
    await expect
      .poll(async () => (await boxOf(heading(page, 'Room A'))).x)
      .toBeCloseTo(title.x, 0)
    await expectNoAxeViolations(page)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
  })

  test('a tap opens the details of a class in a month', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, {
      from: '2027-06-01',
      to: '2027-07-01',
      zoom: 24,
      events: [['Short', '2027-06-02T09:00', '2027-06-02T09:15', 'Van']],
    })
    const box = await boxOf(bar(page, 'Short'))
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    await expect(
      event(page, 'Short').locator('[data-part="event-details"]'),
    ).toHaveAttribute('data-state', 'open')
    await expect(
      event(page, 'Short').getByRole('button', { name: 'Reschedule Short' }),
    ).toBeInViewport()
  })
})
