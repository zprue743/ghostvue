import type { Locator, Page } from '@playwright/test'

import { waitForAnimationsToSettle } from '../support/animations'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'
import {
  expectQuietButton,
  expectQuietButtonDefers,
} from '../support/recipe-buttons'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * Evidence for the opt-in scheduler recipe
 * (docs/components/scheduler-spec.md#scheduler-recipe-evidence). The fixture
 * page (apps/playground/scheduler-recipe.html) renders the team-calendar day
 * or the clock-change week on a `.ghost-theme` body with
 * `@ghostvue/themes/recipes/scheduler.css` and no consumer CSS. The team day
 * has a selected event, clipped events at both ends, a 15-minute event, the
 * selected interval and the now marker; `prepareStates` makes Lunch pending
 * and Workshop rejected through the editor, and `holdPreview` drags Standup
 * without releasing it.
 */

type Density = 'compact' | 'comfortable' | 'spacious'
type Mode = 'light' | 'dark'
type Fixture = 'team' | 'clock' | 'print-day' | 'print-week' | 'lanes'

interface Host {
  fixture?: Fixture
  theme?: 'default' | 'calm' | 'vibrant' | 'mono'
  density?: Density
  mode?: Mode
  dir?: 'rtl'
  view?: 'agenda' | 'days' | 'timeline'
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<Locator> {
  const url = new URL('/scheduler-recipe.html', playgroundUrl)
  for (const key of [
    'fixture',
    'theme',
    'density',
    'mode',
    'dir',
    'view',
  ] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  await page.goto(url.href)
  const root = page.locator('[data-ghost-scheduler]').first()
  await expect(root).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return root
}

const row = (root: Locator, id: string) =>
  root.locator(`[data-part="row"][data-event-id="${id}"]`)
const item = (root: Locator, id: string) =>
  root.locator(`[data-part="item"][data-event-id="${id}"]`)
const timelineOf = (root: Locator) => root.locator('[data-part="timeline"]')
const editor = (page: Page) => page.getByRole('dialog')

/*
 * Day columns with an event over midnight. Its text names the second date, so
 * it is longer than its block, which ends with the day: the later `start` is,
 * the shorter it is. The page does not scroll.
 */
const longTime = (start = '18:15') =>
  `/scheduler-days.html?${new URLSearchParams({
    from: '2027-06-07',
    to: '2027-06-12',
    hour: '20',
    events: JSON.stringify([
      ['Firing', `2027-06-08T${start}`, '2027-06-09T07:00'],
    ]),
  }).toString()}`

/** The hour size in pixels, measured the way the component's probe does. */
async function hourSize(root: Locator): Promise<number> {
  return timelineOf(root).evaluate((element) => {
    const probe = document.createElement('div')
    probe.style.cssText =
      'position:absolute;inline-size:0;block-size:var(--ghost-scheduler-hour-size)'
    element.append(probe)
    const size = probe.getBoundingClientRect().height
    probe.remove()
    return size
  })
}

/** Moves an event through the editor; `close` dismisses it while pending. */
async function reschedule(
  page: Page,
  root: Locator,
  id: string,
  time: string,
): Promise<void> {
  await row(root, id).focus()
  await page.keyboard.press('Enter')
  const time_ = editor(page).getByLabel('Start time')
  await expect(time_).toBeVisible()
  await time_.fill(time)
  await time_.press('Enter')
  await expect(
    editor(page).locator('[data-scheduler-part="cancel"]'),
  ).toHaveText('Close')
  await page.keyboard.press('Escape')
  await expect(editor(page)).toHaveCount(0)
}

/** Lunch never answers (pending); Workshop's late answer is a rejection. */
async function prepareStates(page: Page, root: Locator): Promise<void> {
  await reschedule(page, root, 'lunch', '12:30 PM')
  await expect(row(root, 'lunch')).toHaveAttribute('data-pending', '')
  await reschedule(page, root, 'workshop', '9:00 AM')
  await expect(row(root, 'workshop')).toHaveAttribute(
    'data-reschedule-error',
    '',
  )
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  })
}

/** Presses Standup (15 minutes) and drags it one hour later without releasing. */
async function holdPreview(page: Page, root: Locator): Promise<void> {
  const standup = row(root, 'standup')
  const box = await standup.boundingBox()
  if (!box) throw new Error('Standup is not rendered')
  const hour = await hourSize(root)
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + hour, { steps: 6 })
  await expect(standup).toHaveAttribute('data-state', 'previewing')
}

async function releasePreview(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await page.mouse.up()
}

/** WCAG contrast of two CSS colors, normalized through a canvas. */
async function contrastOf(
  page: Page,
  foreground: string,
  background: string,
): Promise<number> {
  return page.evaluate(
    ([fgColor, bgColor]) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('No 2D canvas context')
      const rgb = (color: string): number[] => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        return [...context.getImageData(0, 0, 1, 1).data]
      }
      const luminance = ([r = 0, g = 0, b = 0]: number[]): number => {
        const channel = (value: number) => {
          const c = value / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        }
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
      }
      // Fills are opaque mixes; a translucent one is composited on white.
      const bg = rgb(bgColor)
      const fgRaw = rgb(fgColor)
      const alpha = (fgRaw[3] ?? 255) / 255
      const fg = fgRaw
        .slice(0, 3)
        .map((value, index) => value * alpha + (bg[index] ?? 0) * (1 - alpha))
      const a = luminance(fg)
      const b = luminance(bg)
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    },
    [foreground, background] as const,
  )
}

/** Whether the element itself receives a hit at its center (not covered or clipped). */
async function hitAtCenter(target: Locator): Promise<boolean> {
  await target.scrollIntoViewIfNeeded()
  return target.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const hit = document.elementFromPoint(
      box.x + box.width / 2,
      box.y + box.height / 2,
    )
    return hit !== null && element.contains(hit)
  })
}

const css = (target: Locator, property: string, pseudo?: string) =>
  target.evaluate(
    (element, [name, pseudoElement]) =>
      getComputedStyle(element, pseudoElement ?? null).getPropertyValue(name),
    [property, pseudo] as const,
  )

