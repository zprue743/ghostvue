import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { ganttBar, ganttRoot, ganttRow, ganttView } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * `requestChange` (docs/components/gantt-spec.md#gantt-0-12-changes), on the recipe
 * fixture (apps/playground/gantt-recipe.html) with `?request`, which lists each
 * request and answers when the test says so, and in the `gantt/save-changes`
 * example, whose server takes a second.
 */

type Outcome =
  | { readonly status: 'accepted' | 'canceled' }
  | { readonly status: 'rejected'; readonly message: string }

const answer = (page: Page, outcome: Outcome): Promise<void> =>
  page.evaluate((value) => {
    const { ganttFixture } = window as unknown as {
      ganttFixture: { answer: (outcome: unknown) => void }
    }
    ganttFixture.answer(value)
  }, outcome)

async function openFixture(page: Page, playgroundUrl: string, query: string) {
  await page.goto(new URL(`/gantt-recipe.html?${query}`, playgroundUrl).href)
  const chart = page.getByRole('treegrid', { name: 'Release plan' })
  await expect(chart).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return {
    chart,
    requests: page.getByTestId('gantt-log').getByRole('listitem'),
    status: ganttRoot(chart).locator('[data-part="status"]'),
  }
}

async function boxOf(target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('Target is not rendered')
  return box
}

/** Drags from the middle of a bar that is `spanDays` long. */
async function dragBar(
  page: Page,
  bar: Locator,
  spanDays: number,
  days: number,
): Promise<void> {
  await bar.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await boxOf(bar)
  const from = { x: x + width / 2, y: y + height / 2 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + (width / spanDays) * days, from.y, {
    steps: 6,
  })
  await page.mouse.up()
}

/** Writes new dates in Edit dates, which opens from the focused row. */
async function editDates(
  page: Page,
  title: string,
  dates: Readonly<Record<string, string>>,
): Promise<void> {
  await page.keyboard.press('Enter')
  const editor = page.getByRole('dialog', { name: `Edit dates: ${title}` })
  await expect(editor).toBeVisible()
  for (const [field, date] of Object.entries(dates)) {
    await editor.getByRole('textbox', { name: field }).fill(date)
  }
  await editor.getByRole('button', { name: 'Save' }).press('Enter')
  await expect(editor).toBeHidden()
}

test('a drag and Edit dates ask for the same change, and the chart waits for the answer @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const { chart, requests, status } = await openFixture(
    page,
    playgroundUrl,
    'request',
  )
  const build = ganttRow(chart, 'Build')
  const bar = ganttBar(chart, 'Build')
  const before = 'Build June 4 to June 6, 3 days'
  const after = 'Build June 6 to June 8, 3 days'
  await expect(build).toHaveAccessibleName(before)

  await dragBar(page, bar, 3, 2)
  await expect(requests).toHaveCount(1)
  // The requested dates, marked, in the table and on the bar.
  await expect(build).toHaveAccessibleName(after)
  await expect(build).toHaveAttribute('data-gantt-pending', '')
  await expect(build).toBeFocused()
  await expect(bar).toHaveCSS('outline-style', 'dashed')

  // Moving works, and no second change starts.
  await page.keyboard.press('ArrowUp')
  await expect(ganttRow(chart, 'Design')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(status).toHaveText(
    'The last change is being saved. Try again in a moment.',
  )
  await dragBar(page, ganttBar(chart, 'Design'), 3, 2)
  await expect(ganttRow(chart, 'Design')).toHaveAccessibleName(
    /June 1 to June 3/,
  )
  await expect(requests).toHaveCount(1)
  await page.keyboard.press('ArrowDown')
  await expect(build).toBeFocused()

  await answer(page, {
    status: 'rejected',
    message: 'Build was not moved: the lab is closed.',
  })
  await expect(build).toHaveAccessibleName(before)
  await expect(build).toHaveAccessibleDescription(/the lab is closed\./)
  await expect(status).toHaveText('Build was not moved: the lab is closed.')
  await expect(build).not.toHaveAttribute('data-gantt-pending')
  await expect(build).toBeFocused()

  // The same change from the keyboard.
  await editDates(page, 'Build', { Start: '2027-06-06', Finish: '2027-06-08' })
  await expect(requests).toHaveCount(2)
  const [drawn, typed] = await requests.allInnerTexts()
  expect(typed).toBe(drawn)
  expect(JSON.parse(typed ?? '')).toMatchObject({
    action: 'edit',
    taskIds: ['build'],
    changes: [{ kind: 'set-task', taskId: 'build' }],
  })
  await expect(build).toHaveAccessibleDescription(/^(?!.*the lab is closed)/)
  await answer(page, { status: 'accepted' })
  await expect(build).toHaveAccessibleName(after)
  await expect(status).toHaveText('Build: June 6 to June 8.')
  await expect(build).toBeFocused()

  // Given up in a dialog of the application: back without a message.
  await dragBar(page, bar, 3, 1)
  await expect(build).toHaveAccessibleName(/June 7 to June 9/)
  await answer(page, { status: 'canceled' })
  await expect(build).toHaveAccessibleName(after)
  await expect(build).not.toHaveAttribute('data-invalid')
})

