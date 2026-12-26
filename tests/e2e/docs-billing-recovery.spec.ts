import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * The recovery section on the billing page talks to a mock server whose
 * conditions are controls on the page. "Hold server answers" makes the slow
 * cases exact: nothing is answered until it is switched off, and then the
 * newest question is answered first.
 */

type NextChange =
  'Fails once' | 'A colleague gets there first' | 'My permission is taken away'

async function openRecovery(page: Page, docsUrl: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${docsUrl}/examples/billing`)
  const section = page.getByRole('region', { name: 'When the server says no' })
  await expect(section.getByRole('status')).toHaveText('2,300 unpaid invoices')
  return section
}

async function chooseNextChange(
  page: Page,
  section: Locator,
  label: NextChange,
) {
  const select = section.getByRole('combobox', { name: 'Next change' })
  await select.press('Enter')
  await expect(page.getByRole('option', { name: label })).toBeVisible()
  await page.keyboard.type(label.slice(0, 4))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(select).toContainText(label)
}

/** Every request the server received that is not a page load, newest first. */
function changes(section: Locator): Locator {
  return section
    .getByRole('list', { name: 'What the server received' })
    .getByRole('listitem')
    .filter({ hasNotText: /^Load / })
}

/** Opens the billing email dialog from the keyboard and types a new email. */
async function typeNewEmail(page: Page, section: Locator, email: string) {
  const edit = section.getByRole('button', {
    name: 'Edit the billing email of INV-2002',
  })
  await edit.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', {
    name: 'Billing email for INV-2002',
  })
  const field = dialog.getByRole('textbox', { name: 'Billing email' })
  await expect(field).toBeFocused()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(email)
  return { dialog, edit, field }
}

function notifications(page: Page): Locator {
  return page.getByRole('region', { name: 'Notifications' })
}

function undoButton(page: Page): Locator {
  return notifications(page).getByRole('button', {
    name: /^(Undo|Try undo again)$/,
  })
}

test.describe('Billing recovery section', () => {
  test('a bulk action waits for the new filter and covers only its confirmed count @cross-browser', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    const hold = section.getByRole('switch', { name: 'Hold server answers' })
    const pageBox = section.getByRole('checkbox', {
      name: 'Select all invoices on this page',
    })
    await pageBox.focus()
    await page.keyboard.press('Space')
    await section
      .getByRole('button', { name: 'Select all 2,300 unpaid invoices' })
      .press('Enter')
    await expect(section.getByText('2,300 selected')).toBeVisible()

    // The second unpaid page, then the disputed invoices, both unanswered.
    await hold.press('Space')
    await section
      .getByRole('navigation', { name: 'Invoice reminders pages' })
      .getByRole('button', { name: 'Page 2', exact: true })
      .press('Enter')
    await section.getByRole('button', { name: 'Disputed' }).press('Enter')
    await expect(section.getByRole('status')).toHaveText(
      'Loading disputed invoices…',
    )
    // The 2,300 belonged to the other filter, so nothing can act on them.
    await expect(section.getByText('2,300 selected')).toHaveCount(0)
    await expect(
      section.getByRole('button', { name: 'Pause reminders' }),
    ).toHaveCount(0)

    // The newest answer comes first; the older one must not replace it.
    await hold.press('Space')
    await expect(section.getByRole('status')).toHaveText(
      '140 disputed invoices',
    )
    await expect(
      section.getByRole('cell', { name: 'INV-4301', exact: true }),
    ).toBeVisible()

    await pageBox.focus()
    await page.keyboard.press('Space')
    await section
      .getByRole('button', { name: 'Select all 140 disputed invoices' })
      .press('Enter')
    const pause = section.getByRole('button', { name: 'Pause reminders' })
    await pause.focus()
    await hold.press('Space')
    await pause.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(pause).toBeFocused()
    await expect(changes(section)).toHaveText([
      /Pause reminders for all 140 disputed invoices.*Waiting/,
    ])

    // Leaving one out while the server works is a newer selection.
    await section
      .getByRole('checkbox', { name: 'Select invoice INV-4303' })
      .press('Space')
    await expect(section.getByText('139 selected')).toBeVisible()
    await hold.press('Space')
    await expect(changes(section)).toHaveText([/140 disputed.*Done/])
    await expect(
      notifications(page).getByText('Reminders paused for 140 invoices'),
    ).toBeVisible()
    await expect(section.getByText('139 selected')).toBeVisible()
  })

  test('a failed bulk action keeps the selection and its button retries @cross-browser', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    await chooseNextChange(page, section, 'Fails once')
    const first = section.getByRole('checkbox', {
      name: 'Select invoice INV-2001',
    })
    await first.press('Space')
    const pause = section.getByRole('button', { name: 'Pause reminders' })
    await pause.focus()
    await page.keyboard.press('Enter')
    await expect(section.getByRole('alert')).toContainText(
      'The server did not respond',
    )
    await expect(pause).toBeFocused()
    await expect(first).toBeChecked()

    // Picked while the retry is on its way, so it is not part of it.
    const hold = section.getByRole('switch', { name: 'Hold server answers' })
    await hold.press('Space')
    await pause.press('Enter')
    const second = section.getByRole('checkbox', {
      name: 'Select invoice INV-2002',
    })
    await second.press('Space')
    await hold.press('Space')
    await expect(first).not.toBeChecked()
    await expect(second).toBeChecked()
    await expect(section.getByRole('alert')).toHaveCount(0)
    await expect(changes(section)).toHaveText([
      /1 selected invoices.*Done/,
      /1 selected invoices.*Failed/,
    ])
    await expect(section.getByRole('row', { name: /INV-2001/ })).toContainText(
      'Paused',
    )
    await expect(
      section.getByRole('row', { name: /INV-2002/ }),
    ).not.toContainText('Paused')
  })

  test('a list that changed on the server refuses the old total', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    await chooseNextChange(page, section, 'A colleague gets there first')
    await section
      .getByRole('checkbox', { name: 'Select all invoices on this page' })
      .press('Space')
    await section
      .getByRole('button', { name: 'Select all 2,300 unpaid invoices' })
      .press('Enter')
    const pause = section.getByRole('button', { name: 'Pause reminders' })
    await pause.focus()
    await page.keyboard.press('Enter')
    await expect(section.getByRole('alert')).toContainText(
      'Changed by someone else',
    )
    await expect(section.getByText('2,299 selected')).toBeVisible()
    await expect(pause).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(
      notifications(page).getByText('Reminders paused for 2,299 invoices'),
    ).toBeVisible()
  })

  test('an invoice that is gone leaves the selection, so the retry works', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    await chooseNextChange(page, section, 'A colleague gets there first')
    for (const id of ['INV-2001', 'INV-2002'])
      await section
        .getByRole('checkbox', { name: `Select invoice ${id}` })
        .press('Space')
    const pause = section.getByRole('button', { name: 'Pause reminders' })
    await pause.focus()
    await page.keyboard.press('Enter')
    await expect(section.getByRole('alert')).toContainText(
      '1 invoice you selected was settled',
    )
    await expect(section.getByText('1 selected', { exact: true })).toBeVisible()
    await expect(section.getByRole('row', { name: /INV-2002/ })).toHaveCount(0)
    await expect(pause).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(
      notifications(page).getByText('Reminders paused for 1 invoice'),
    ).toBeVisible()
  })

  test('a failed save is retried inside the dialog by keyboard @cross-browser', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    await chooseNextChange(page, section, 'Fails once')
    const { dialog, edit, field } = await typeNewEmail(
      page,
      section,
      'ap@fieldwork.example',
    )
    // Tab past Cancel to Save, then press it twice.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const save = dialog.getByRole('button', { name: 'Save email' })
    await expect(save).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(field).not.toBeEditable()
    await page.keyboard.press('Enter')

    const retry = dialog.getByRole('button', { name: 'Try again' })
    await expect(dialog.getByRole('alert')).toContainText('Nothing was changed')
    await expect(retry).toBeFocused()
    await expect(field).toHaveValue('ap@fieldwork.example')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(edit).toBeFocused()
    await expect(section.getByRole('row', { name: /INV-2002/ })).toContainText(
      'ap@fieldwork.example',
    )
    await expect(changes(section)).toHaveText([
      /INV-2002.*Done/,
      /INV-2002.*Failed/,
    ])
  })

  test('a save against a stale invoice shows the newer value before replacing it', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    await chooseNextChange(page, section, 'A colleague gets there first')
    const { dialog, field } = await typeNewEmail(
      page,
      section,
      'ap@fieldwork.example',
    )
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('alert')).toContainText(
      'The billing email is now finance@fieldwork.example.',
    )
    await expect(field).toBeFocused()
    await expect(field).toHaveValue('ap@fieldwork.example')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(section.getByRole('row', { name: /INV-2002/ })).toContainText(
      'ap@fieldwork.example',
    )
  })

  test('a permission taken away keeps the draft, and the save works once it is back @cross-browser', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    await chooseNextChange(page, section, 'My permission is taken away')
    const { dialog, edit, field } = await typeNewEmail(
      page,
      section,
      'ap@fieldwork.example',
    )
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('alert')).toContainText(
      'You no longer have permission',
    )
    await expect(field).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(edit).toBeFocused()
    await expect(section.getByRole('row', { name: /INV-2002/ })).toContainText(
      'accounts@fieldwork.example',
    )

    const permission = section.getByRole('switch', {
      name: 'I can edit invoices',
    })
    await expect(permission).not.toBeChecked()
    await permission.press('Space')
    await edit.press('Enter')
    await expect(field).toHaveValue('ap@fieldwork.example')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(changes(section)).toHaveText([
      /INV-2002.*Done/,
      /INV-2002.*Refused/,
    ])
  })

  test('Undo sends one request, survives a refusal and gives focus back @cross-browser', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    const { dialog, edit } = await typeNewEmail(
      page,
      section,
      'ap@fieldwork.example',
    )
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()

    const permission = section.getByRole('switch', {
      name: 'I can edit invoices',
    })
    await permission.press('Space')
    const undo = undoButton(page)
    await edit.focus()
    await undo.focus()
    await page.keyboard.press('Enter')
    await expect(undo).toHaveText('Try undo again')
    await expect(undo).toBeFocused()
    // The toast changes in place, so the refusal has to be announced again.
    await expect(
      page.getByText(/^Not undone You no longer have permission\./),
    ).toBeAttached()

    await permission.press('Space')
    await edit.focus()
    await undo.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(undo).toBeHidden()
    await expect(edit).toBeFocused()
    await expect(section.getByRole('row', { name: /INV-2002/ })).toContainText(
      'accounts@fieldwork.example',
    )
    await expect(changes(section)).toHaveText([
      /Undo.*Done/,
      /Undo.*Refused/,
      /INV-2002.*Done/,
    ])
  })

  test('Undo never overwrites a change someone else made since', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    const { dialog, edit } = await typeNewEmail(
      page,
      section,
      'ap@fieldwork.example',
    )
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await chooseNextChange(page, section, 'A colleague gets there first')

    // Tab all the way from the invoice to the toast, as a keyboard user does.
    const undo = undoButton(page)
    await edit.focus()
    const previous = () =>
      page.evaluateHandle(() => document.activeElement as HTMLElement)
    let before = await previous()
    await expect(async () => {
      before = await previous()
      await page.keyboard.press('Tab')
      await expect(undo).toBeFocused({ timeout: 50 })
    }).toPass({ intervals: [0] })
    await page.keyboard.press('Enter')
    await expect(
      notifications(page).getByText('Someone changed it since.'),
    ).toBeVisible()
    await expect(undo).toBeHidden()
    // Focus is back where it was before the toasts, not lost to the page.
    await expect
      .poll(() => before.evaluate((node) => node === document.activeElement))
      .toBe(true)
    expect(await before.evaluate((node) => node === document.body)).toBe(false)
    await expect(section.getByRole('row', { name: /INV-2002/ })).toContainText(
      'finance@fieldwork.example',
    )
  })

  test('has no axe violations with a failed action, a failed save or an Undo toast', async ({
    page,
    docsUrl,
  }) => {
    const section = await openRecovery(page, docsUrl)
    await chooseNextChange(page, section, 'Fails once')
    await section
      .getByRole('checkbox', { name: 'Select invoice INV-2001' })
      .press('Space')
    await section
      .getByRole('button', { name: 'Pause reminders' })
      .press('Enter')
    await expect(section.getByRole('alert')).toBeVisible()
    await expectNoAxeViolations(page, { include: '.billing-recovery' })

    await chooseNextChange(page, section, 'Fails once')
    const { dialog } = await typeNewEmail(page, section, 'ap@fieldwork.example')
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('alert')).toBeVisible()
    await expectNoAxeViolations(page, { include: '.billing-email' })
    await dialog.getByRole('button', { name: 'Try again' }).press('Enter')
    await expect(dialog).toBeHidden()
    await expect(
      notifications(page).getByText('Billing email changed for INV-2002'),
    ).toBeVisible()
    await expectNoAxeViolations(page, { include: '[data-ghost-toast]' })
  })
})