test.describe('Scheduler recipe @component:GhostScheduler', () => {
  test('styles the scheduler from the recipe alone and never declares the gutter', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl)
    expect(await css(root, '--ghost-scheduler-gutter')).toBe('')
    // Comfortable default: 48 px per hour, the component's page-key default.
    expect(await hourSize(root)).toBe(48)
    const timeline = timelineOf(root)
    await expect(timeline).toHaveCSS('overflow-y', 'auto')
    await expect(row(root, 'review')).toHaveCSS('position', 'absolute')
    // Workshop is two hours; Design review is 30 minutes.
    expect((await row(root, 'workshop').boundingBox())?.height).toBe(96)
    expect((await row(root, 'review').boundingBox())?.height).toBe(24)
    // The hour labels fill the 6.5rem gutter at the inline start.
    const hour = root.locator('[data-part="hour"]').first()
    await expect(hour).toHaveCSS('width', '104px')
    // Overlapping Workshop and Standup share the event column in two lanes.
    const workshop = await row(root, 'workshop').boundingBox()
    const standup = await row(root, 'standup').boundingBox()
    expect(workshop && standup).toBeTruthy()
    expect((standup?.x ?? 0) - (workshop?.x ?? 0)).toBeCloseTo(
      workshop?.width ?? 0,
      0,
    )
    const noHorizontalScroll = await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    )
    expect(noHorizontalScroll).toBe(true)
  })

  test('density changes the hour size, and PageDown moves by one visible timeline height at every density', async ({
    page,
    playgroundUrl,
  }) => {
    const sizes: Record<Density, number> = {
      compact: 0,
      comfortable: 0,
      spacious: 0,
    }
    const landed: Record<Density, string> = {
      compact: '',
      comfortable: '',
      spacious: '',
    }
    for (const density of Object.keys(sizes) as Density[]) {
      const root = await openRecipe(page, playgroundUrl, {
        fixture: 'print-day',
        density,
      })
      sizes[density] = await hourSize(root)
      // The axis is range minutes × hour size / 60 (14 hours).
      const axis = await root.locator('[data-part="axis"]').boundingBox()
      expect(axis?.height).toBeCloseTo(14 * sizes[density], 0)

      // The expected row: the first later one starting at least one visible
      // timeline height of elapsed time after Workshop starts.
      const expected = await timelineOf(root).evaluate((element, hour) => {
        const visible = (element.clientHeight / hour) * 60
        const rows = [
          ...element.querySelectorAll<HTMLElement>(
            ':scope > [data-part="row"][data-event-id]',
          ),
        ].map((entry) => ({
          id: entry.dataset['eventId'] ?? '',
          offset: Number(
            entry.style.getPropertyValue('--ghost-scheduler-offset'),
          ),
        }))
        const from = rows.find((entry) => entry.id === 'workshop')
        if (!from) return ''
        return (
          rows.find((entry) => entry.offset >= from.offset + visible)?.id ??
          rows.at(-1)?.id ??
          ''
        )
      }, sizes[density])
      await row(root, 'workshop').focus()
      await page.keyboard.press('PageDown')
      await expect(row(root, expected), density).toBeFocused()
      landed[density] = expected
    }
    expect(sizes.compact).toBeLessThan(sizes.comfortable)
    expect(sizes.comfortable).toBeLessThan(sizes.spacious)
    expect(sizes.comfortable).toBe(48)
    // A smaller hour shows more time, so PageDown lands later.
    expect(new Set(Object.values(landed)).size).toBe(3)
  })

  test('a drag works with the recipe alone: the hour size resolves and one request is made on release', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl)
    const review = row(root, 'review')
    const box = await review.boundingBox()
    if (!box) throw new Error('Design review is not rendered')
    const hour = await hourSize(root)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      box.x + box.width / 2,
      box.y + box.height / 2 + hour,
      { steps: 6 },
    )
    await expect(review).toHaveAttribute('data-state', 'previewing')
    await expect(review.locator('[data-part="time"]')).toContainText(
      '12:00 PM to 12:30 PM',
    )
    await page.mouse.up()
    await expect(review).not.toHaveAttribute('data-state', 'previewing')
    await expect(review.locator('[data-part="time"]')).toContainText(
      '12:00 PM to 12:30 PM, 30 minutes',
    )
    const moved = await review.boundingBox()
    expect((moved?.y ?? 0) - box.y).toBeCloseTo(hour, 0)
  })

  test('a single-class consumer rule overrides recipe declarations, the hour size and the gutter', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl)
    await expect(root).toHaveCSS('font-size', '13px')
    await page.addStyleTag({
      content:
        '.recipe-schedule { font-size: 20px; --ghost-scheduler-hour-size: 60px; --ghost-scheduler-gutter: 8rem; }',
    })
    await expect(root).toHaveCSS('font-size', '20px')
    expect(await hourSize(root)).toBe(60)
    expect((await row(root, 'workshop').boundingBox())?.height).toBe(120)
    await expect(root.locator('[data-part="hour"]').first()).toHaveCSS(
      'width',
      '128px',
    )
  })

  test('states: selected, pending, rejected, clipped, previewing and a focused short event each have a non-color cue', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl)
    await prepareStates(page, root)
    const event = (id: string) =>
      row(root, id).locator(':scope > [data-part="event"]')
    await expect(event('review')).toHaveCSS('border-top-width', '2px')
    await expect(event('lunch')).toHaveCSS('border-top-style', 'dashed')
    await expect(
      row(root, 'lunch').locator('[data-part="event-status"]'),
    ).toHaveCSS('font-style', 'italic')
    await expect(
      row(root, 'workshop').locator('[data-part="event-status"]'),
    ).toHaveText('Room 4 is booked then.')
    await expect(event('early')).toHaveCSS('border-top-style', 'dashed')
    await expect(event('call')).toHaveCSS('border-bottom-style', 'dashed')
    await expect(root.locator('[data-part="hour"][data-repeated]')).toHaveCount(
      0,
    )

    // A 15-minute event hides its title and details until it has focus.
    const standup = row(root, 'standup')
    const details = standup.locator('[data-part="event-details"]')
    expect((await details.boundingBox())?.width).toBe(1)
    await standup.focus()
    await expect(event('standup')).toHaveCSS('outline-style', 'solid')
    expect((await details.boundingBox())?.height ?? 0).toBeGreaterThan(20)
    const title = standup.locator('[data-part="title"]')
    expect((await title.boundingBox())?.height ?? 0).toBeGreaterThan(10)
    // The panel and the label sit outside the block, below and above it.
    const block = await event('standup').boundingBox()
    expect((await details.boundingBox())?.y ?? 0).toBeGreaterThanOrEqual(
      (block?.y ?? 0) + (block?.height ?? 0) - 1,
    )
    expect(
      ((await title.boundingBox())?.y ?? 0) +
        ((await title.boundingBox())?.height ?? 0),
    ).toBeLessThanOrEqual((block?.y ?? 0) + 1)

    // Stacking: pending and rejected over neighbors, focus over those, the
    // dragged row on top.
    expect(await css(row(root, 'lunch'), 'z-index')).toBe('1')
    expect(await css(row(root, 'workshop'), 'z-index')).toBe('1')
    expect(await css(standup, 'z-index')).toBe('2')
    await holdPreview(page, root)
    expect(await css(standup, 'z-index')).toBe('3')
    await expect(event('standup')).not.toHaveCSS('box-shadow', 'none')
    await releasePreview(page)
  })

  test('narrow lane: a tall event whose details wrap past its end shows its buttons while the row has focus', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const root = await openRecipe(page, playgroundUrl)
    await prepareStates(page, root)
    const workshop = row(root, 'workshop')
    const block = workshop.locator(':scope > [data-part="event"]')
    const details = workshop.locator('[data-part="event-details"]')
    // Workshop is taller than the short-event cutoff, but its lane is so
    // narrow that the reason, time and buttons need more than its length.
    expect((await workshop.boundingBox())?.height).toBe(96)
    const length = (await block.boundingBox())?.height
    const end = async () => {
      const box = await block.boundingBox()
      return (box?.y ?? 0) + (box?.height ?? 0)
    }
    const detailsEnd = async () => {
      const box = await details.boundingBox()
      return (box?.y ?? 0) + (box?.height ?? 0)
    }
    expect(await detailsEnd()).toBeLessThanOrEqual(await end())

    await workshop.focus()
    expect(await detailsEnd()).toBeGreaterThan(await end())
    await expect(block).toHaveCSS('overflow-y', 'visible')
    // The block keeps its true length; the details run past it.
    expect((await block.boundingBox())?.height).toBe(length)
    const buttons = workshop.getByRole('button')
    await expect(buttons).toHaveCount(2)
    for (const button of await buttons.all()) {
      await expect(button).toBeVisible()
      expect(await hitAtCenter(button)).toBe(true)
    }
    // Reached without scrolling the clipped block's own content.
    expect(await block.evaluate((element) => element.scrollTop)).toBe(0)
    await workshop.getByRole('button', { name: 'Reschedule Workshop' }).click()
    await expect(editor(page)).toBeVisible()
    await page.keyboard.press('Escape')
  })

  for (const dir of [undefined, 'rtl'] as const) {
    test(
      `narrow compact lane: an event shows its whole time without focus (${dir ?? 'ltr'})`,
      { tag: '@cross-browser' },
      async ({ page, playgroundUrl }) => {
        await page.setViewportSize({ width: 390, height: 900 })
        const root = await openRecipe(page, playgroundUrl, {
          density: 'compact',
          ...(dir ? { dir } : {}),
        })
        const workshop = row(root, 'workshop')
        // Three lines, which end in the block's padding.
        const time = workshop.locator('[data-part="time"] > span').first()
        await expect(time).toHaveText('8:30 AM to 10:30 AM, 2 hours')
        const { lastLine, own, details, block } = await time.evaluate(
          (element) => {
            const text = document.createRange()
            text.selectNodeContents(element)
            const end = (box: Element | null) =>
              box?.getBoundingClientRect().bottom ?? 0
            const line = [...text.getClientRects()].at(-1)
            return {
              lastLine: { end: line?.bottom ?? 0, size: line?.height ?? 0 },
              own: end(element),
              details: end(element.closest('[data-part="event-details"]')),
              block: end(element.closest('[data-part="event"]')),
            }
          },
        )
        expect(lastLine.size).toBeGreaterThan(0)
        expect(lastLine.end).toBeLessThanOrEqual(details)
        expect(lastLine.end).toBeLessThanOrEqual(block)
        // WebKit ends the box with the column, above the padding: past the
        // letters, but not past the tail of a "g".
        expect(own).toBeGreaterThan(lastLine.end - lastLine.size * 0.2)
      },
    )
  }

  const example = (id: string) => `/examples.html?id=scheduler/${id}`
  for (const { name, path, event, inline, shown } of [
    {
      name: 'all-day-events',
      path: example('all-day-events'),
      event: 'workshop',
      inline: 1100,
      shown: true,
    },
    {
      name: 'over midnight',
      path: longTime(),
      event: 'Firing',
      inline: 1100,
      shown: true,
    },
    // One line of text would be left above the button, so the text wins.
    {
      name: 'over midnight, shorter',
      path: longTime('19:15'),
      event: 'Firing',
      inline: 1100,
      shown: false,
    },
    {
      name: 'rooms',
      path: example('rooms'),
      event: 'workshop',
      inline: 320,
      shown: false,
    },
    // A lane under 7.5rem has buttons with focus only.
    {
      name: 'new-appointment',
      path: example('new-appointment'),
      event: 'wheel',
      inline: 320,
      shown: false,
    },
  ]) {
    test(
      `a long time ends after a whole line and leaves room for a button (${name})`,
      { tag: '@cross-browser' },
      async ({ page, playgroundUrl }) => {
        await page.setViewportSize({ width: inline, height: 1200 })
        await page.goto(new URL(path, playgroundUrl).href)
        const shownRow = row(page.locator('[data-ghost-scheduler]'), event)
        await expect(shownRow).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        const time = shownRow.locator('[data-part="time"] > span').first()
        const button = shownRow.getByRole('button', { name: 'Reschedule' })
        const { fits, lines } = await time.evaluate((element) => {
          const box = element.getBoundingClientRect()
          const block = element.closest('[data-part="event"]')
          const line = Number.parseFloat(getComputedStyle(element).lineHeight)
          return {
            lines: box.height / line,
            fits:
              box.bottom <= (block?.getBoundingClientRect().bottom ?? 0) + 0.5,
          }
        })
        expect(fits).toBe(true)
        expect(lines).toBeGreaterThan(1.9)
        expect(Math.abs(lines - Math.round(lines))).toBeLessThan(0.05)
        expect(await hitAtCenter(button)).toBe(shown)

        // Focus shows all of the text and the button.
        await shownRow.focus()
        await expect
          .poll(() =>
            time.evaluate(
              (element) => element.scrollHeight <= element.clientHeight + 1,
            ),
          )
          .toBe(true)
        expect(await hitAtCenter(button)).toBe(true)
      },
    )
  }

  test(
    'a pointer that rests on a button does not hold back a long time for longer',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 1100, height: 1200 })
      await page.goto(new URL(longTime(), playgroundUrl).href)
      const event = row(page.locator('[data-ghost-scheduler]'), 'Firing')
      await expect(event).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      const time = event.locator('[data-part="time"] > span').first()
      const height = () =>
        time.evaluate((element) => element.getBoundingClientRect().height)
      const all = await time.evaluate((element) => element.scrollHeight)
      const button = event.getByRole('button', { name: 'Reschedule' })
      const rest = await height()
      expect(rest).toBeLessThan(all - 1)

      // Focus from the keyboard shows all of it under a resting pointer.
      await button.hover()
      await page.keyboard.press('Tab')
      await event.focus()
      await expect.poll(height).toBeGreaterThan(all - 1)
      await event.evaluate((element: HTMLElement) => {
        element.blur()
      })
      await page.mouse.move(0, 0)
      await expect.poll(height).toBe(rest)

      // A press waits, and the length follows as soon as the pointer leaves.
      await button.hover()
      await page.mouse.down()
      expect(await height()).toBe(rest)
      await page.mouse.move(0, 0)
      await expect.poll(height).toBeGreaterThan(all - 1)
      await page.mouse.up()
    },
  )

  for (const { hasTouch, name } of [
    { hasTouch: false, name: 'mouse' },
    { hasTouch: true, name: 'touch' },
  ]) {
    test.describe(name, () => {
      test.use({ hasTouch, viewport: { width: 1100, height: 1200 } })

      for (const first of ['nothing', 'the event', 'another button']) {
        test(
          `a button under a long time opens the editor each time (${name}, after a press on ${first})`,
          { tag: '@cross-browser' },
          async ({ page, playgroundUrl }) => {
            await page.goto(new URL(longTime(), playgroundUrl).href)
            const event = row(page.locator('[data-ghost-scheduler]'), 'Firing')
            await expect(event).toBeVisible()
            await page.evaluate(() => document.fonts.ready)
            const isCut = await event
              .locator('[data-part="time"] > span')
              .first()
              .evaluate(
                (element) => element.scrollHeight > element.clientHeight,
              )
            expect(isCut).toBe(true)
            // A real press: a locator would wait for the button to stand still.
            const press = async (target: Locator) => {
              const box = await target.boundingBox()
              if (!box) throw new Error('Nothing to press')
              const x = box.x + box.width / 2
              const y = box.y + Math.min(8, box.height / 2)
              if (hasTouch) return page.touchscreen.tap(x, y)
              await page.mouse.move(x, y)
              await page.mouse.down()
              await page.mouse.up()
            }
            if (first !== 'nothing') {
              if (first === 'another button') {
                await press(page.getByRole('button', { name: 'days' }))
              }
              await press(event.locator('[data-part="title"]').first())
              await expect(event).toBeFocused()
            }
            const button = event.getByRole('button', { name: 'Reschedule' })
            for (let time = 0; time < 2; time += 1) {
              await press(button)
              await expect(editor(page)).toBeVisible()
              await page.keyboard.press('Escape')
              await expect(editor(page)).toBeHidden()
            }
          },
        )
      }
    })
  }

  test(
    'a button that shows in a narrow lane has the padding of its block below it',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const root = await openRecipe(page, playgroundUrl, {
        density: 'compact',
        fixture: 'lanes',
      })
      // Every length, because a button that is only just too long shows in the
      // padding at a few of them.
      const { gaps, padding } = await root.evaluate((element: HTMLElement) => {
        const block = element.querySelector('[data-part="event"]')
        const details = block?.querySelector('[data-part="event-details"]')
        if (!block || !details) throw new Error('No event block')
        const gaps: number[] = []
        for (const inline of [380, 420, 680]) {
          element.style.inlineSize = `${String(inline)}px`
          for (let hour = 70; hour < 145; hour += 1) {
            element.style.setProperty(
              '--ghost-scheduler-hour-size',
              `${String(hour)}px`,
            )
            const clip = details.getBoundingClientRect()
            const end = block.getBoundingClientRect().bottom
            for (const button of details.querySelectorAll('button')) {
              const at = button.getBoundingClientRect()
              const shown =
                getComputedStyle(button).clipPath === 'none' &&
                at.left < clip.right &&
                at.right > clip.left &&
                at.top < clip.bottom
              if (shown) gaps.push(end - at.bottom)
            }
          }
        }
        const style = getComputedStyle(block)
        return {
          gaps,
          padding:
            Number.parseFloat(style.paddingBlockEnd) +
            Number.parseFloat(style.borderBlockEndWidth),
        }
      })
      expect(gaps.length).toBeGreaterThan(10)
      expect(padding).toBeGreaterThan(2)
      // Half a pixel for the rounding of Firefox.
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(padding - 0.5)
    },
  )

  for (const { hasTouch, name } of [
    { hasTouch: false, name: 'fine' },
    { hasTouch: true, name: 'coarse' },
  ]) {
    test.describe(`${name} pointer`, () => {
      test.use({ hasTouch, viewport: { width: 1280, height: 900 } })

      for (const view of ['timeline', 'days', 'rejected'] as const) {
        test(
          `no button is cut by its block, at any length and lane width (${view}, ${name} pointer)`,
          { tag: '@cross-browser' },
          async ({ page, playgroundUrl }) => {
            const root = await openRecipe(
              page,
              playgroundUrl,
              view === 'rejected' ? {} : { fixture: 'lanes', view },
            )
            // Workshop then shows its reason, before the time and buttons.
            if (view === 'rejected') await prepareStates(page, root)
            // Block lengths from just above the 4.5rem cutoff, and lanes from
            // about 60 to 560 pixels. A lane is half a day column in `days`.
            const result = await root.evaluate((element) => {
              const cut: string[] = []
              let whole = 0
              let hidden = 0
              const row =
                element.querySelector('[data-reschedule-error]') ??
                element.querySelector('[data-event-id]')
              const block = row?.querySelector('[data-part="event"]')
              const details = row?.querySelector('[data-part="event-details"]')
              if (!(element instanceof HTMLElement) || !block || !details) {
                throw new Error('No event block')
              }
              for (const inline of [340, 680, 900, 1200]) {
                element.style.inlineSize = `${String(inline)}px`
                for (const hour of [60, 68, 84, 100, 160]) {
                  element.style.setProperty(
                    '--ghost-scheduler-hour-size',
                    `${String(hour)}px`,
                  )
                  const clip = details.getBoundingClientRect()
                  const box = block.getBoundingClientRect()
                  for (const button of details.querySelectorAll('button')) {
                    const at = button.getBoundingClientRect()
                    const outside =
                      getComputedStyle(button).clipPath !== 'none' ||
                      at.left >= clip.right ||
                      at.right <= clip.left ||
                      at.top >= clip.bottom
                    // Half a pixel for the rounding of Firefox.
                    const inside =
                      at.top >= box.top - 0.5 &&
                      at.bottom <= Math.min(box.bottom, clip.bottom) + 0.5 &&
                      at.left >= box.left - 0.5 &&
                      at.right <= Math.min(box.right, clip.right) + 0.5
                    if (outside) hidden += 1
                    else if (inside) whole += 1
                    else {
                      cut.push(
                        `${String(button.dataset['part'])} in ${String(box.width)} by ${String(box.height)}`,
                      )
                    }
                  }
                }
              }
              return { cut, whole, hidden }
            })
            expect(result.cut).toEqual([])
            // The sizes above reach both sides, or this proves nothing.
            expect(result.whole).toBeGreaterThan(2)
            expect(result.hidden).toBeGreaterThan(2)
          },
        )
      }

      for (const state of ['plain', 'rejected'] as const) {
        test(
          `a press on a button that shows is a click, though it moves focus into the row (${state}, ${name} pointer)`,
          { tag: '@cross-browser' },
          async ({ page, playgroundUrl }) => {
            const root = await openRecipe(
              page,
              playgroundUrl,
              state === 'plain' ? { fixture: 'lanes' } : {},
            )
            if (state === 'rejected') await prepareStates(page, root)
            const event = row(root, state === 'plain' ? '08-1' : 'workshop')
            // Counts the clicks and keeps them from the scheduler.
            await page.evaluate(() => {
              document.addEventListener(
                'click',
                (click) => {
                  click.stopPropagation()
                  if (click.target instanceof HTMLElement) {
                    document.body.dataset['clicked'] =
                      click.target.closest<HTMLElement>('[data-part]')?.dataset[
                        'part'
                      ] ?? ''
                  }
                },
                true,
              )
            })
            let pressed = 0
            for (const [inline, hour] of [
              [600, 84],
              [800, 100],
              [1000, 100],
              [1200, 160],
            ] as const) {
              await root.evaluate(
                (element: HTMLElement, [size, length]) => {
                  element.style.inlineSize = `${String(size)}px`
                  element.style.setProperty(
                    '--ghost-scheduler-hour-size',
                    `${String(length)}px`,
                  )
                },
                [inline, hour] as const,
              )
              for (const part of ['reschedule-button', 'select-button']) {
                const at = `${part} at ${String(inline)} by ${String(hour)}`
                await page.evaluate(() => {
                  delete document.body.dataset['clicked']
                  if (document.activeElement instanceof HTMLElement) {
                    document.activeElement.blur()
                  }
                })
                await event.evaluate((element) => {
                  element.scrollIntoView({ block: 'center' })
                })
                const button = event.locator(`[data-part="${part}"]`)
                const center = await button.evaluate((element) => {
                  const box = element.getBoundingClientRect()
                  const x = box.x + box.width / 2
                  const y = box.y + box.height / 2
                  const hit = document.elementFromPoint(x, y)
                  return element.contains(hit) ? { x, y } : null
                })
                if (!center) continue
                pressed += 1
                await page.mouse.move(center.x, center.y)
                await page.mouse.down()
                await page.mouse.up()
                await expect(page.locator('body'), at).toHaveAttribute(
                  'data-clicked',
                  part,
                )
              }
            }
            expect(pressed).toBeGreaterThan(3)
          },
        )
      }

      test(`a focused row shows both buttons, whatever fits its block (${name} pointer)`, async ({
        page,
        playgroundUrl,
      }) => {
        const root = await openRecipe(page, playgroundUrl, {
          fixture: 'lanes',
          view: 'days',
        })
        for (const [inline, hour] of [
          [480, 60],
          [480, 40],
          [900, 60],
          [1200, 160],
        ] as const) {
          await root.evaluate(
            (element: HTMLElement, [size, length]) => {
              element.style.inlineSize = `${String(size)}px`
              element.style.setProperty(
                '--ghost-scheduler-hour-size',
                `${String(length)}px`,
              )
            },
            [inline, hour] as const,
          )
          const event = row(root, '08-1')
          await event.focus()
          for (const part of ['reschedule-button', 'select-button']) {
            const button = event.locator(`[data-part="${part}"]`)
            expect(
              await hitAtCenter(button),
              `${part} at ${String(inline)} by ${String(hour)}`,
            ).toBe(true)
          }
        }
      })
    })
  }

  test(
    'the reason of a rejected move shows from its first line at every block length',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      const root = await openRecipe(page, playgroundUrl)
      await prepareStates(page, root)
      const hidden = await root.evaluate((element) => {
        const event = element.querySelector('[data-reschedule-error]')
        const details = event?.querySelector('[data-part="event-details"]')
        const status = event?.querySelector('[data-part="event-status"]')
        const overlaps = event?.querySelector('[data-part="overlaps"]')
        if (
          !(element instanceof HTMLElement) ||
          !details ||
          !status ||
          !overlaps
        ) {
          throw new Error('No rejected event')
        }
        const result: string[] = []
        // A reason is as long as the application makes it.
        for (const lines of [1, 2, 4]) {
          status.textContent = 'Room 4 is booked by the facilities team. '
            .repeat(lines)
            .trim()
          for (const inline of [340, 480, 680, 960, 1200]) {
            element.style.inlineSize = `${String(inline)}px`
            for (const hour of [38, 42, 48, 60, 100]) {
              element.style.setProperty(
                '--ghost-scheduler-hour-size',
                `${String(hour)}px`,
              )
              const range = document.createRange()
              range.selectNodeContents(status)
              const first = range.getClientRects()[0]
              const text = range.getBoundingClientRect()
              const other = overlaps.getBoundingClientRect()
              const clip = details.getBoundingClientRect()
              if (
                !first ||
                first.top < clip.top - 0.5 ||
                first.bottom > clip.bottom + 0.5 ||
                first.left >= clip.right ||
                // Nothing is drawn over it.
                (other.top < Math.min(text.bottom, clip.bottom) - 0.5 &&
                  other.bottom > text.top + 0.5 &&
                  other.left < text.right - 0.5 &&
                  other.right > text.left + 0.5)
              ) {
                result.push(
                  `${String(lines)} at ${String(inline)} by ${String(hour)}`,
                )
              }
            }
          }
        }
        return result
      })
      expect(hidden).toEqual([])
    },
  )

  test(
    'a rejected event in a wide lane shows its reason, time, both buttons and overlaps without focus',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      const root = await openRecipe(page, playgroundUrl)
      await prepareStates(page, root)
      const event = row(root, 'workshop')
      await event.evaluate((element) => {
        element.scrollIntoView({ block: 'center' })
      })
      const block = await event.locator('[data-part="event"]').boundingBox()
      expect(block?.width).toBeGreaterThan(400)
      for (const part of [
        'event-status',
        'reschedule-button',
        'select-button',
        'overlaps',
      ]) {
        const box = await event.locator(`[data-part="${part}"]`).boundingBox()
        expect(
          (box?.y ?? Infinity) + (box?.height ?? 0),
          part,
        ).toBeLessThanOrEqual((block?.y ?? 0) + (block?.height ?? 0))
        expect(
          await hitAtCenter(event.locator(`[data-part="${part}"]`)),
          part,
        ).toBe(true)
      }
    },
  )

  for (const state of ['plain', 'rejected'] as const) {
    test(
      `under RTL the details start on the side of the title (${state})`,
      { tag: '@cross-browser' },
      async ({ page, playgroundUrl }) => {
        await page.setViewportSize({ width: 1280, height: 900 })
        const root = await openRecipe(page, playgroundUrl, {
          dir: 'rtl',
          ...(state === 'plain' ? { fixture: 'lanes' as const } : {}),
        })
        if (state === 'rejected') await prepareStates(page, root)
        const event = row(root, state === 'plain' ? '08-1' : 'workshop')
        await root.evaluate((element: HTMLElement) => {
          element.style.setProperty('--ghost-scheduler-hour-size', '130px')
        })
        for (const inline of [480, 700, 1200]) {
          await root.evaluate((element: HTMLElement, size) => {
            element.style.inlineSize = `${String(size)}px`
          }, inline)
          for (const focused of [false, true]) {
            if (focused) await event.focus()
            else await event.blur()
            const starts = await event.evaluate((element) =>
              [
                '[data-part="title"]',
                '[data-part="time"] > span',
                '[data-part="event-status"]',
                '[data-part="overlaps"]',
              ].flatMap((selector) => {
                const box = element.querySelector(selector)
                if (!box) return []
                const range = document.createRange()
                range.selectNodeContents(box)
                const text = range.getBoundingClientRect()
                // Lines that wrap follow their own direction inside the box.
                const start =
                  text.height < 24 ? text : box.getBoundingClientRect()
                return [[start.right, text.top]]
              }),
            )
            const [title, ...texts] = starts
            const at = `${String(inline)}, ${focused ? 'focused' : 'at rest'}`
            // Beside another text on a line of its own, or under the title.
            for (const [right, top] of texts) {
              const beside = starts.some(
                ([start = 0, line = 0]) =>
                  start > (right ?? 0) + 1 && Math.abs(line - (top ?? 0)) < 16,
              )
              if (!beside) {
                expect(
                  Math.abs((right ?? 0) - (title?.[0] ?? 0)),
                  at,
                ).toBeLessThan(2)
              }
            }
          }
        }
      },
    )
  }

  test('a printed row that kept its focus draws nothing over the reason', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    const root = await openRecipe(page, playgroundUrl)
    await prepareStates(page, root)
    const event = row(root, 'workshop')
    await page.emulateMedia({ media: 'print' })
    for (const inline of [480, 700, 1200]) {
      await root.evaluate((element: HTMLElement, size) => {
        element.style.inlineSize = `${String(size)}px`
      }, inline)
      for (const focused of [false, true]) {
        if (focused) await event.focus()
        else await event.blur()
        const boxes = await event
          .locator(
            '[data-part="time"] > span, [data-part="overlaps"], [data-part="title"]',
          )
          .evaluateAll((elements) =>
            elements.map((element) => {
              const range = document.createRange()
              range.selectNodeContents(element)
              return range.getBoundingClientRect().toJSON() as DOMRect
            }),
          )
        expect(boxes).toHaveLength(4)
        const crossing = boxes.some((one, index) =>
          boxes
            .slice(index + 1)
            .some(
              (two) =>
                one.top < two.bottom - 1 &&
                two.top < one.bottom - 1 &&
                one.left < two.right - 1 &&
                two.left < one.right - 1,
            ),
        )
        expect(crossing, `${String(inline)}, focused: ${String(focused)}`).toBe(
          false,
        )
      }
    }
  })

  test('the Reschedule dialog puts the date input and its calendar button on one row, with toned alerts', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl)
    await row(root, 'review').focus()
    await page.keyboard.press('Enter')
    const dialog = editor(page)
    await expect(dialog).toBeVisible()
    // The dialog moves while it opens, and the two boxes below are read in
    // separate frames.
    await waitForAnimationsToSettle(page, '[data-scheduler-part="editor"]')
    const input = dialog.getByRole('textbox', { name: 'Date' })
    const trigger = dialog.getByRole('button', { name: 'Choose date' })
    const inputBox = await input.boundingBox()
    const triggerBox = await trigger.boundingBox()
    if (!inputBox || !triggerBox) throw new Error('Date row is not rendered')
    expect(
      Math.abs(
        inputBox.y +
          inputBox.height / 2 -
          (triggerBox.y + triggerBox.height / 2),
      ),
    ).toBeLessThanOrEqual(1)
    expect(triggerBox.x).toBeGreaterThan(inputBox.x + inputBox.width - 1)

    const time = dialog.getByLabel('Start time')
    await time.fill('9:00 AM')
    await time.press('Tab')
    const overlaps = dialog.locator('[data-scheduler-part="draft-overlaps"]')
    await expect(overlaps).toBeVisible()
    expect(await css(overlaps, '--ghost-inline-alert-border-color')).not.toBe(
      '',
    )
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('the calendar opens above the Reschedule dialog', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl)
    await row(root, 'review').focus()
    await page.keyboard.press('Enter')
    const dialog = editor(page)
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Choose date' }).click()
    const calendar = page.locator('[role="dialog"][data-ghost-date-picker]')
    await expect(calendar).toBeVisible()
    // The open calendar makes the editor inert, and hit testing skips inert
    // content, so a click lands even on a calendar painted behind the editor.
    // Both are body children, so z-index and then document order decide.
    const painted = await calendar.evaluate((element) => {
      const under = document.querySelector('[data-scheduler-part="editor"]')
      if (!under) throw new Error('The editor is not rendered')
      return {
        siblings: element.parentElement === under.parentElement,
        sameLayer:
          getComputedStyle(element).zIndex === getComputedStyle(under).zIndex,
        after: Boolean(
          under.compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      }
    })
    expect(painted).toEqual({ siblings: true, sameLayer: true, after: true })
  })

  test('RTL keeps the hour gutter at the inline start (the right edge)', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, { dir: 'rtl' })
    const timeline = await timelineOf(root).boundingBox()
    const hour = await root.locator('[data-part="hour"]').first().boundingBox()
    const workshop = await row(root, 'workshop').boundingBox()
    if (!timeline || !hour || !workshop) throw new Error('Not rendered')
    expect(timeline.x + timeline.width - (hour.x + hour.width)).toBeLessThan(2)
    expect(workshop.x + workshop.width).toBeLessThanOrEqual(hour.x + 1)
  })

  test('RTL: agenda text and the day-start label sit at the inline start, beside the rule and the gutter', async ({
    page,
    playgroundUrl,
  }) => {
    // English text with `unicode-bidi: plaintext` would otherwise align left.
    const root = await openRecipe(page, playgroundUrl, {
      dir: 'rtl',
      view: 'agenda',
    })
    const workshop = item(root, 'workshop')
    const itemBox = await workshop.boundingBox()
    if (!itemBox) throw new Error('Not rendered')
    for (const part of ['title', 'time']) {
      const box = await workshop
        .locator(`:scope > [data-part="${part}"]`)
        .boundingBox()
      expect(
        itemBox.x + itemBox.width - ((box?.x ?? 0) + (box?.width ?? 0)),
      ).toBeLessThan(16)
    }

    const week = await openRecipe(page, playgroundUrl, {
      dir: 'rtl',
      fixture: 'clock',
    })
    for (const label of await week.locator('[data-part="day-start"]').all()) {
      // The text's right edge meets the content edge beside the gutter.
      const gap = await label.evaluate((element) => {
        const range = document.createRange()
        range.selectNodeContents(element)
        const text = range.getBoundingClientRect()
        const box = element.getBoundingClientRect()
        const gutter = Number.parseFloat(getComputedStyle(element).paddingRight)
        return box.right - gutter - text.right
      })
      expect(Math.abs(gap)).toBeLessThan(2)
    }
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    for (const width of [1280, 390]) {
      test(`${dir} at ${String(width)}px: a short event's panel opens at its own block when there is room and stays inside the timeline`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        const root = await openRecipe(
          page,
          playgroundUrl,
          dir === 'rtl' ? { dir } : {},
        )
        const standup = row(root, 'standup')
        await standup.focus()
        const details = standup.locator('[data-part="event-details"]')
        const panel = await details.boundingBox()
        const block = await standup
          .locator(':scope > [data-part="event"]')
          .boundingBox()
        const timeline = await timelineOf(root).boundingBox()
        if (!panel || !block || !timeline) throw new Error('Not rendered')
        expect(panel.x).toBeGreaterThanOrEqual(timeline.x - 1)
        expect(panel.x + panel.width).toBeLessThanOrEqual(
          timeline.x + timeline.width + 1,
        )
        if (width === 1280) {
          // Standup is in the second lane, wide enough for the panel.
          const start =
            dir === 'rtl'
              ? block.x + block.width - (panel.x + panel.width)
              : panel.x - block.x
          // The panel starts at the block, inside its thick inline-start
          // border (the event is the panel's containing block).
          expect(start).toBeGreaterThanOrEqual(-1)
          expect(start).toBeLessThan(8)
        }
      })
    }
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`${dir} at 390px: the clock-change label is one line, clipped to the event column`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 900 })
      const week = await openRecipe(page, playgroundUrl, {
        fixture: 'clock',
        ...(dir === 'rtl' ? { dir } : {}),
      })
      for (const label of await week
        .locator('[data-part="clock-change"]')
        .all()) {
        const { height, lineHeight } = await label.evaluate((element) => ({
          height: element.getBoundingClientRect().height,
          lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight),
        }))
        expect(height).toBeLessThanOrEqual(lineHeight + 1)
        // The label box ends with the lanes, before the inline-end gap.
        const box = await label.boundingBox()
        const timeline = await label
          .locator('xpath=ancestor::*[@data-part="timeline"]')
          .boundingBox()
        if (!box || !timeline) throw new Error('Not rendered')
        if (dir === 'rtl') expect(box.x).toBeGreaterThan(timeline.x + 2)
        else
          expect(box.x + box.width).toBeLessThan(
            timeline.x + timeline.width - 2,
          )
      }
    })
  }

  test('narrow agenda: no horizontal page scroll and 24 px targets; 44 px under a coarse pointer', async ({
    page,
    playgroundUrl,
    browser,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const root = await openRecipe(page, playgroundUrl, { view: 'agenda' })
    const agenda = root.locator('[data-part="agenda"]')
    await expect(agenda).toBeVisible()
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true)
    for (const button of await agenda.locator('button').all()) {
      const box = await button.boundingBox()
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(24)
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(24)
    }

    const context = await browser.newContext({
      viewport: { width: 390, height: 900 },
      hasTouch: true,
      isMobile: true,
    })
    const touch = await context.newPage()
    const touchRoot = await openRecipe(touch, playgroundUrl, { view: 'agenda' })
    for (const button of await touchRoot
      .locator('[data-part="agenda"] button')
      .all()) {
      const box = await button.boundingBox()
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    }
    await context.close()
  })

  for (const fixture of ['print-day', 'print-week'] as const) {
    test(`print: every hour and event of the ${fixture} prints, fills print and no button prints`, async ({
      page,
      playgroundUrl,
    }) => {
      const root = await openRecipe(page, playgroundUrl, { fixture })
      const timeline = timelineOf(root)
      // On screen the range is taller than the scroll region.
      expect(
        await timeline.evaluate(
          (element) => element.scrollHeight > element.clientHeight,
        ),
      ).toBe(true)
      await page.emulateMedia({ media: 'print' })
      await expect(timeline).toHaveCSS('max-height', 'none')
      await expect(timeline).toHaveCSS('overflow-y', 'visible')
      const box = await timeline.boundingBox()
      const axis = await root.locator('[data-part="axis"]').boundingBox()
      if (!box || !axis) throw new Error('Timeline is not rendered')
      expect(box.height).toBeGreaterThanOrEqual(axis.height)
      for (const entry of await timeline
        .locator(':scope > [data-part="row"][data-event-id]')
        .all()) {
        const rowBox = await entry.boundingBox()
        expect(rowBox?.y ?? 0).toBeGreaterThanOrEqual(box.y - 1)
        expect((rowBox?.y ?? 0) + (rowBox?.height ?? 0)).toBeLessThanOrEqual(
          box.y + box.height + 1,
        )
        await expect(entry.locator(':scope > [data-part="event"]')).toHaveCSS(
          'print-color-adjust',
          'exact',
        )
      }
      const hours = root.locator('[data-part="hour"]')
      expect(await hours.count()).toBeGreaterThan(10)
      const last = await hours.last().boundingBox()
      expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(
        box.y + box.height + 1,
      )
      for (const button of await root.locator('button').all()) {
        await expect(button).toBeHidden()
      }

      // With no row focused, every event's title prints as readable text,
      // including the 15-minute standups, whose title is a label above them.
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur()
        }
      })
      const standups = timeline.locator(
        ':scope > [data-part="row"][data-event-id^="standup"]',
      )
      expect(await standups.count()).toBeGreaterThan(0)
      for (const entry of await timeline
        .locator(':scope > [data-part="row"][data-event-id]')
        .all()) {
        const title = entry.locator(
          ':scope > [data-part="event"] > [data-part="title"]',
        )
        await expect(title).toHaveCSS('clip-path', 'none')
        const titleBox = await title.boundingBox()
        expect(titleBox?.width ?? 0).toBeGreaterThan(20)
        expect(titleBox?.height ?? 0).toBeGreaterThan(10)
        expect(await hitAtCenter(title)).toBe(true)
      }

      // The agenda flows in normal layout and prints every day.
      await page.emulateMedia({ media: 'screen' })
      await page.getByTestId('toggle-view').click()
      const agenda = root.locator('[data-part="agenda"]')
      await expect(agenda).toBeVisible()
      await page.emulateMedia({ media: 'print' })
      await expect(agenda).toHaveCSS('max-height', 'none')
      expect(
        await agenda.evaluate(
          (element) => element.scrollHeight <= element.clientHeight + 1,
        ),
      ).toBe(true)
      for (const button of await agenda.locator('button').all()) {
        await expect(button).toBeHidden()
      }
    })
  }

  test('axe passes on the themed timeline with every state, the agenda and the open editor', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl)
    await prepareStates(page, root)
    await row(root, 'standup').focus()
    await expectNoAxeViolations(page)
    await page.getByTestId('toggle-view').click()
    await expect(root.locator('[data-part="agenda"]')).toBeVisible()
    await expectNoAxeViolations(page)
    await item(root, 'review')
      .getByRole('button', { name: 'Reschedule Design review' })
      .click()
    await expect(editor(page)).toBeVisible()
    await editor(page).getByLabel('Start time').fill('9:00 AM')
    await editor(page).getByLabel('Start time').press('Tab')
    await expect(
      editor(page).locator('[data-scheduler-part="draft-overlaps"]'),
    ).toBeVisible()
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(editor(page)).toHaveCount(0)
  })

  test('event text meets 4.5:1 on its fill, and focus, borders and markers 3:1 on the surface, in every flagship palette and mode', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const label = `${theme} ${mode}`
        const root = await openRecipe(page, playgroundUrl, { theme, mode })
        const surface = await css(timelineOf(root), 'background-color')
        for (const id of ['workshop', 'review', 'lunch']) {
          const event = row(root, id).locator(':scope > [data-part="event"]')
          const fill = await css(event, 'background-color')
          for (const part of ['title', 'time']) {
            const text = event.locator(`[data-part="${part}"]`)
            if ((await text.boundingBox())?.width === 1) continue
            expect(
              await contrastOf(page, await css(text, 'color'), fill),
              `${label} ${id} ${part}`,
            ).toBeGreaterThanOrEqual(4.5)
          }
          expect(
            await contrastOf(
              page,
              await css(event, 'border-top-color'),
              surface,
            ),
            `${label} ${id} border`,
          ).toBeGreaterThanOrEqual(3)
        }
        expect(
          await contrastOf(
            page,
            await css(root, '--ghost-focus-ring-color'),
            surface,
          ),
          `${label} focus ring`,
        ).toBeGreaterThanOrEqual(3)
        expect(
          await contrastOf(
            page,
            await css(root.locator('[data-part="now"]'), 'border-top-color'),
            surface,
          ),
          `${label} now`,
        ).toBeGreaterThanOrEqual(3)

        const week = await openRecipe(page, playgroundUrl, {
          fixture: 'clock',
          theme,
          mode,
        })
        const weekSurface = await css(timelineOf(week), 'background-color')
        expect(
          await contrastOf(
            page,
            await css(
              week.locator('[data-part="day-start"]').first(),
              'border-top-color',
            ),
            weekSurface,
          ),
          `${label} day start`,
        ).toBeGreaterThanOrEqual(3)
        for (const change of await page
          .locator('[data-part="clock-change"]')
          .all()) {
          expect(
            await contrastOf(
              page,
              await css(change, 'border-top-color', '::before'),
              weekSurface,
            ),
            `${label} clock change`,
          ).toBeGreaterThanOrEqual(3)
        }
      }
    }
  })
})