test('a drawn link waits for its answer', async ({ page, playgroundUrl }) => {
  const { chart, requests, status } = await openFixture(
    page,
    playgroundUrl,
    'request&links&columns=none',
  )
  const connectors = ganttView(chart).locator('[data-part="connector"]')
  const waiting = ganttView(chart).locator(
    '[data-part="connector"][data-gantt-pending]',
  )
  const drawLink = async () => {
    const handle = await boxOf(ganttBar(chart, 'Design', 'link-finish'))
    const review = await boxOf(ganttBar(chart, 'Review'))
    await page.mouse.move(
      handle.x + handle.width / 2,
      handle.y + handle.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
      review.x + review.width * 0.3,
      review.y + review.height / 2,
      { steps: 6 },
    )
    await page.mouse.up()
  }
  const count = await connectors.count()

  await drawLink()
  await expect(requests).toHaveCount(1)
  await expect(waiting).toHaveCount(1)
  await expect(waiting).toHaveCSS('border-style', /dashed/)
  await answer(page, {
    status: 'rejected',
    message: 'Review has to stay free.',
  })
  await expect(connectors).toHaveCount(count)
  await expect(status).toHaveText('Review has to stay free.')
  await expect(ganttRow(chart, 'Review')).toHaveAccessibleDescription(
    /Review has to stay free\./,
  )

  await drawLink()
  await expect(waiting).toHaveCount(1)
  await answer(page, { status: 'accepted' })
  await expect(waiting).toHaveCount(0)
  await expect(connectors).toHaveCount(count + 1)
  const [, last] = await requests.allInnerTexts()
  expect(JSON.parse(last ?? '')).toMatchObject({
    action: 'link',
    taskIds: ['review'],
    changes: [
      {
        kind: 'add-dependency',
        beforeId: null,
        dependency: {
          predecessorId: 'design',
          successorId: 'review',
          type: 'finish-to-start',
        },
      },
    ],
  })
})

test('the example saves changes from the keyboard and from its button, and shows a refusal', async ({
  page,
  playgroundUrl,
}) => {
  const example = await waitForExamplePreview(
    page,
    playgroundUrl,
    'gantt/save-changes',
  )
  const chart = example.getByRole('treegrid', { name: 'Release plan' })
  const status = ganttRoot(chart).locator('[data-part="status"]')
  const build = ganttRow(chart, 'Build')
  const launch = ganttRow(chart, 'Launch')
  const delay = example.getByRole('button', { name: 'Delay Build by a week' })

  await delay.focus()
  await page.keyboard.press('Enter')
  await expect(build).toHaveAttribute('data-gantt-pending', '')
  await expect(build).toHaveAccessibleName(/June 14 to June 18/)
  await expect(status).toHaveText('Build: June 14 to June 18.')
  await expect(build).not.toHaveAttribute('data-gantt-pending')
  await expect(delay).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(ganttRow(chart, 'Design')).toBeFocused()
  await page.keyboard.press('End')
  await expect(launch).toBeFocused()
  await editDates(page, 'Launch', { Date: '2027-06-28' })
  await expect(launch).toBeFocused()
  await expect(launch).toHaveAccessibleName(/June 28/)
  await expect(status).toHaveText('The release freeze starts June 25.')
  await expect(launch).toHaveAccessibleName(/June 14/)
  await expect(launch).toHaveAccessibleDescription(
    /The release freeze starts June 25\./,
  )
  await expect(launch).toBeFocused()
  await expectNoAxeViolations(page)
})
