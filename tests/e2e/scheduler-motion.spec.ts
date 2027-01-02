import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * What moves in GhostScheduler when its data changes, in every view
 * (docs/plans/planning-timeline.md#motion). The page is
 * `apps/playground/src/SchedulerRows.vue`, which explains its address.
 *
 * The browser's clock plays no part here: each change stops its animations on
 * their first frame, and a test looks at the moments that it names.
 */

type Booking = [id: string, start: string, end: string, resource: string]

const RESOURCES = [
  ['Rooms', null, false],
  ['Room A', 'Rooms'],
  ['Room B', 'Rooms'],
  ['People'],
  ['Mei', 'People'],
  ['Van'],
]

/* June 7, 2027 is a Monday. */
const EVENTS: Booking[] = [
  ['Class', '2027-06-07T09:00', '2027-06-07T10:30', 'Room A'],
  ['Tour', '2027-06-07T13:00', '2027-06-07T14:00', 'Room B'],
  ['Lesson', '2027-06-07T08:00', '2027-06-07T09:00', 'Mei'],
  ['Trip', '2027-06-07T10:15', '2027-06-07T12:00', 'Van'],
  ['Late', '2027-06-12T16:00', '2027-06-12T17:00', 'Van'],
]

async function open(
  page: Page,
  playgroundUrl: string,
  plan: Record<string, unknown> = {},
) {
  const query = new URLSearchParams()
  for (const [name, value] of Object.entries({
    resources: RESOURCES,
    events: EVENTS,
    time: '2027-06-07T07:00',
    ...plan,
  }))
    query.set(name, typeof value === 'string' ? value : JSON.stringify(value))
  await page.goto(`${playgroundUrl}/scheduler-rows.html?${query.toString()}`)
  await expect(page.locator('[data-ghost-scheduler]')).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
    for (let frame = 0; frame < 5; frame += 1)
      await new Promise((resolve) => requestAnimationFrame(resolve))
  })
}

/** What a test does to the page, by name. */
type Change =
  | { move: string; to: string; until: string; room?: string }
  | { remove: string }
  | { press: string }
  | { open: string[] }
  | { dates: [from: string, to: string] }

/** Makes a change and stops what it starts, before the browser draws a frame. */
async function change(page: Page, what: Change) {
  await page.evaluate(async (todo) => {
    const { events, expanded, setDates } = window.schedulerRows
    if ('press' in todo) {
      ;[...document.querySelectorAll<HTMLElement>('main > p button')]
        .find(({ textContent }) => textContent.trim() === todo.press)
        ?.click()
    } else if ('open' in todo) {
      expanded.value = todo.open
    } else if ('dates' in todo) {
      setDates(...todo.dates)
    } else if ('remove' in todo) {
      const { resources } = window.schedulerRows
      resources.value = resources.value.filter(({ id }) => id !== todo.remove)
    } else {
      interface Instant {
        set: (fields: object) => unknown
      }
      const timeOf = (text: string) => {
        const [date = '', time = ''] = text.split('T')
        const [year, month, day] = date.split('-').map(Number)
        const [hour, minute] = time.split(':').map(Number)
        return { year, month, day, hour, minute }
      }
      events.value = events.value.map((event) => {
        if (event.id !== todo.move) return event
        const { start, end } = event as unknown as {
          start: Instant
          end: Instant
        }
        return {
          ...event,
          start: start.set(timeOf(todo.to)),
          end: end.set(timeOf(todo.until)),
          ...(todo.room && { room: todo.room }),
        }
      })
    }
    // Everything that the change does is done before the next frame.
    for (let step = 0; step < 50; step += 1) await Promise.resolve()
    for (const animation of document.getAnimations()) {
      animation.pause()
      animation.currentTime = 0
    }
  }, what)
}

/** Goes to a moment of every animation: 0 is its start, and 1 its end. */
const seek = (page: Page, share: number) =>
  page.evaluate(async (moment) => {
    for (const animation of document.getAnimations()) {
      const { endTime = 0 } = animation.effect?.getComputedTiming() ?? {}
      if (moment === 1) animation.finish()
      else animation.currentTime = Number(endTime) * moment
    }
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }, share)