/** Scrolls the week's timeline so the fall clock change sits mid-scroller. */
async function scrollToClockChange(root: Locator): Promise<void> {
  await timelineOf(root).evaluate((element) => {
    const change = element.querySelector('[data-part="clock-change"]')
    if (!(change instanceof HTMLElement)) return
    const offset =
      change.getBoundingClientRect().top -
      element.getBoundingClientRect().top +
      element.scrollTop
    element.scrollTop = offset - element.clientHeight / 2
  })
  await expect(root.locator('[data-part="clock-change"]')).toBeInViewport()
}

/**
 * The four references of one host: the team timeline with every state and a
 * held drag on Standup, the same day as an agenda, the open editor with an
 * overlap note, and the clock-change week beside the spring night.
 */
async function captureReferences(
  page: Page,
  playgroundUrl: string,
  host: Host,
  name: string,
): Promise<void> {
  const root = await openRecipe(page, playgroundUrl, host)
  await prepareStates(page, root)
  await page.mouse.move(0, 0)
  await holdPreview(page, root)
  await expect(root).toHaveScreenshot(`scheduler-recipe-${name}-timeline.png`)
  await releasePreview(page)

  await page.getByTestId('toggle-view').click()
  await expect(root.locator('[data-part="agenda"]')).toBeVisible()
  await page.mouse.move(0, 0)
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  })
  await expect(root).toHaveScreenshot(`scheduler-recipe-${name}-agenda.png`)

  await item(root, 'review')
    .getByRole('button', { name: 'Reschedule Design review' })
    .click()
  const dialog = editor(page)
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Start time').fill('9:00 AM')
  await dialog.getByLabel('Start time').press('Tab')
  await expect(
    dialog.locator('[data-scheduler-part="draft-overlaps"]'),
  ).toBeVisible()
  await expect(dialog).toHaveScreenshot(`scheduler-recipe-${name}-editor.png`)
  await page.keyboard.press('Escape')

  const week = await openRecipe(page, playgroundUrl, {
    ...host,
    fixture: 'clock',
  })
  await scrollToClockChange(week)
  await expect(page.locator('#app')).toHaveScreenshot(
    `scheduler-recipe-${name}-clock.png`,
  )
}

