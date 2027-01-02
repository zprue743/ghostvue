import type { Locator, Page } from '@playwright/test'

import { expect } from './playground'

/*
 * The page with GhostScheduler's rows, `apps/playground/src/SchedulerRows.vue`,
 * which explains its address. `tests/e2e/scheduler-rows.spec.ts` uses it for what
 * the rows show, and `scheduler-rows-changes.spec.ts` for changing events in them.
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

export type Resource = [
  id: string,
  parentId?: string | null,
  acceptsEvents?: boolean,
]
export type Booking = [id: string, start: string, end: string, resource: string]

export interface Plan {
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

export async function openRows(
  page: Page,
  playgroundUrl: string,
  plan: Plan = {},
) {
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
  if (plan['view'] === undefined) {
    await expect(grid(page)).toBeVisible()
    await settled(page)
  }
}

export const grid = (page: Page) =>
  page.locator('[data-part="timeline"][data-view="rows"]')
export const event = (page: Page, id: string) =>
  grid(page).locator(`[data-part="event-cell"][data-event-id="${id}"]`)
export const bar = (page: Page, id: string) =>
  event(page, id).locator('> [data-part="event"]')
/* By its title only: a closed group and an empty row say more. */
const headings = (page: Page, name: string) =>
  page.getByRole('rowheader').filter({
    has: page.locator('[data-part="title"]').getByText(name, { exact: true }),
  })
export const heading = (page: Page, name: string) =>
  grid(page).locator(headings(page, name))
export const row = (page: Page, name: string) =>
  grid(page)
    .locator('[data-part="resource-row"]')
    .filter({ has: headings(page, name) })

/** After the page has said what is in view, which is once a scroll is at rest. */
export async function settled(page: Page) {
  await expect(page.getByTestId('visible')).not.toBeEmpty()
  await page.evaluate(async () => {
    for (let frame = 0; frame < 3; frame += 1)
      await new Promise((resolve) => requestAnimationFrame(resolve))
  })
}

export async function boxOf(element: Locator) {
  const box = await element.boundingBox()
  if (!box) throw new Error('Not in the page.')
  return box
}

export const scrollTo = (page: Page, place: { left?: number; top?: number }) =>
  grid(page).evaluate((surface, { left, top }) => {
    if (left !== undefined) surface.scrollLeft = left
    if (top !== undefined) surface.scrollTop = top
  }, place)
