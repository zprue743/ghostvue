import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * Resource columns of GhostScheduler in a browser
 * (docs/components/scheduler-spec.md#scheduler-additions-0-10-guardrails).
 * The page (apps/playground/src/SchedulerDays.vue) takes its resources and
 * events from the address, accepts every request and lists it. The day is
 * June 8, 2027 in America/Chicago.
 */

type Booking = readonly [
  title: string,
  start: string,
  end: string,
  room: string,
]

interface Fixture {
  resources: string
  events?: readonly Booking[]
  shaded?: readonly (readonly [start: string, end: string, room?: string])[]
  hour?: number
  reassignable?: boolean
  resizable?: boolean
  create?: boolean
  dir?: 'rtl'
}

/** Pixels of an hour that let a whole day fit on the page. */
const HOUR = 20

const booking = (
  title: string,
  start: string,
  end: string,
  room: string,
): Booking => [title, `2027-06-08T${start}`, `2027-06-08T${end}`, room]

const TWO: Fixture = {
  resources: 'Room A,Room B',
  hour: HOUR,
  events: [
    booking('Workshop', '09:00', '10:00', 'Room A'),
    booking('Standup', '09:30', '09:45', 'Room B'),
  ],
}

async function open(page: Page, playgroundUrl: string, fixture: Fixture) {
  const url = new URL('/scheduler-days.html', playgroundUrl)
  const query = {
    from: '2027-06-08',
    to: '2027-06-09',
    view: 'timeline',
    ...fixture,
  }
  for (const [name, value] of Object.entries(query)) {
    if (value === false) continue
    url.searchParams.set(
      name,
      typeof value === 'object' ? JSON.stringify(value) : String(value),
    )
  }
  await page.goto(url.href)
  const root = page.locator('[data-ghost-scheduler]')
  await expect(root.locator('[data-part="head"]')).toBeVisible()
  return root
}

const row = (scope: Page | Locator, title: string) =>
  scope.locator(`[data-part="row"][data-event-id="${title}"]`)
const heading = (scope: Page | Locator, room: string) =>
  scope.locator('[data-part="column-heading"]').filter({ hasText: room })
const requests = (page: Page) => page.getByTestId('requests').locator('li')

async function box(target: Locator) {
  const value = await target.boundingBox()
  if (!value) throw new Error('Expected a box')
  return value
}

/** Presses near the start of a block, moves by columns and hours, and holds. */
async function holdDrag(
  page: Page,
  target: Locator,
  { columns, hours = 0 }: { columns: number; hours?: number },
) {
  const block = await box(target)
  const column = await box(page.locator('[data-part="column-heading"]').first())
  const x = block.x + block.width / 2
  const y = block.y + 6
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + columns * column.width, y + hours * HOUR, {
    steps: 6,
  })
}

