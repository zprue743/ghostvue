import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * The Workspace settings showcase (`apps/docs/showcases/workspace-settings`):
 * schema validation with focus recovery and an announced error count, reset
 * to the saved values, and the simulated async save with its toast. The
 * shared example page layout is covered in `docs-example-page.spec.ts`.
 */

async function openSettings(page: Page, docsUrl: string) {
  await page.goto(`${docsUrl}/examples/workspace-settings`)
  const form = page.getByRole('form', { name: 'Workspace settings' })
  await expect(form).toBeVisible()
  // Wait for hydration: the example toolbar reads the live theme on mount.
  await expect(
    page
      .getByRole('group', { name: 'Example preview' })
      .getByRole('radiogroup', { name: 'Theme' })
      .getByRole('radio', { checked: true }),
  ).toHaveCount(1)
  return form
}

test.describe('Workspace settings showcase', () => {
  test('is reachable from the Examples sidebar', async ({ page, docsUrl }) => {
    await page.goto(`${docsUrl}/examples`)
    const sidebar = page.locator('.VPSidebar')
    await sidebar
      .getByRole('link', { name: 'Workspace settings', exact: true })
      .click()
    await expect(page).toHaveURL(/\/examples\/workspace-settings$/)
    await expect(
      page.getByRole('form', { name: 'Workspace settings' }),
    ).toBeVisible()
    await sidebar
      .getByRole('link', { name: 'Billing & Invoices', exact: true })
      .click()
    await expect(
      page.getByRole('table', { name: 'Invoices', exact: true }),
    ).toBeVisible()
  })

  test('moves focus to the first invalid field and announces the error count', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const form = await openSettings(page, docsUrl)
    const name = form.getByRole('textbox', { name: 'Workspace name' })
    const handle = form.getByRole('textbox', { name: 'Workspace handle' })
    const seats = form.getByRole('spinbutton', { name: 'Seat limit' })
    const status = form.getByRole('status').filter({ hasText: /\S/ })
    const save = form.getByRole('button', { name: 'Save settings' })

    await name.fill('')
    await handle.fill('North Star')
    await seats.fill('2')
    await seats.press('Tab')
    // Start from the handle so the test proves focus moves on its own.
    await handle.focus()
    await save.press('Enter')

    await expect(name).toBeFocused()
    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await expect(name).toHaveAccessibleDescription('Enter a workspace name.')
    await expect(status).toHaveText(
      'Settings not saved. 3 fields need attention.',
    )
    const summary = form.locator('.settings-summary')
    await expect(
      summary.getByRole('heading', { name: '3 fields need attention' }),
    ).toBeVisible()
    await expect(summary.getByRole('listitem')).toHaveText([
      'Workspace name: Enter a workspace name.',
      /^Workspace handle: Use 3 to 30 lowercase letters/,
      /^Seat limit: Enter a whole number of at least 6/,
    ])
    await expectNoAxeViolations(page, { include: '.settings-gallery' })

    // Fixing a field revalidates it and shrinks the summary.
    await name.fill('Northstar Studio')
    await expect(name).not.toHaveAttribute('aria-invalid', 'true')
    await expect(
      summary.getByRole('heading', { name: '2 fields need attention' }),
    ).toBeVisible()

    // The next failed submit lands on the next invalid field and says so again.
    await save.press('Enter')
    await expect(handle).toBeFocused()
    await expect(status).toHaveText(
      'Settings not saved. 2 fields need attention.',
    )
  })

  test('focuses into a composite group when it is the first invalid field', async ({
    page,
    docsUrl,
  }) => {
    const form = await openSettings(page, docsUrl)
    const topics = form.getByRole('group', { name: 'Email me about' })
    for (const label of ['Failed deployments', 'Past due invoices']) {
      await topics.getByRole('checkbox', { name: label }).uncheck()
    }
    await form.getByRole('button', { name: 'Save settings' }).press('Enter')
    await expect(
      topics.getByRole('checkbox', { name: 'Failed deployments' }),
    ).toBeFocused()
    await expect(form.getByRole('status').filter({ hasText: /\S/ })).toHaveText(
      'Settings not saved. 1 field needs attention.',
    )

    // Turning email alerts off removes the requirement.
    await form.getByRole('switch', { name: 'Email alerts' }).click()
    await expect(topics).toHaveCount(0)
    await expect(form.locator('.settings-summary')).toHaveCount(0)
  })

  test('reset discards edits and clears errors', async ({ page, docsUrl }) => {
    const form = await openSettings(page, docsUrl)
    const name = form.getByRole('textbox', { name: 'Workspace name' })
    const handle = form.getByRole('textbox', { name: 'Workspace handle' })
    const seats = form.getByRole('spinbutton', { name: 'Seat limit' })
    const alerts = form.getByRole('switch', { name: 'Email alerts' })
    const admin = form.getByRole('radio', { name: /^Admin/ })

    await name.fill('')
    await handle.fill('North Star')
    await seats.fill('40')
    await seats.press('Tab')
    await admin.check()
    await alerts.click()
    await expect(alerts).not.toBeChecked()
    await form.getByRole('button', { name: 'Save settings' }).press('Enter')
    await expect(name).toBeFocused()

    await form.getByRole('button', { name: 'Reset' }).press('Enter')
    await expect(name).toHaveValue('Northstar Studio')
    await expect(handle).toHaveValue('northstar')
    await expect(seats).toHaveValue('10')
    await expect(alerts).toBeChecked()
    await expect(form.getByRole('radio', { name: /^Developer/ })).toBeChecked()
    await expect(
      form.getByRole('textbox', { name: 'Send alerts to' }),
    ).toHaveValue('billing@northstar.example')
    await expect(name).not.toHaveAttribute('aria-invalid', 'true')
    await expect(form.locator('.settings-summary')).toHaveCount(0)
    await expect(form.getByRole('status').filter({ hasText: /\S/ })).toHaveText(
      'Changes discarded.',
    )
  })

  test('saves asynchronously with a loading state and a toast, and reset keeps the save', async ({
    page,
    docsUrl,
  }) => {
    const form = await openSettings(page, docsUrl)
    const name = form.getByRole('textbox', { name: 'Workspace name' })
    const save = form.getByRole('button', { name: 'Save settings' })
    const toasts = page.getByRole('region', { name: 'Notifications' })

    await name.fill('Northstar Studio EU')
    await form
      .getByRole('textbox', { name: 'Invite members' })
      .fill('omar@northstar.example')
    await form.getByRole('textbox', { name: 'Invite members' }).press('Enter')
    await save.press('Enter')

    // Busy while the simulated request runs, then a toast confirms it.
    await expect(form).toHaveAttribute('aria-busy', 'true')
    await expect(save).toHaveAttribute('aria-busy', 'true')
    await expect(
      toasts.getByText('Settings saved', { exact: true }),
    ).toBeVisible()
    await expect(
      toasts.getByText('Northstar Studio EU is up to date.'),
    ).toBeVisible()
    await expect(form).not.toHaveAttribute('aria-busy', 'true')
    await expect(save).not.toHaveAttribute('aria-busy', 'true')

    // Reset now returns to the saved values, not the first defaults.
    await name.fill('Something else')
    await form.getByRole('button', { name: 'Reset' }).press('Enter')
    await expect(name).toHaveValue('Northstar Studio EU')
  })

  test('reset restores the logo from the last save', async ({
    page,
    docsUrl,
  }) => {
    const form = await openSettings(page, docsUrl)
    const picker = form.locator('input[type="file"]')
    const files = form.getByRole('list', { name: 'Logo file' })
    const reset = form.getByRole('button', { name: 'Reset' })
    const png = (name: string) => ({
      name,
      mimeType: 'image/png',
      buffer: Buffer.from('89504e470d0a1a0a', 'hex'),
    })

    // Before any save, Reset drops an unsaved logo.
    await picker.setInputFiles(png('draft.png'))
    await expect(files.getByRole('listitem')).toHaveText([/draft\.png/])
    await reset.press('Enter')
    await expect(files.getByRole('listitem')).toHaveCount(0)

    // A saved logo becomes part of what Reset restores.
    await picker.setInputFiles(png('northstar.png'))
    await form.getByRole('button', { name: 'Save settings' }).press('Enter')
    await expect(
      page
        .getByRole('region', { name: 'Notifications' })
        .getByText('Settings saved', { exact: true }),
    ).toBeVisible()
    await form
      .getByRole('button', { name: 'Remove northstar.png' })
      .press('Enter')
    await picker.setInputFiles(png('other.png'))
    await expect(files.getByRole('listitem')).toHaveText([/other\.png/])
    await reset.press('Enter')
    await expect(files.getByRole('listitem')).toHaveText([/northstar\.png/])
  })

  test('reset during a save cancels it, so the discarded values never land', async ({
    page,
    docsUrl,
  }) => {
    const form = await openSettings(page, docsUrl)
    const name = form.getByRole('textbox', { name: 'Workspace name' })
    const save = form.getByRole('button', { name: 'Save settings' })
    const toasts = page.getByRole('region', { name: 'Notifications' })

    await name.fill('Discarded name')
    await save.press('Enter')
    await expect(save).toHaveAttribute('aria-busy', 'true')
    await form.getByRole('button', { name: 'Reset' }).press('Enter')
    await expect(name).toHaveValue('Northstar Studio')
    await expect(save).not.toHaveAttribute('aria-busy', 'true')

    // Outlast the simulated save: nothing may be stored or announced.
    await page.waitForTimeout(1500)
    await expect(
      toasts.getByText('Settings saved', { exact: true }),
    ).toHaveCount(0)
    await expect(name).toHaveValue('Northstar Studio')
    // Reset again: the baseline is still the old save, not the discarded one.
    await name.fill('Another edit')
    await form.getByRole('button', { name: 'Reset' }).press('Enter')
    await expect(name).toHaveValue('Northstar Studio')
    await expect(form.getByRole('status').filter({ hasText: /\S/ })).toHaveText(
      'Changes discarded.',
    )
  })

  test('confirms Delete workspace in a dialog without deleting anything', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openSettings(page, docsUrl)
    const opener = page.getByRole('button', { name: 'Delete workspace…' })
    await opener.press('Enter')
    const dialog = page.getByRole('dialog', {
      name: 'Delete Northstar Studio?',
    })
    await expect(dialog).toBeVisible()
    const confirm = dialog.getByRole('button', { name: 'Delete workspace' })
    await expect(confirm).toBeDisabled()
    await expectNoAxeViolations(page)
    await dialog
      .getByRole('textbox', { name: 'Workspace handle' })
      .fill('northstar')
    await confirm.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
    await expect(
      page
        .getByRole('region', { name: 'Notifications' })
        .getByText('Workspace not deleted', { exact: true }),
    ).toBeVisible()
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`fits 390px with every flagship theme in ${mode} mode`, async ({
      page,
      docsUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
      const form = await openSettings(page, docsUrl)
      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )
      // Show the error states too, so their contrast is scanned.
      await form.getByRole('textbox', { name: 'Workspace name' }).fill('')
      await form.getByRole('button', { name: 'Save settings' }).press('Enter')
      await expect(form.locator('.settings-summary')).toBeVisible()
      const themes = page
        .getByRole('group', { name: 'Example preview' })
        .getByRole('radiogroup', { name: 'Theme' })
      for (const theme of ['Default', 'Calm', 'Vibrant', 'Mono']) {
        await themes.getByRole('radio', { name: theme, exact: true }).check()
        await expect(page.locator('html')).toHaveAttribute(
          'data-ghost-theme',
          theme.toLowerCase(),
        )
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(390)
        await expectNoAxeViolations(page, { include: '.settings-gallery' })
      }
    })

    test(`renders the ${mode} showcase @visual`, async ({ page, docsUrl }) => {
      await page.setViewportSize(
        mode === 'light'
          ? { width: 1280, height: 2400 }
          : { width: 390, height: 3200 },
      )
      await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
      await openSettings(page, docsUrl)
      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => {
        window.scrollTo(0, 0)
      })
      await expect(page.locator('.settings-gallery')).toHaveScreenshot(
        `workspace-settings-${mode}.png`,
      )
    })
  }
})
