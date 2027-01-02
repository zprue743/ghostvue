import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * The look of events in every view of GhostScheduler
 * (docs/components/scheduler-spec.md#scheduler-0-12-look): what fits in a short and
 * a narrow one, text that is cut, and the color that an application gives them. The
 * pictures are in `scheduler-recipe.spec.ts` and `examples-visual.spec.ts`.
 */

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

type Booking = [id: string, start: string, end: string, resource: string]

async function open(
  page: Page,
  playgroundUrl: string,
  events: Booking[],
  params: Record<string, string> = {},
) {
  const rooms = [...new Set(events.map(([, , , room]) => room))]
  const query = new URLSearchParams({
    from: '2027-06-07',
    to: '2027-06-10',
    time: '2027-06-07T07:00',
    resources: JSON.stringify(rooms.map((room) => [room])),
    events: JSON.stringify(events),
    ...params,
  })
  await page.goto(`${playgroundUrl}/scheduler-rows.html?${query.toString()}`)
  await expect(page.locator('[data-ghost-scheduler]')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

const block = (page: Page, id: string) =>
  page.locator(`[data-part="row"][data-event-id="${id}"] > [data-part="event"]`)

async function boxOf(element: Locator) {
  const box = await element.boundingBox()
  if (!box) throw new Error('Not in the page.')
  return { ...box, right: box.x + box.width, bottom: box.y + box.height }
}

/** The lines of a text, and the words that are broken into two lines. */
const linesOf = (element: Locator) =>
  element.evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const tops = new Set<number>()
    const broken: string[] = []
    while (walker.nextNode()) {
      const node = walker.currentNode
      for (const { 0: word, index } of (node.textContent ?? '').matchAll(
        /\S+/g,
      )) {
        const range = document.createRange()
        range.setStart(node, index)
        range.setEnd(node, index + word.length)
        const lines = new Set(
          [...range.getClientRects()].map(({ top }) => Math.round(top)),
        )
        if (lines.size > 1) broken.push(word)
        for (const top of lines) tops.add(top)
      }
    }
    return { count: tops.size, broken }
  })

/** Contrast of the computed colors of an element. */
const contrasts = (elements: Locator) =>
  elements.evaluateAll((all) => {
    const context = document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('No canvas.')
    const luminance = (color: string) => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [red = 0, green = 0, blue = 0] = [
        ...context.getImageData(0, 0, 1, 1).data,
      ].map((value) => {
        const part = value / 255
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }
    const ratio = (one: string, other: string) => {
      const [low = 0, high = 0] = [luminance(one), luminance(other)].sort(
        (a, b) => a - b,
      )
      return (high + 0.05) / (low + 0.05)
    }
    return all.map((element) => {
      const style = getComputedStyle(element)
      const surface = getComputedStyle(
        element.closest('[data-part="timeline"]') ?? document.body,
      ).backgroundColor
      const texts = [
        ...element.querySelectorAll('[data-part="title"], [aria-hidden]'),
      ].map((text) =>
        ratio(getComputedStyle(text).color, style.backgroundColor),
      )
      return {
        text: Math.min(...texts),
        edge: ratio(style.borderInlineStartColor, surface),
      }
    })
  })

test.describe('Scheduler look @component:GhostScheduler', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  for (const width of [375, 1280]) {
    test(`an offset such as UTC-6 stays in one line at ${String(width)}px`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const view of ['timeline', 'days', 'agenda']) {
        await page.goto(
          `${playgroundUrl}/scheduler-recipe.html?fixture=clock&view=${view}`,
        )
        const texts = page.locator(
          '[data-part="time-zone"], [data-part="clock-change"], [data-part="hour"][data-repeated], [data-part="item"] > [data-part="time"]',
        )
        await expect(texts.first()).toBeVisible()
        for (const text of await texts.all()) {
          // At any width, also where a line would end after "UTC-".
          for (const size of [90, 130, 170, 210, 250, 290]) {
            await text.evaluate((element: HTMLElement, inline) => {
              element.style.maxInlineSize = `${String(inline)}px`
            }, size)
            const { broken } = await linesOf(text)
            expect(broken.filter((word) => word.includes('UTC'))).toEqual([])
          }
        }
      }
    })
  }

  for (const view of ['timeline', 'days']) {
    test(`an event of 15 minutes shows its title in one line in ${view}, and the rest in the panel`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(
        page,
        playgroundUrl,
        [
          ['Call', '2027-06-07T09:00', '2027-06-07T09:15', 'A'],
          [
            'Weekly status call with the whole team and everyone from the other offices',
            '2027-06-07T10:00',
            '2027-06-07T10:15',
            'A',
          ],
        ],
        { view },
      )
      for (const density of ['compact', 'comfortable', 'spacious']) {
        await page.evaluate((name) => {
          document.body.dataset['ghostDensity'] = name
        }, density)
        for (const event of await page.locator('[data-part="event"]').all()) {
          const title = event.locator('[data-part="title"]')
          const box = await boxOf(event)
          const text = await boxOf(title)
          expect(text.height, density).toBeGreaterThanOrEqual(8)
          expect(text.y, density).toBeGreaterThanOrEqual(box.y - 1)
          expect(text.bottom, density).toBeLessThanOrEqual(box.bottom + 1)
          expect(text.right, density).toBeLessThanOrEqual(box.right)
          expect((await linesOf(title)).count).toBe(1)
          await expect(title).toHaveCSS('text-overflow', 'ellipsis')
        }
      }
      const event = block(page, 'Call')
      const time = event.locator('[data-part="time"]')
      expect(
        (await boxOf(event.locator('[data-part="event-details"]'))).width,
      ).toBe(1)
      await event.locator('..').focus()
      await expect(time).toBeVisible()
      await expect(time.getByRole('button')).toBeVisible()
    })
  }

  for (const view of ['timeline', 'days']) {
    test(`an event under 7rem wide has its title in the block and the rest in the panel in ${view}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 375, height: 800 })
      await open(
        page,
        playgroundUrl,
        [
          ['Design review', '2027-06-07T09:00', '2027-06-07T12:00', 'A'],
          ['Interview', '2027-06-07T09:30', '2027-06-07T12:30', 'A'],
          ['Tour', '2027-06-07T09:00', '2027-06-07T12:00', 'B'],
          ['Lunch', '2027-06-07T09:30', '2027-06-07T12:30', 'B'],
        ],
        { view },
      )
      const surface = page.locator('[data-part="timeline"]')
      // With day columns it also scrolls sideways.
      const { x: start } = await boxOf(surface)
      const end =
        start + (await surface.evaluate((element) => element.scrollWidth + 2))
      for (const id of ['Design review', 'Interview']) {
        const event = block(page, id)
        const box = await boxOf(event)
        expect(box.width).toBeLessThan(112)
        const title = await boxOf(event.locator('[data-part="title"]'))
        expect(title.height).toBeGreaterThan(12)
        const details = event.locator('[data-part="event-details"]')
        expect((await boxOf(details)).width).toBe(1)

        await event.locator('..').focus()
        const panel = await boxOf(details)
        expect(panel.width).toBeGreaterThan(112)
        expect(panel.x).toBeGreaterThanOrEqual(start)
        expect(panel.right).toBeLessThanOrEqual(end)
        // Near the title, also when the event is long.
        expect(panel.y - box.y).toBeLessThan(90)
        expect((await linesOf(details)).broken).toEqual([])
      }
    })
  }

  test('a title wraps in a narrow event, and what does not fit ends with an ellipsis', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    const long = 'Interview with the candidate for the new team in the north'
    await open(
      page,
      playgroundUrl,
      [
        [long, '2027-06-07T09:00', '2027-06-07T10:30', 'A'],
        ['Team lunch', '2027-06-07T09:00', '2027-06-07T10:30', 'A'],
        ['Other', '2027-06-07T09:00', '2027-06-07T10:30', 'B'],
      ],
      { view: 'timeline' },
    )
    const title = block(page, long).locator('[data-part="title"]')
    const box = await boxOf(block(page, long))
    const { y, height } = await boxOf(title)
    const line = await title.evaluate((element) =>
      parseFloat(getComputedStyle(element).lineHeight),
    )
    const lines = Math.round(height / line)
    expect(lines).toBeGreaterThan(1)
    // As many whole lines as there is room for.
    expect(y + height).toBeLessThanOrEqual(box.bottom)
    expect(box.bottom - y - height).toBeLessThan(line + 6)
    await expect(title).toHaveCSS('-webkit-line-clamp', String(lines))
    expect(
      (await linesOf(block(page, 'Team lunch').locator('[data-part="title"]')))
        .broken,
    ).toEqual([])
  })

  test('an event just wide enough for its details shows all of Reschedule', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await open(
      page,
      playgroundUrl,
      [['Firing', '2027-06-07T08:00', '2027-06-07T14:00', 'Kiln']],
      { view: 'timeline' },
    )
    const event = block(page, 'Firing')
    await event.evaluate((element) => {
      const row = element.parentElement
      if (row) row.style.inlineSize = 'calc(7rem + 3px)'
    })
    const button = event.getByRole('button', { name: 'Reschedule' })
    for (const density of ['compact', 'comfortable', 'spacious']) {
      await page.locator('body').evaluate((body, value) => {
        body.dataset['ghostDensity'] = value
      }, density)
      await expect(button).toBeVisible()
      const outer = await boxOf(event)
      const inner = await boxOf(button)
      expect(outer.width, density).toBeGreaterThanOrEqual(112)
      expect(outer.width, density).toBeLessThan(115)
      expect(inner.x, density).toBeGreaterThan(outer.x)
      expect(inner.right, density).toBeLessThan(outer.right)
      expect((await linesOf(button)).broken, density).toEqual([])
    }
  })

  test('a long time in a narrow lane ends with an ellipsis', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await open(
      page,
      playgroundUrl,
      [
        ['Night shift', '2027-06-07T08:00', '2027-06-08T12:00', 'A'],
        ['Tour', '2027-06-07T10:00', '2027-06-07T12:00', 'B'],
      ],
      { view: 'timeline', to: '2027-06-08' },
    )
    const time = block(page, 'Night shift').locator(
      '[data-part="time"] > span:first-child',
    )
    for (const hour of [30, 40, 50]) {
      await page.locator('[data-ghost-scheduler]').evaluate((root, size) => {
        root.setAttribute(
          'style',
          `--ghost-scheduler-hour-size: ${String(size / 6)}px`,
        )
      }, hour)
      const [clamp, lines] = await time.evaluate((element) => {
        const { lineHeight, webkitLineClamp } = getComputedStyle(element)
        return [
          Number(webkitLineClamp),
          Math.round(
            element.getBoundingClientRect().height / parseFloat(lineHeight),
          ),
        ]
      })
      expect(clamp).toBeGreaterThanOrEqual(1)
      expect(lines).toBeLessThanOrEqual(clamp)
    }
  })

  test('labels on the axis end with an ellipsis', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await open(
      page,
      playgroundUrl,
      [
        ['Tour', '2027-06-07T10:00', '2027-06-07T12:00', 'A'],
        ['Talk', '2027-06-07T10:00', '2027-06-07T12:00', 'B'],
        ['Walk', '2027-06-07T10:00', '2027-06-07T12:00', 'C'],
      ],
      {
        view: 'timeline',
        shaded: '[["2027-06-07T08:00","2027-06-07T09:30","A"]]',
      },
    )
    const label = page.locator('[data-part="shaded-interval"] > span')
    await expect(label).toHaveText('Closed')
    await label.evaluate((element) => {
      element.textContent = 'Closed for cleaning and repairs until further'
    })
    await expect(label).toHaveCSS('text-overflow', 'ellipsis')
    const box = await boxOf(label)
    const band = await boxOf(label.locator('..'))
    expect(box.x).toBeGreaterThanOrEqual(band.x)
    expect(box.right).toBeLessThanOrEqual(band.right)
    expect(
      await label.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      ),
    ).toBe(true)
  })

  test('Overlaps keeps a distance from the buttons at every width', async ({
    page,
    playgroundUrl,
  }) => {
    await open(
      page,
      playgroundUrl,
      [
        ['Talk', '2027-06-07T09:00', '2027-06-07T14:00', 'A'],
        ['Tour', '2027-06-07T10:00', '2027-06-07T15:00', 'A'],
      ],
      { view: 'timeline', select: '' },
    )
    for (const width of [1280, 1000, 800, 640, 480, 375]) {
      await page.setViewportSize({ width, height: 800 })
      for (const focused of [false, true]) {
        const event = block(page, 'Talk')
        if (focused) await event.locator('..').focus()
        else await event.locator('..').blur()
        const overlaps = await boxOf(event.locator('[data-part="overlaps"]'))
        const frame = await boxOf(event)
        if (!focused && overlaps.x >= frame.right) continue
        if (overlaps.width <= 1) continue
        for (const button of await event.locator('button').all()) {
          const box = await boxOf(button)
          if (box.width <= 1) continue
          const apart = Math.max(
            overlaps.x - box.right,
            box.x - overlaps.right,
            overlaps.y - box.bottom,
            box.y - overlaps.bottom,
          )
          expect(
            apart,
            `${String(width)}, ${String(focused)}`,
          ).toBeGreaterThanOrEqual(3.5)
        }
      }
    }
  })

  test('an event color tints the event and its edge in all four views', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, [
      ['Talk', '2027-06-07T09:00', '2027-06-07T12:00', 'A'],
      ['Tour', '2027-06-07T10:00', '2027-06-07T12:00', 'B'],
    ])
    for (const name of ['rows', 'timeline', 'days', 'agenda']) {
      await page.getByRole('button', { name, exact: true }).click()
      const looks = () =>
        page
          .locator(
            '[data-event-id] > [data-part="event"], [data-part="item"][data-event-id]',
          )
          .evaluateAll((all) =>
            all.map((element) => {
              const { backgroundColor, borderInlineStartColor, color } =
                getComputedStyle(element)
              return { backgroundColor, borderInlineStartColor, color }
            }),
          )
      const before = await looks()
      expect(before, name).toHaveLength(2)
      expect(before[0], name).toEqual(before[1])
      // On the element that has what `eventAttrs` returns.
      const style = await page.addStyleTag({
        content: `[data-room='B'] { --ghost-scheduler-event-color: #b91c1c }`,
      })
      const [talk, tour] = await looks()
      expect(talk, name).toEqual(before[0])
      expect(tour?.backgroundColor, name).not.toBe(talk?.backgroundColor)
      expect(tour?.borderInlineStartColor, name).not.toBe(
        talk?.borderInlineStartColor,
      )
      expect(tour?.color, name).toBe(talk?.color)
      await style.evaluate((element: Node) => {
        element.parentNode?.removeChild(element)
      })
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`text is readable and the edge is clear with 200 colors in ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(
        page,
        playgroundUrl,
        Array.from({ length: 40 }, (_, at) => [
          `Event ${String(at)}`,
          '2027-06-07T09:00',
          '2027-06-07T12:00',
          `Room ${String(at)}`,
        ]),
        { mode },
      )
      for (const theme of ['default', 'calm', 'vibrant', 'mono']) {
        await page.evaluate((name) => {
          document.body.dataset['ghostTheme'] = name
        }, theme)
        for (let batch = 0; batch < 5; batch += 1) {
          // The same colors each time: every hue, from black to white.
          await page
            .locator('[data-event-id] > [data-part="event"]')
            .evaluateAll((all, first) => {
              for (const [at, element] of all.entries()) {
                const index = first * all.length + at
                const color = `hsl(${String((index * 137.5) % 360)} ${String((index * 7) % 101)}% ${String((index * 13) % 101)}%)`
                ;(element as HTMLElement).style.setProperty(
                  '--ghost-scheduler-event-color',
                  color,
                )
              }
            }, batch)
          const found = await contrasts(
            page.locator('[data-event-id] > [data-part="event"]'),
          )
          expect(found.length).toBeGreaterThan(5)
          for (const { text, edge } of found) {
            expect(text, theme).toBeGreaterThanOrEqual(4.5)
            expect(edge, theme).toBeGreaterThanOrEqual(3)
          }
        }
      }
    })
  }

  test('the grip at the end of an event shows on hover and with the focus', async ({
    page,
    playgroundUrl,
  }) => {
    await open(
      page,
      playgroundUrl,
      [
        ['Tour', '2027-06-07T09:00', '2027-06-07T11:00', 'Room A'],
        ['Lesson', '2027-06-07T09:00', '2027-06-07T11:00', 'Mei'],
      ],
      { resizable: '1' },
    )
    const grip = (id: string) =>
      page
        .locator(`[data-event-id="${id}"] [data-part="end-edge"]`)
        .evaluate((element) => getComputedStyle(element, '::after').opacity)
    expect(await grip('Tour')).toBe('0')
    await page.locator('[data-event-id="Tour"]').hover()
    await expect.poll(() => grip('Tour')).toBe('1')
    expect(await grip('Lesson')).toBe('0')
    await page.locator('[data-event-id="Lesson"]').click()
    await page.keyboard.press('Escape')
    await page.mouse.move(0, 0)
    await expect.poll(() => grip('Tour')).toBe('0')
    await expect(page.locator('[data-event-id="Lesson"]')).toBeFocused()
    await expect.poll(() => grip('Lesson')).toBe('1')
  })

  test('the times of a place are whole, in view and over the dragged event', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 760, height: 600 })
    await open(page, playgroundUrl, [
      ['Design review', '2027-06-07T09:00', '2027-06-07T10:30', 'Room A'],
      ['Tour', '2027-06-07T13:00', '2027-06-07T14:00', 'Room B'],
      ['Lesson', '2027-06-07T08:00', '2027-06-07T09:00', 'Mei'],
      ['Call', '2027-06-07T08:00', '2027-06-07T09:00', 'Tom'],
      ['Repair', '2027-06-07T08:00', '2027-06-07T09:00', 'Ana'],
      ['Trip', '2027-06-07T10:15', '2027-06-08T12:00', 'Van'],
      ['Loan', '2027-06-07T17:15', '2027-06-08T12:00', 'Projector'],
    ])
    const tour = page.locator('[data-event-id="Tour"]')
    const from = await boxOf(tour)
    const timeline = page.locator('[data-part="timeline"]')
    // A view that doesn't grow with the lane that the place needs.
    await timeline.evaluate((element) => {
      element.style.blockSize = getComputedStyle(element).blockSize
    })
    const view = await boxOf(timeline)
    const x = from.x + from.width / 2
    await page.mouse.move(x, from.y + from.height / 2)
    await page.mouse.down()
    await page.mouse.move(x - 20, from.y + from.height / 2, { steps: 2 })
    const text = page.locator('[data-part="drop-place"] > span')
    for (const room of ['Room A', 'Room B', 'Tom', 'Van']) {
      const row = await boxOf(
        page.locator('[data-part="resource-row"]', { hasText: room }),
      )
      for (const y of [row.y + 8, row.bottom - 8]) {
        await page.mouse.move(x - 60, Math.min(y, view.bottom - 8), {
          steps: 2,
        })
        await expect(text).toBeVisible()
        expect((await boxOf(text)).y, room).toBeGreaterThanOrEqual(view.y)
        // The view scrolls by itself while the pointer is at its end.
        await expect
          .poll(async () => (await boxOf(text)).bottom)
          .toBeLessThanOrEqual(view.bottom)
        // Nothing covers a corner of it. It takes no clicks by itself.
        expect(
          await text.evaluate((element) => {
            element.style.pointerEvents = 'auto'
            const { left, right, top, bottom } = element.getBoundingClientRect()
            const isOnTop = [left + 2, right - 2].every((at) =>
              [top + 2, bottom - 2].every(
                (to) => document.elementFromPoint(at, to) === element,
              ),
            )
            element.style.pointerEvents = ''
            return isOnTop
          }),
          room,
        ).toBe(true)
      }
    }
    await page.keyboard.press('Escape')
    await page.mouse.up()
  })

  test('in a bar the title is stronger than the time after it', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, [
      ['Talk', '2027-06-07T09:00', '2027-06-07T14:00', 'A'],
    ])
    const weights = await page
      .locator('[data-part="event-cell"] > * > [data-part="title"] > span')
      .evaluateAll((all) =>
        all.map((element) => Number(getComputedStyle(element).fontWeight)),
      )
    expect(weights).toHaveLength(2)
    expect(weights[0]).toBeGreaterThan(weights[1] ?? NaN)
  })
})
