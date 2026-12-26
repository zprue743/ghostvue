import { readFileSync } from 'node:fs'

import { expect, test, type Page } from '@playwright/test'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import {
  copiedExample,
  copiedScreen,
  serveCopiedApps,
  type CopiedApps,
  type CopiedFiles,
} from '../support/copied-app'

/*
 * A reader who copies an example has none of the docs page around it. These
 * tests build the copied files in an empty app, see `serveCopiedApps`, and use
 * the result. They need no build of the packages, the docs or the playground.
 */

/** Examples whose layout follows the width of a box of their own. */
const adaptingExamples = ghostExamples
  .filter(({ id }) =>
    /^@container [\w-]+ \(min-width/mu.test(
      readFileSync(ghostExampleSourcePath(id), 'utf8'),
    ),
  )
  .map(({ id }) => id)

const appName = (id: string) => id.replace('/', '-')

/** The same copy with one part changed; fails when the part is not there. */
function change(
  files: CopiedFiles,
  path: string,
  from: string | RegExp,
  to: string,
): CopiedFiles {
  const before = files[path] ?? ''
  const after = before.replace(from, to)
  if (after === before) throw new Error(`${path} has no ${String(from)}.`)
  return { ...files, [path]: after }
}

// One worker for the file, so that the apps are built once.
test.describe.configure({ mode: 'default' })

let apps: CopiedApps

test.beforeAll(async () => {
  test.setTimeout(120_000)
  const screens = ['billing', 'billing-headless', 'deploy-console']
  const [examples, copies, billing, input, dialog, board] = await Promise.all([
    Promise.all(
      adaptingExamples.map(async (id) => [
        appName(id),
        await copiedExample(id),
      ]),
    ),
    Promise.all(
      [...screens, 'workspace-settings'].map(async (page) => [
        page,
        await copiedScreen(page),
      ]),
    ),
    copiedScreen('billing'),
    copiedExample('input/themed'),
    copiedExample('dialog/edit-profile'),
    copiedExample('board/columns'),
  ])
  apps = await serveCopiedApps({
    ...(Object.fromEntries(examples) as Record<string, CopiedFiles>),
    ...(Object.fromEntries(copies) as Record<string, CopiedFiles>),
    'board-columns': board,
    // A server that a lost connection keeps away, as it does for `fetch`.
    'billing-connection': change(
      billing,
      'billing-server.ts',
      /^ {4}list\(\{.+\{\n/mu,
      `$&if (!navigator.onLine) return Promise.reject(new TypeError('Failed to fetch'))\n`,
    ),
    'without-provider': change(
      billing,
      'BillingApp.vue',
      /<(\/?)GhostToastProvider>/gu,
      '<$1div>',
    ),
    'without-container': change(input, 'themed.vue', /container: .+;/u, ''),
    'without-theme': change(
      dialog,
      'main.ts',
      /document\.documentElement\..+\n/gu,
      '',
    ),
  })
})

// Nothing to close when the build failed.
test.afterAll(() => (apps as CopiedApps | undefined)?.close())

/** Opens an app and returns the errors and warnings it logs from then on. */
async function open(page: Page, name: string): Promise<string[]> {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    // `avatar/team-roster` has a photo that does not exist, to show initials.
    if (message.location().url.endsWith('.jpg')) return
    if (message.type() === 'error' || message.type() === 'warning') {
      problems.push(message.text())
    }
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(apps.urlOf(name))
  return problems
}

/**
 * How many `@container` rules on the page change an element. Counted by taking
 * each rule away, so a rule without a matching container counts as none.
 */
function effectiveContainerRules(page: Page): Promise<number> {
  return page.evaluate(() => {
    let effective = 0
    for (const sheet of document.styleSheets) {
      for (let index = sheet.cssRules.length - 1; index >= 0; index -= 1) {
        const rule = sheet.cssRules[index]
        if (!(rule instanceof CSSContainerRule)) continue
        const elements = [...rule.cssRules].flatMap((inner) =>
          inner instanceof CSSStyleRule
            ? [...document.querySelectorAll(inner.selectorText)]
            : [],
        )
        const styles = () =>
          elements.map((element) => {
            const style = getComputedStyle(element)
            return [...style].map((name) => style.getPropertyValue(name)).join()
          })
        const before = styles().join('\n')
        sheet.deleteRule(index)
        if (styles().join('\n') !== before) effective += 1
      }
    }
    return effective
  })
}

test.describe('copied examples', () => {
  test('cover every example that adapts to its width', () => {
    expect(adaptingExamples.length).toBeGreaterThanOrEqual(40)
  })

  for (const id of adaptingExamples) {
    test(`${id} adapts to its width without the docs page`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1024, height: 800 })
      const problems = await open(page, appName(id))
      await expect(page.locator('#app > *').first()).toBeVisible()
      expect(await effectiveContainerRules(page)).toBeGreaterThan(0)

      await page.setViewportSize({ width: 320, height: 800 })
      await page.reload()
      await expect(page.locator('#app > *').first()).toBeVisible()
      expect(await effectiveContainerRules(page)).toBe(0)
      expect(problems).toEqual([])
    })
  }

  test('notice a missing container', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 })
    await open(page, 'without-container')
    await expect(page.getByRole('textbox')).toHaveCount(3)
    expect(await effectiveContainerRules(page)).toBe(0)
  })

  test('show a dialog in <body> with the theme', async ({ page }) => {
    const problems = await open(page, appName('dialog/edit-profile'))
    const trigger = page.getByRole('button', { name: 'Edit profile' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    expect(await dialog.evaluate((node) => node.closest('#app'))).toBeNull()
    await expect(dialog).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    expect(problems).toEqual([])
  })

  test('notice a missing theme', async ({ page }) => {
    await open(page, 'without-theme')
    await page.getByRole('button', { name: 'Edit profile' }).click()
    await expect(page.getByRole('dialog')).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    )
  })

  test('bring the element that their menus open in', async ({ page }) => {
    const problems = await open(page, 'board-columns')
    const move = page.getByRole('button', { name: /^Move / }).first()
    await move.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    // The example's own `portal-to` element, which gives the recipe its scope.
    expect(await dialog.evaluate((node) => node.closest('#app')?.id)).toBe(
      'app',
    )
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(move).toBeFocused()
    expect(problems).toEqual([])
  })
})