/*
 * docs/components/scheduler-spec.md#scheduler-recipe-contract: Reschedule and
 * Select repeat on every event, so the recipe paints them as neutral outline
 * buttons; the editor's Save stays the solid primary.
 */
test.describe('Scheduler recipe per-event buttons @component:GhostScheduler', () => {
  const buttons = (scope: Locator): [string, Locator][] => [
    ['reschedule', scope.locator('[data-part="reschedule-button"]')],
    ['select', scope.locator('[data-part="select-button"]')],
  ]

  test('Reschedule and Select are quiet outline buttons with readable text, hover and focus in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        // The timeline puts them on the event fill, the agenda on the surface.
        const root = await openRecipe(page, playgroundUrl, { theme, mode })
        for (const [name, target] of buttons(row(root, 'workshop'))) {
          await expectQuietButton(target, `${theme} ${mode} timeline ${name}`)
        }
        const agenda = await openRecipe(page, playgroundUrl, {
          theme,
          mode,
          view: 'agenda',
        })
        for (const [name, target] of buttons(item(agenda, 'workshop'))) {
          await expectQuietButton(target, `${theme} ${mode} agenda ${name}`)
        }
      }
    }
  })

  test('Cancel and Close in the editor are quiet beside Save in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    const cancel = editor(page).locator('[data-scheduler-part="cancel"]')
    const save = editor(page).locator('[data-scheduler-part="save"]')
    const expectQuiet = async (label: string) => {
      await expectQuietButton(cancel, label)
      expect(
        await contrastOf(
          page,
          await css(cancel, 'border-top-color'),
          await css(editor(page), 'background-color'),
        ),
        `${label} border`,
      ).toBeGreaterThanOrEqual(3)
    }
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const root = await openRecipe(page, playgroundUrl, { theme, mode })
        // Lunch never answers, so its editor stays open and offers Close.
        await row(root, 'lunch').focus()
        await page.keyboard.press('Enter')
        await expect(cancel).toHaveText('Cancel')
        await expectQuiet(`${theme} ${mode} Cancel`)
        await expect(save).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
        await editor(page).getByLabel('Start time').fill('12:30 PM')
        await save.click()
        await expect(cancel).toHaveText('Close')
        await expectQuiet(`${theme} ${mode} Close`)
      }
    }
    await expectQuietButtonDefers(
      cancel,
      "[data-scheduler-part='cancel']",
      'Close',
    )
  })

  test('a consumer rule wins over the quiet look and forced colors repaint it', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openRecipe(page, playgroundUrl, { view: 'agenda' })
    await expectQuietButtonDefers(
      item(root, 'workshop').locator('[data-part="reschedule-button"]'),
      "[data-part='reschedule-button']",
      'Reschedule',
    )
  })
})

const densities = ['compact', 'comfortable', 'spacious'] as const
const widths = [1280, 390] as const
const modes = ['light', 'dark'] as const

test.describe('Scheduler recipe visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  for (const density of densities) {
    for (const width of widths) {
      test(`${density} at ${String(width)}px matches snapshots in light and dark`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        for (const mode of modes) {
          await captureReferences(
            page,
            playgroundUrl,
            { density, mode },
            `${density}-${String(width)}-${mode}`,
          )
        }
      })
    }
  }

  for (const width of widths) {
    test(`dir="rtl" at ${String(width)}px matches snapshots`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await captureReferences(
        page,
        playgroundUrl,
        { dir: 'rtl' },
        `rtl-${String(width)}`,
      )
    })
  }

  test('forced colors matches snapshots', async ({ page, playgroundUrl }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await captureReferences(page, playgroundUrl, {}, 'forced-colors')
  })
})
