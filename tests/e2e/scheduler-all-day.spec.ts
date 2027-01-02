import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * All-day events of GhostScheduler in a browser
 * (docs/components/scheduler-spec.md#scheduler-additions-0-10-guardrails).
 * The page (apps/playground/src/SchedulerDays.vue) takes its events from the
 * address. With `open`, each all-day event has a button of the page that is
 * listed when it is pressed. The week is June 7 to 13, 2027.
 */

type AllDay = readonly [title: string, first: string, last: string]

const WEEK: readonly AllDay[] = [
  ['Office move', '2027-06-03', '2027-06-08'],
  ['Conference', '2027-06-08', '2027-06-10'],
  ['Holiday', '2027-06-09', '2027-06-09'],
  ['Inventory', '2027-06-11', '2027-06-11'],
  ['Travel', '2027-06-13', '2027-06-20'],
]

async function open(
  page: Page,
  playgroundUrl: string,
  {
    allDay = WEEK,
    ...rest
  }: { allDay?: readonly AllDay[] } & Partial<
    Record<'view' | 'dir' | 'open' | 'resources' | 'events' | 'shaded', string>
  > = {},
) {
  const url = new URL('/scheduler-days.html', playgroundUrl)
  url.searchParams.set('allDay', JSON.stringify(allDay))
  for (const [name, value] of Object.entries(rest)) {
    url.searchParams.set(name, value)
  }
  await page.goto(url.href)
  const root = page.locator('[data-ghost-scheduler]')
  await expect(root).toBeVisible()
  return root
}

const list = (root: Locator) =>
  root.getByRole('list', { name: 'All-day events' })
const banner = (root: Locator, title: string) =>
  list(root).getByRole('listitem').filter({ hasText: title })

async function box(target: Locator) {
  const value = await target.boundingBox()
  if (!value) throw new Error('Expected a box')
  return value
}

/** Each banner's distance in pixels from the sides of its columns. */
const offColumns = (root: Locator, columns: Record<string, [number, number]>) =>
  root.evaluate((element, places) => {
    const headings = Array.from(
      element.querySelectorAll('[data-part="column-heading"]'),
      (item) => item.getBoundingClientRect(),
    )
    const rtl = getComputedStyle(element).direction === 'rtl'
    return Object.fromEntries(
      Array.from(
        element.querySelectorAll('[data-part="all-day-event"]'),
        (item) => {
          const title =
            item.querySelector('[data-part="title"]')?.textContent.trim() ?? ''
          const { left, right } = item.getBoundingClientRect()
          const [first, last] = places[title] ?? [-1, -1]
          const from = headings[first]
          const to = headings[last]
          if (!from || !to) return [title, 'no column']
          const start = rtl ? from.right - right : left - from.left
          const end = rtl ? left - to.left : to.right - right
          // The end leaves the gap that events in a column leave, too.
          const fits = Math.abs(start) < 1 && end >= 0 && end < 24
          return [title, fits ? 'fits' : [start, end].join(' and ')]
        },
      ),
    )
  }, columns)

const PLACES: Record<string, [number, number]> = {
  'Office move': [0, 1],
  Conference: [1, 3],
  Holiday: [2, 2],
  Inventory: [4, 4],
  Travel: [6, 6],
}
const ALL_FIT = Object.fromEntries(
  Object.keys(PLACES).map((title) => [title, 'fits']),
)

test.describe('GhostScheduler all-day events @component:GhostScheduler', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`@cross-browser banners stand over their columns in as few lines as fit, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      const root = await open(page, playgroundUrl, { dir })
      expect(await offColumns(root, PLACES)).toEqual(ALL_FIT)
      // Three are on Tuesday or Wednesday, and the rest fits beside them.
      const line = async (title: string) =>
        Math.round((await box(banner(root, title))).y)
      const first = await line('Office move')
      const second = await line('Conference')
      expect(second).toBeGreaterThan(first)
      expect(await line('Holiday')).toBe(first)
      expect(await line('Inventory')).toBe(first)
      expect(await line('Travel')).toBe(first)
    })

    test(`@cross-browser focus on a banner out of view scrolls the head and the grid together, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 320, height: 720 })
      const root = await open(page, playgroundUrl, {
        dir,
        open: '1',
        // A band in each column, as wide as the column.
        shaded: JSON.stringify([['2027-06-07T00:00', '2027-06-14T00:00']]),
      })
      const off = () =>
        root.evaluate((element) => {
          const lefts = (part: string) =>
            Array.from(
              element.querySelectorAll(`[data-part="${part}"]`),
              (item) => item.getBoundingClientRect().left,
            )
          const bands = lefts('shaded-interval')
          return Math.max(
            ...lefts('column-heading').map((left, index) =>
              Math.round(Math.abs(left - (bands[index] ?? NaN))),
            ),
          )
        })
      const pageOverflow = () =>
        page.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement
          return scrollWidth - clientWidth
        })
      const travel = root.getByRole('button', { name: 'Travel' })
      await expect(travel).not.toBeInViewport()
      await travel.focus()
      await expect(travel).toBeInViewport({ ratio: 0.9 })
      await expect.poll(off).toBe(0)
      expect(await pageOverflow()).toBe(0)
      const left = await root
        .getByRole('grid')
        .evaluate((element) => Math.abs(element.scrollLeft))
      expect(left).toBeGreaterThan(200)
      expect(await offColumns(root, PLACES)).toEqual(ALL_FIT)

      await page.keyboard.press('Enter')
      await expect(page.getByTestId('requests').locator('li')).toHaveText([
        'opened: Travel',
      ])

      // And back, to one that begins under the hour labels.
      const inventory = root.getByRole('button', { name: 'Inventory' })
      await inventory.focus()
      await expect.poll(off).toBe(0)
      const labels = await box(
        root.locator('[data-part="hour"] > span').first(),
      )
      const target = await box(inventory)
      if (dir === 'ltr') {
        expect(target.x).toBeGreaterThanOrEqual(labels.x + labels.width - 1)
      } else {
        expect(target.x + target.width).toBeLessThanOrEqual(labels.x + 1)
      }
    })
  }

  test('@cross-browser the timeline lists them with their dates above the hours, and the agenda on each date', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    const root = await open(page, playgroundUrl, {
      view: 'timeline',
      resources: 'Room A,Room B',
    })
    const conference = banner(root, 'Conference')
    await expect(conference).toHaveText(/Conference\s+Tue.*to.*Thu/)
    const items = await box(list(root))
    const top = (await box(root.locator('[data-part="head"]'))).y
    expect(items.y + items.height).toBeLessThanOrEqual(top)

    await page.getByRole('button', { name: 'agenda' }).click()
    await expect(list(root)).toHaveCount(0)
    await expect(
      root.locator('[data-part="all-day-event"]', { hasText: 'Conference' }),
    ).toHaveCount(3)
    expect(
      await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement
        return scrollWidth - clientWidth
      }),
    ).toBe(0)
  })

  test('forced colors keep the edges of a banner', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const root = await open(page, playgroundUrl)
    const edges = await banner(root, 'Travel').evaluate((element) => {
      const { borderInlineStartStyle, borderInlineEndStyle } =
        getComputedStyle(element)
      return [borderInlineStartStyle, borderInlineEndStyle]
    })
    // The event goes on after Sunday.
    expect(edges).toEqual(['solid', 'dashed'])
  })

  test('the example refuses a meeting on the holiday, and saves one beside the conference', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'scheduler/all-day-events',
    )
    const planning = preview.locator(
      '[data-part="row"][data-event-id="planning"]',
    )
    await planning.focus()
    await page.keyboard.press('Enter')
    const editor = page.getByRole('dialog')
    const date = editor.getByRole('textbox', { name: 'Date' })
    const save = editor.getByRole('button', { name: 'Save' })
    await date.fill('2027-06-11')
    await save.press('Enter')
    await expect(
      editor.locator('[data-scheduler-part="reschedule-error"]'),
    ).toHaveText(/The office is closed on Friday\./)
    await date.fill('2027-06-10')
    await save.press('Enter')
    await expect(editor).toHaveCount(0)
    await expect(planning).toBeFocused()
    await expect(planning).toContainText('Thursday, June 10')
    await preview.getByRole('button', { name: 'Tuesday' }).click()
    await expect(list(preview)).toContainText('Conference')
    await expectNoAxeViolations(page, { include: '.all-day' })
  })

  for (const view of ['days', 'timeline', 'agenda']) {
    test(`has no accessibility violations in the ${view} view`, async ({
      page,
      playgroundUrl,
    }) => {
      const root = await open(page, playgroundUrl, {
        view,
        open: '1',
        events: JSON.stringify([
          ['Workshop', '2027-06-08T09:00', '2027-06-08T11:00'],
        ]),
      })
      await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
      await root.getByRole('button', { name: 'Conference' }).first().focus()
      await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
    })
  }
})