test.describe('copied screens', () => {
  for (const name of ['billing', 'billing-headless']) {
    test(`${name} refunds an invoice from the keyboard`, async ({ page }) => {
      const problems = await open(page, name)
      const table = page.getByRole('table', { name: 'Invoices', exact: true })
      const actions = table.getByRole('button', {
        name: 'Actions for INV-1050',
      })
      await expectNoAxeViolations(page)

      await actions.focus()
      await page.keyboard.press('Enter')
      const refund = page.getByRole('menuitem', { name: 'Refund' })
      await expect(page.getByRole('menu')).toBeVisible()
      for (let press = 0; press < 10; press += 1) {
        if (await refund.evaluate((node) => node === document.activeElement)) {
          break
        }
        await page.keyboard.press('ArrowDown')
      }
      await expect(refund).toBeFocused()
      await page.keyboard.press('Enter')

      const dialog = page.getByRole('dialog', { name: 'Refund INV-1050?' })
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveAccessibleDescription(/^Refund \$/u)
      const confirm = dialog.getByRole('button', { name: 'Confirm refund' })
      await expect(confirm).toBeDisabled()
      const reason = dialog.getByRole('textbox', { name: 'Refund reason' })
      await reason.focus()
      await page.keyboard.type('Charged twice')
      await expectNoAxeViolations(page)
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(confirm).toBeFocused()
      await page.keyboard.press('Enter')

      await expect(dialog).toBeHidden()
      await expect(actions).toBeFocused()
      await expect(
        page
          .getByRole('region', { name: 'Notifications' })
          .getByText('Refund recorded', { exact: true }),
      ).toBeVisible()
      await expect(table.getByRole('row', { name: /INV-1050/u })).toContainText(
        'Refunded',
      )
      await expectNoAxeViolations(page)
      expect(problems).toEqual([])
    })
  }

  test('billing keeps its invoices when the connection is lost', async ({
    page,
    context,
  }) => {
    const problems = await open(page, 'billing-connection')
    const section = page.getByRole('region', {
      name: 'When the server says no',
    })
    const status = section.getByRole('status')
    const table = section.getByRole('table', { name: 'Invoice reminders' })
    const disputed = section.getByRole('button', {
      name: 'Disputed',
      exact: true,
    })
    const again = section.getByRole('button', { name: 'Try again' })
    const lost =
      'The server did not respond. Still showing unpaid invoices from before.'
    await expect(status).toHaveText('2,300 unpaid invoices')
    await table
      .getByRole('checkbox', { name: 'Select invoice INV-2002' })
      .focus()
    await page.keyboard.press('Space')

    await context.setOffline(true)
    await disputed.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText(lost)
    await expect(disputed).toBeFocused()
    await expect(table.getByRole('row', { name: /INV-2002/u })).toBeVisible()
    await expect(section.getByText('1 selected', { exact: true })).toBeVisible()
    await expectNoAxeViolations(page)

    // Still no connection: the button stays, with focus, for the next try.
    await again.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText(lost)
    await expect(again).toBeFocused()

    await context.setOffline(false)
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('140 disputed invoices')
    await expect(again).toHaveCount(0)
    await expect(disputed).toBeFocused()
    await expect(section.getByText('1 selected', { exact: true })).toBeVisible()
    expect(problems).toEqual([])
  })

  for (const [name, heading] of [
    ['deploy-console', 'Commands'],
    ['workspace-settings', 'Save settings'],
  ] as const) {
    test(`${name} runs without the docs page`, async ({ page }) => {
      const problems = await open(page, name)
      await expect(page.getByRole('button', { name: heading })).toBeVisible()
      await expectNoAxeViolations(page)
      expect(problems).toEqual([])
    })
  }

  test('notice a missing toast provider', async ({ page }) => {
    const problems = await open(page, 'without-provider')
    await expect.poll(() => problems.join('\n')).toContain('GhostToastProvider')
    await expect(page.getByRole('table')).toHaveCount(0)
  })

  test('notice a file that the page leaves out', async () => {
    const files = Object.entries(await copiedScreen('billing'))
    const rest = Object.fromEntries(
      files.filter(([path]) => path !== 'InvoiceRefundDialogContent.vue'),
    )
    expect(Object.keys(rest)).toHaveLength(files.length - 1)
    await expect(serveCopiedApps({ billing: rest })).rejects.toThrow(
      /InvoiceRefundDialogContent\.vue/u,
    )
  })
})
