import { expect, test, type Locator, type Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import {
  change,
  copiedExample,
  copiedScreen,
  serveCopiedApps,
  type CopiedApps,
} from '../support/copied-app'

/*
 * What people keep when something comes between them and a larger example: the
 * draft, the selection and the focus. Everything runs from copied files, see
 * `serveCopiedApps`, and by keyboard. The examples have no server, so the
 * stand-in for a request fails while the browser is offline, as `fetch` does.
 */

const LOST =
  "if (!navigator.onLine) return Promise.reject(new TypeError('Failed to fetch'))\n"

// One worker for the file, so that the apps are built once.
test.describe.configure({ mode: 'default' })

let apps: CopiedApps

test.beforeAll(async () => {
  test.setTimeout(120_000)
  const [deploy, settings, views, review, edits, failed, shared] =
    await Promise.all([
      copiedScreen('deploy-console'),
      copiedScreen('workspace-settings'),
      copiedExample('board/one-issue-several-views'),
      copiedExample('diff/review-actions'),
      copiedExample('tool-call/file-edits'),
      copiedExample('prompt-composer/failed-draft'),
      copiedExample('query-builder/shared-filter'),
    ])
  apps = await serveCopiedApps({
    deploy,
    settings: change(
      settings,
      'settings.ts',
      /^export function sendSettings\([^{]+\{\n/mu,
      `$&${LOST}`,
    ),
    views: change(
      views,
      'one-issue-several-views.vue',
      /^async function load\([^{]+\{\n/mu,
      `$&${LOST}`,
    ),
    review: change(
      review,
      'review-actions.vue',
      /^async function save\(.+\{\n/mu,
      `$&${LOST}`,
    ),
    edits,
    failed,
    shared: change(
      shared,
      'shared-filter.vue',
      /^async function loadPeople\([^{]+\{\n/mu,
      `$&${LOST}`,
    ),
  })
})

// Nothing to close when the build failed.
test.afterAll(() => (apps as CopiedApps | undefined)?.close())

/** Opens an app and returns the errors that nothing on the page handles. */
async function open(page: Page, name: string): Promise<string[]> {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      problems.push(message.text())
    }
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(apps.urlOf(name))
  return problems
}

async function press(page: Page, target: Locator, key = 'Enter') {
  await target.focus()
  await page.keyboard.press(key)
}

test.describe('deploy console', () => {
  for (const [action, slot] of [
    ['Roll back', 'checkout-api/production/us-east'],
    ['Promote to production', 'checkout-api/staging/us-east'],
    ['Redeploy', 'checkout-api/preview/us-east'],
  ] as const) {
    test(`${action} takes its button away and leaves focus on the service`, async ({
      page,
    }) => {
      const problems = await open(page, 'deploy')
      const row = page.locator(`[data-ghost-tree-value="${slot}"]`)
      await press(page, row)
      await expect(row).toHaveAttribute('aria-selected', 'true')
      const button = page.getByRole('button', { name: action, exact: true })
      await press(page, button)
      await expect(button).toHaveCount(0)
      await expect(
        page.getByRole('heading', { name: /^checkout-api / }),
      ).toBeFocused()
      await expectNoAxeViolations(page)
      expect(problems).toEqual([])
    })
  }
})

test('workspace settings keep the edits when a save fails', async ({
  page,
  context,
}) => {
  const problems = await open(page, 'settings')
  const name = page.getByRole('textbox', { name: 'Workspace name' })
  const save = page.getByRole('button', { name: 'Save settings' })
  const failure = page.getByText(/^The settings were not saved\./)
  await name.fill('Northstar Labs')

  await context.setOffline(true)
  await press(page, save)
  await expect(failure).toBeVisible()
  await expect(
    page.getByRole('status').filter({ hasText: 'Settings not saved.' }),
  ).toHaveCount(1)
  await expect(save).toBeFocused()
  await expect(name).toHaveValue('Northstar Labs')
  await expectNoAxeViolations(page)

  await context.setOffline(false)
  await page.keyboard.press('Enter')
  await expect(
    page
      .getByRole('region', { name: 'Notifications' })
      .getByText('Northstar Labs is up to date.'),
  ).toBeVisible()
  await expect(failure).toHaveCount(0)
  await expect(save).toBeFocused()
  expect(problems).toEqual([])
})

test.describe('one issue in several views', () => {
  test('a failed load says so, keeps the view, and can be tried again', async ({
    page,
    context,
  }) => {
    const problems = await open(page, 'views')
    const heading = page.getByRole('heading', { level: 2 })
    const status = page.locator('#views-status')
    const again = page.getByRole('button', { name: 'Try again' })
    await press(page, page.getByRole('button', { name: 'Board' }))
    await expect(heading).toHaveText('Board')
    await press(page, page.getByRole('checkbox', { name: 'Audit log' }), ' ')
    await expect(status).toHaveText('7 issues, 1 selected')

    await context.setOffline(true)
    const schedule = page.getByRole('button', { name: 'Schedule', exact: true })
    await press(page, schedule)
    await expect(status).toHaveText(
      'The server did not respond. Still showing Board from before.',
    )
    await expect(heading).toHaveText('Board')
    await expect(schedule).toBeFocused()
    await expect(
      page.getByRole('checkbox', { name: 'Audit log' }),
    ).toBeChecked()
    await expectNoAxeViolations(page)
    await press(page, again)
    await expect(status).toContainText('did not respond')
    await expect(again).toBeFocused()

    await context.setOffline(false)
    await page.keyboard.press('Enter')
    await expect(heading).toHaveText('Schedule')
    await expect(heading).toBeFocused()
    await expect(status).toHaveText('7 issues, 1 selected')
    await expect(again).toHaveCount(0)
    expect(problems).toEqual([])
  })

  test('Show all issues keeps focus when the load fails', async ({
    page,
    context,
  }) => {
    const problems = await open(page, 'views')
    const heading = page.getByRole('heading', { level: 2 })
    await press(page, page.getByRole('button', { name: 'Board' }))
    await expect(heading).toHaveText('Board')
    await press(
      page,
      page.getByRole('button', { name: 'Show in schedule: Audit log' }),
    )
    await expect(heading).toHaveText('Schedule')
    await press(page, page.getByRole('button', { name: 'My issues' }))
    const showAll = page.getByRole('button', { name: 'Show all issues' })
    await expect(showAll).toBeVisible()

    await context.setOffline(true)
    await press(page, showAll)
    const again = page.getByRole('button', { name: 'Try again' })
    await expect(again).toBeFocused()

    await context.setOffline(false)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('row', { name: /^Audit log/ })).toBeFocused()
    expect(problems).toEqual([])
  })

  test('a removed issue leaves the selection', async ({ page }) => {
    const problems = await open(page, 'views')
    const heading = page.getByRole('heading', { level: 2 })
    const status = page.locator('#views-status')
    await press(page, page.getByRole('button', { name: 'Board' }))
    await expect(heading).toHaveText('Board')
    for (const name of ['Audit log', 'Update docs']) {
      await press(page, page.getByRole('checkbox', { name }), ' ')
    }
    await expect(status).toHaveText('7 issues, 2 selected')
    await press(
      page,
      page.getByRole('button', { name: 'Show in schedule: Audit log' }),
    )
    await expect(heading).toHaveText('Schedule')
    await press(page, page.getByRole('button', { name: 'Remove the issue' }))
    await expect(status).toContainText('not available')

    await press(page, page.getByRole('button', { name: 'Board' }))
    await expect(heading).toHaveText('Board')
    await press(
      page,
      page.getByRole('button', { name: 'Show in schedule: Update docs' }),
    )
    await expect(heading).toHaveText('Schedule')
    await expect(status).toHaveText('6 issues, 1 selected')
    expect(problems).toEqual([])
  })
})

test('a review decision that does not arrive can be made again', async ({
  page,
  context,
}) => {
  const problems = await open(page, 'review')
  const accept = page.getByRole('button', {
    name: 'Accept change at new line 3',
  })
  await context.setOffline(true)
  await press(page, accept)
  await expect(page.getByRole('status')).toHaveText(
    'Change at new line 3 was not saved. Try again.',
  )
  await expect(accept).toBeFocused()
  await expect(accept).toHaveAttribute('aria-pressed', 'false')

  await context.setOffline(false)
  await page.keyboard.press('Enter')
  await expect(accept).toHaveAttribute('aria-pressed', 'true')
  await expect(accept).toBeFocused()
  expect(problems).toEqual([])
})

test('the last decided edit hands focus to the list, and Start again to the next call', async ({
  page,
}) => {
  const problems = await open(page, 'edits')
  const status = page.locator('p[role="status"]')
  const approve = page.getByRole('button', { name: /^Approve / })
  await press(page, approve)
  await expect(status).toHaveText('Approval needed: docs/exports.md')
  await press(page, page.getByRole('button', { name: /^Reject / }))
  await expect(status).toHaveText('All edits are decided.')
  await expect(page.getByRole('list', { name: 'Decided edits' })).toBeFocused()
  await expectNoAxeViolations(page)

  await press(page, page.getByRole('button', { name: 'Start again' }))
  await expect(
    page.getByRole('button', { name: /^edit_file config\/export\.json/ }),
  ).toBeFocused()
  expect(problems).toEqual([])
})

test('Retry goes away and leaves focus in the message field', async ({
  page,
}) => {
  const problems = await open(page, 'failed')
  const field = page.getByRole('textbox', { name: 'Message' })
  await press(page, field)
  await page.keyboard.type('Never mind')
  const retry = page.getByRole('button', { name: /^Retry/ })
  await press(page, retry)
  await expect(retry).toHaveCount(0)
  await expect(field).toBeFocused()
  await expect(page.getByRole('listitem')).toContainText('Sent')
  await expect(field).toHaveValue('Never mind')
  expect(problems).toEqual([])
})

test('a shared filter works with IDs when the names do not load', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', { value: false })
  })
  const problems = await open(page, 'shared')
  await expect(page.getByRole('alert')).toContainText('The names did not load')
  const chips = page.getByRole('list', { name: 'Applied conditions' })
  await expect(chips).toContainText('Assignee is any of u-207, u-215')
  await expect(page.getByText('2 tasks match.')).toBeVisible()

  await press(page, page.getByRole('checkbox', { name: /^NOT/ }), 'Space')
  await press(page, page.getByRole('button', { name: 'Apply filter' }))
  await expect(page.getByText('Not all of', { exact: true })).toBeVisible()
  await expectNoAxeViolations(page)
  expect(problems).toEqual([])
})