const isMoving = (page: Page) =>
  page.evaluate(() => document.getAnimations().length > 0)

/** Where an event is on the screen, in whole pixels. */
const placeOf = (page: Page, id: string) =>
  page.evaluate((name) => {
    const element = document.querySelector(`[data-event-id="${name}"]`)
    if (!element) throw new Error(`${name} is not in the page.`)
    const { left, top, width, height } = element.getBoundingClientRect()
    return [left, top, width, height].map(Math.round)
  }, id)

/** Where a row is on the screen, by its title. */
const rowTop = (page: Page, title: string) =>
  page.evaluate((name) => {
    const row = [
      ...document.querySelectorAll('[data-part="resource-row"]'),
    ].find(
      (element) =>
        element.querySelector('[data-part="title"]')?.textContent === name,
    )
    if (!row) throw new Error(`${name} is not in the page.`)
    return Math.round(row.getBoundingClientRect().top)
  }, title)

function expectNear(place: number[], other: number[]) {
  expect(place).toHaveLength(other.length)
  for (const [at, value] of place.entries())
    expect(Math.abs(value - (other[at] ?? NaN))).toBeLessThanOrEqual(2)
}

test.describe('Scheduler motion @component:GhostScheduler', () => {
  test.use({ viewport: { width: 1280, height: 720 } })

  for (const view of ['rows', 'timeline', 'days']) {
    test(`an event glides to its new time in ${view}, and turns around on the way`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, { view })
      const before = await placeOf(page, 'Class')
      await change(page, {
        move: 'Class',
        to: '2027-06-07T10:00',
        until: '2027-06-07T13:00',
      })
      expectNear(await placeOf(page, 'Class'), before)

      await seek(page, 0.15)
      const between = await placeOf(page, 'Class')
      expect(between).not.toEqual(before)

      await change(page, {
        move: 'Class',
        to: '2027-06-07T09:00',
        until: '2027-06-07T10:30',
      })
      expectNear(await placeOf(page, 'Class'), between)
      await seek(page, 1)
      expectNear(await placeOf(page, 'Class'), before)
      expect(await isMoving(page)).toBe(false)
    })
  }

  test('an event glides to another row, and other events stay', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const before = await placeOf(page, 'Class')
    const tour = await placeOf(page, 'Tour')
    await change(page, {
      move: 'Class',
      to: '2027-06-07T09:00',
      until: '2027-06-07T10:30',
      room: 'Mei',
    })
    expectNear(await placeOf(page, 'Class'), before)
    expectNear(await placeOf(page, 'Tour'), tour)
    await seek(page, 1)
    const [left, top = 0] = await placeOf(page, 'Class')
    expect(left).toBe(before[0])
    expect(top).toBeGreaterThan(tour[1] ?? NaN)
  })

  test('rows glide with their events when a group closes and opens', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { open: ['Rooms', 'People'] })
    const van = await rowTop(page, 'Van')
    const trip = await placeOf(page, 'Trip')
    await change(page, { open: ['People'] })
    expect(await rowTop(page, 'Van')).toBe(van)
    expectNear(await placeOf(page, 'Trip'), trip)
    // What is gone fades where it was, and nobody can reach it.
    const leaving = page.locator('[data-ghost-leaving]')
    await expect(leaving).toHaveCount(2)
    await expect(leaving.first()).toHaveAttribute('inert')

    await seek(page, 0.5)
    const half = await rowTop(page, 'Van')
    expect(half).toBeLessThan(van)
    await seek(page, 1)
    expect(await rowTop(page, 'Van')).toBeLessThan(half)
    await expect(leaving).toHaveCount(0)

    await change(page, { open: ['Rooms', 'People'] })
    await seek(page, 1)
    expect(await rowTop(page, 'Van')).toBe(van)
    expectNear(await placeOf(page, 'Trip'), trip)
  })

  test('items of the agenda glide when one goes to another day', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { view: 'agenda' })
    const before = await placeOf(page, 'Trip')
    await change(page, {
      move: 'Lesson',
      to: '2027-06-08T08:00',
      until: '2027-06-08T09:00',
    })
    expectNear(await placeOf(page, 'Trip'), before)
    await seek(page, 1)
    expect((await placeOf(page, 'Trip'))[1]).toBeLessThan(before[1] ?? NaN)
  })

  test('an event from far away starts at the edge, and nothing moves that nobody sees', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { view: 'timeline' })
    const surface = await page.evaluate(() => {
      const { top, bottom } =
        document
          .querySelector('[data-part="timeline"]')
          ?.getBoundingClientRect() ?? new DOMRect()
      return { top, bottom }
    })
    await change(page, {
      move: 'Late',
      to: '2027-06-11T16:00',
      until: '2027-06-11T17:00',
    })
    expect(await isMoving(page)).toBe(false)

    await change(page, {
      move: 'Late',
      to: '2027-06-07T08:00',
      until: '2027-06-07T09:00',
    })
    const [, top = 0, , height = 0] = await placeOf(page, 'Late')
    expect(top).toBeGreaterThanOrEqual(Math.floor(surface.bottom) - 2)
    expect(top).toBeLessThan(surface.bottom + height)
  })

  for (const [name, to] of [
    ['another view', { press: 'days' }],
    ['other dates', { dates: ['2027-06-14', '2027-06-21'] }],
  ] as const) {
    test(`${name} cross-fades, and nothing slides`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, { view: 'timeline' })
      const box = await page.locator('[data-part="timeline"]').boundingBox()
      await change(page, to as Change)
      const old = page.locator('[data-part="timeline"][data-ghost-leaving]')
      await expect(old).toHaveCount(1)
      expect(await old.boundingBox()).toEqual(box)
      await expect(old).toHaveAttribute('inert')
      expect(
        await page.evaluate(() =>
          document
            .getAnimations()
            .flatMap(({ effect }) =>
              (effect as KeyframeEffect).getKeyframes().flatMap(Object.keys),
            )
            .filter((key) => /translate|width|height/.test(key)),
        ),
      ).toEqual([])
      // An ID leads to what stays.
      expect(
        await page.evaluate(() => {
          const ids = [...document.querySelectorAll('[id]')].map(({ id }) => id)
          return ids.length - new Set(ids).size
        }),
      ).toBe(0)
      await seek(page, 1)
      await expect(old).toHaveCount(0)
    })
  }

  test('another change on the way goes on from what is on the screen', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const old = page.locator('[data-part="timeline"][data-ghost-leaving]')
    const opacities = () =>
      page
        .locator('[data-part="timeline"]')
        .evaluateAll((all) =>
          all.map((element) => Number(getComputedStyle(element).opacity)),
        )
    await change(page, { dates: ['2027-06-14', '2027-06-21'] })
    await seek(page, 0.25)
    const [first = NaN, current = NaN] = await opacities()
    expect(first).toBeCloseTo(0.75, 1)
    expect(current).toBeCloseTo(0.25, 1)
    await change(page, { dates: ['2027-06-21', '2027-06-28'] })
    // The view that came in goes out again, and no copy gets a copy.
    await expect(old).toHaveCount(2)
    const next = await opacities()
    expect(next.at(-1)).toBe(0)
    expect(Math.max(...next)).toBeLessThanOrEqual(1)
    expect(next.some((value) => Math.abs(value - current) < 0.01)).toBe(true)
  })

  test('dates at the top cross-fade where a zoom changes their units', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { zoom: 960 })
    // A zoom takes some frames, and the old dates are there for a few only.
    const left = page.evaluate(
      () =>
        new Promise((resolve) => {
          new MutationObserver(() => {
            const old = document.querySelector('[data-ghost-leaving]')
            if (old) resolve(old.getAttribute('data-part'))
          }).observe(document, { childList: true, subtree: true })
        }),
    )
    await page.getByRole('button', { name: '80 pixels' }).click()
    expect(await left).toBe('time-header')
  })

  test('lanes make room under a drag, and the dragged event stays under the pointer', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const [left = 0, top = 0, width = 0, height = 0] = await placeOf(
      page,
      'Tour',
    )
    const [, classTop = 0] = await placeOf(page, 'Class')
    const roomB = await rowTop(page, 'Room B')
    const x = left + width / 2
    const y = top + height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 20, y, { steps: 2 })
    // To the time and the row of Class, which gets another lane there.
    await page.evaluate(() => {
      const pause = () => {
        for (const animation of document.getAnimations()) animation.pause()
        requestAnimationFrame(pause)
      }
      pause()
    })
    const held = { x: x - 120, y: classTop + height / 2 }
    await page.mouse.move(held.x, held.y)
    await expect.poll(() => isMoving(page)).toBe(true)
    await seek(page, 0)
    expect(Math.abs((await rowTop(page, 'Room B')) - roomB)).toBeLessThan(2)
    for (const share of [0, 0.5, 1]) {
      await seek(page, share)
      const [, now = NaN] = await placeOf(page, 'Tour')
      expect(Math.abs(now + height / 2 - held.y), String(share)).toBeLessThan(2)
    }
    expect(await rowTop(page, 'Room B')).toBeGreaterThan(roomB + 20)
    await page.keyboard.press('Escape')
    await page.mouse.up()
  })

  test('a drop that is refused glides back from under the pointer', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/scheduler-recipe.html`)
    const workshop = page.locator('[data-part="row"][data-event-id="workshop"]')
    await workshop.scrollIntoViewIfNeeded()
    const before = await placeOf(page, 'workshop')
    const [left = 0, top = 0] = before
    await page.mouse.move(left + 20, top + 20)
    await page.mouse.down()
    await page.mouse.move(left + 20, top + 60, { steps: 4 })
    await page.mouse.move(left + 20, top + 120, { steps: 4 })
    await expect
      .poll(async () => (await placeOf(page, 'workshop'))[1])
      .toBeGreaterThan(top + 50)
    // Under the pointer it is at its place in the same frame.
    expect(
      await workshop.evaluate((element) => element.getAnimations().length),
    ).toBe(0)
    await page.evaluate(() => {
      document.addEventListener('pointerup', () => {
        setTimeout(() => {
          for (const animation of document.getAnimations()) {
            animation.pause()
            animation.currentTime = 0
          }
        })
      })
    })
    await page.mouse.up()
    await expect
      .poll(async () => (await placeOf(page, 'workshop'))[1])
      .toBeGreaterThan(top + 50)
    await seek(page, 1)
    expectNear(await placeOf(page, 'workshop'), before)
  })

  test('the first render, a scroll and another window of rows do not move', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, { large: 200 })
    expect(await isMoving(page)).toBe(false)
    for (const top of [400, 4000, 0]) {
      await page.locator('[data-part="timeline"]').evaluate((surface, to) => {
        surface.scrollTop = to
      }, top)
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(resolve)),
      )
      expect(await isMoving(page)).toBe(false)
    }
  })

  for (const [name, plan, reducedMotion] of [
    ['with reduced motion', {}, 'reduce'],
    ['without a recipe', { styles: 'none' }, 'no-preference'],
  ] as const) {
    test(`everything is at its place at once ${name}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion })
      await open(page, playgroundUrl, {
        ...plan,
        open: ['Rooms', 'People'],
      })
      for (const todo of [
        { move: 'Class', to: '2027-06-07T10:00', until: '2027-06-07T13:00' },
        { open: ['People'] },
        { press: '80 pixels' },
        { dates: ['2027-06-06', '2027-06-13'] },
        { press: 'timeline' },
      ] satisfies Change[]) {
        await change(page, todo)
        expect(await isMoving(page)).toBe(false)
        await expect(page.locator('[data-ghost-leaving]')).toHaveCount(0)
      }
    })
  }
})