test.describe('GhostScheduler resources @component:GhostScheduler', () => {
  test('@cross-browser a drag and the Resource field send the same request (traces 3 and 4)', async ({
    page,
    playgroundUrl,
  }) => {
    const times = '2027-06-08T09:00:00-05:00 to 2027-06-08T10:00:00-05:00'
    const expected = `Workshop: ${times} becomes ${times}, Room A becomes Room B`
    const expectMoved = async () => {
      await expect(requests(page)).toHaveText([expected])
      const workshop = row(page, 'Workshop')
      await expect(workshop).toBeFocused()
      const column = await box(heading(page, 'Room B'))
      const block = await box(workshop)
      expect(block.x).toBeGreaterThanOrEqual(column.x - 1)
      expect(block.x + block.width).toBeLessThanOrEqual(
        column.x + column.width + 1,
      )
      await expect(
        page.locator('[data-ghost-scheduler] > [data-part="status"]'),
      ).toHaveText(
        'Workshop moved to Room B, 9:00 AM to 10:00 AM. Overlaps Standup.',
      )
    }

    await open(page, playgroundUrl, { ...TWO, reassignable: true })
    const overlaps = row(page, 'Workshop').locator('[data-part="overlaps"]')
    await expect(overlaps).toHaveText('')
    await holdDrag(page, row(page, 'Workshop'), { columns: 1 })
    await expect(overlaps).toHaveText('Overlaps Standup')
    await page.mouse.up()
    await expectMoved()

    await open(page, playgroundUrl, { ...TWO, reassignable: true })
    await row(page, 'Workshop').focus()
    await page.keyboard.press('Enter')
    const editor = page.getByRole('dialog')
    const resource = editor.getByRole('combobox', { name: 'Resource' })
    await expect(resource).toHaveValue('Room A')
    await resource.selectOption('Room B')
    await editor.getByRole('button', { name: 'Save' }).press('Enter')
    await expect(editor).toHaveCount(0)
    await expectMoved()
  })

  test('@cross-browser a slanted drag keeps the room without `reassignable`', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, TWO)
    const before = await box(row(page, 'Workshop'))
    await holdDrag(page, row(page, 'Workshop'), { columns: 1, hours: 2 })
    expect((await box(row(page, 'Workshop'))).x).toBeCloseTo(before.x, 0)
    await page.mouse.up()
    await expect(requests(page)).toHaveText([
      'Workshop: 2027-06-08T09:00:00-05:00 to 2027-06-08T10:00:00-05:00 becomes 2027-06-08T11:00:00-05:00 to 2027-06-08T12:00:00-05:00, Room A becomes Room A',
    ])
    // Sideways alone moves nothing.
    await holdDrag(page, row(page, 'Workshop'), { columns: 1 })
    await expect(row(page, 'Workshop')).not.toHaveAttribute('data-state', /./)
    await page.mouse.up()
    await expect(requests(page)).toHaveCount(1)
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`@cross-browser Left and Right reach the events of the other rooms past empty ones, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      const root = await open(page, playgroundUrl, {
        // The first, the middle and the last have none.
        resources: 'Room A,Room B,Room C,Room D,Room E',
        ...(dir === 'rtl' ? { dir } : {}),
        events: [
          booking('Workshop', '09:00', '10:00', 'Room B'),
          booking('Review', '14:00', '15:00', 'Room B'),
          booking('Standup', '09:30', '09:45', 'Room D'),
          booking('Lunch', '12:00', '13:00', 'Room D'),
        ],
      })
      const [next, previous] =
        dir === 'ltr'
          ? (['ArrowRight', 'ArrowLeft'] as const)
          : (['ArrowLeft', 'ArrowRight'] as const)
      await row(root, 'Workshop').focus()
      await page.keyboard.press(previous)
      await expect(row(root, 'Workshop')).toBeFocused()
      await page.keyboard.press(next)
      await expect(row(root, 'Standup')).toBeFocused()
      await page.keyboard.press(next)
      await expect(row(root, 'Standup')).toBeFocused()
      await page.keyboard.press(previous)
      await expect(row(root, 'Workshop')).toBeFocused()
      // Down reads one room to its end before the next.
      for (const title of ['Review', 'Standup', 'Lunch']) {
        await page.keyboard.press('ArrowDown')
        await expect(row(root, title)).toBeFocused()
      }
      await page.keyboard.press(previous)
      await expect(row(root, 'Review')).toBeFocused()
    })

    test(`@cross-browser seven rooms scroll in their box under their headings, never the page, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 320, height: 720 })
      const rooms = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
      const root = await open(page, playgroundUrl, {
        resources: rooms.join(),
        ...(dir === 'rtl' ? { dir } : {}),
        // A band in each column, as wide as the column.
        shaded: [['2027-06-08T00:00', '2027-06-09T00:00']],
        events: [
          booking('Workshop', '09:00', '10:00', 'A'),
          booking('Release', '09:00', '10:00', 'G'),
        ],
      })
      const off = () =>
        root.evaluate((element) => {
          const starts = (part: string) =>
            Array.from(
              element.querySelectorAll(`[data-part="${part}"]`),
              (item) => item.getBoundingClientRect().left,
            )
          const bands = starts('shaded-interval')
          return starts('column-heading').map((left, index) =>
            Math.round(Math.abs(left - (bands[index] ?? NaN))),
          )
        })
      await expect.poll(off).toEqual(rooms.map(() => 0))
      await row(root, 'Workshop').focus()
      await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft')
      await expect(row(root, 'Release')).toBeFocused()
      // The last room is in view, with its heading over it.
      await expect(heading(root, 'G')).toBeInViewport({ ratio: 0.9 })
      await expect.poll(off).toEqual(rooms.map(() => 0))
      expect(
        await page.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement
          return scrollWidth - clientWidth
        }),
      ).toBe(0)
    })
  }

  test('@cross-browser a span is drawn in one room, and the application gets the room', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await open(page, playgroundUrl, { ...TWO, create: true })
    const column = await box(heading(root, 'Room B'))
    const top = column.y + column.height
    await page.mouse.move(column.x + 20, top + 12 * HOUR + 2)
    await page.mouse.down()
    await page.mouse.move(column.x - 100, top + 14 * HOUR, { steps: 6 })
    const draft = root.locator('[data-part="draft-interval"]')
    await expect(draft).toHaveCount(1)
    expect((await box(draft)).x).toBeCloseTo(column.x, 0)
    await page.mouse.up()
    await expect(requests(page)).toHaveText([
      'drawn: 2027-06-08T12:00:00-05:00 to 2027-06-08T14:00:00-05:00, Room B',
    ])
  })

  test('the rooms example refuses a room that is taken or closed, and saves one that is free', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'scheduler/rooms',
    )
    const workshop = row(preview, 'workshop')
    await workshop.focus()
    await page.keyboard.press('Enter')
    const editor = page.getByRole('dialog')
    const resource = editor.getByRole('combobox', { name: 'Resource' })
    const save = editor.getByRole('button', { name: 'Save' })
    const reason = editor.locator('[data-scheduler-part="reschedule-error"]')
    await resource.selectOption('Room B')
    await save.press('Enter')
    await expect(reason).toHaveText(/Standup has that room then\./)
    await resource.selectOption('Room C')
    const time = editor.getByLabel('Start time')
    await time.fill('10:00 AM')
    await save.press('Enter')
    await expect(reason).toHaveText(/Room C is being cleaned at that time\./)
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
    await time.fill('8:30 AM')
    await save.press('Enter')
    await expect(editor).toHaveCount(0)
    await expect(workshop).toBeFocused()
    await expect(workshop.locator('[data-part="resource"]')).toHaveText(
      'Room C',
    )
    await preview.getByRole('button', { name: 'Agenda' }).click()
    await expect(
      preview.locator(
        '[data-part="item"][data-event-id="workshop"] > [data-part="resource"]',
      ),
    ).toHaveText('Room C')
    await expectNoAxeViolations(page, { include: '.rooms' })
  })

  test('has no accessibility violations, also with the Resource field open', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await open(page, playgroundUrl, {
      ...TWO,
      reassignable: true,
      resizable: true,
      shaded: [['2027-06-08T12:00', '2027-06-08T13:00', 'Room B']],
    })
    await expectNoAxeViolations(page)
    await row(root, 'Workshop').focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('combobox', { name: 'Resource' })).toBeVisible()
    await expectNoAxeViolations(page)
  })
})
