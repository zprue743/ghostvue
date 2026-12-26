import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect, waitForHydration } from '../support/docs'

/*
 * One invoice action definition feeds the action row, the row menu, the
 * command palette and the drawer. These tests take the permission away while
 * a surface is open. The View only switch is clicked from script because the
 * change stands for one that arrives from a server: focus stays in the surface.
 */
const builds = [
  { name: 'themed', path: '/examples/billing', gallery: '.billing-gallery' },
  {
    name: 'headless',
    path: '/examples/billing-headless',
    gallery: '.ledger-gallery',
  },
] as const

function billing(page: Page) {
  const table = page.getByRole('table', { name: 'Invoices', exact: true })
  return {
    table,
    viewOnly: page.locator('[role="switch"][id$="-view-only"]'),
    menu: page.getByRole('menu'),
    palette: page.getByRole('dialog', { name: 'Commands' }),
    commands: page.getByRole('button', { name: 'Commands', exact: true }),
    bulk: page.getByRole('toolbar', { name: 'Selected invoice actions' }),
    refused: page
      .getByRole('region', { name: 'Notifications' })
      .getByText('You have view-only access to invoices.'),
    select: (id: string) =>
      table.getByRole('checkbox', { name: `Select row ${id}` }).check(),
    actionsFor: (id: string) =>
      table.getByRole('button', { name: `Actions for ${id}`, exact: true }),
    status: (id: string, status: string) =>
      table
        .getByRole('row', { name: new RegExp(id) })
        .getByText(status, { exact: true }),
  }
}

async function revoke(viewOnly: Locator): Promise<void> {
  await viewOnly.evaluate((node: HTMLElement) => {
    node.click()
  })
}

/**
 * Takes the permission away and activates `item` in one task, before Vue can
 * render the item as disabled.
 */
async function revokeThenClick(item: Locator): Promise<void> {
  await item.evaluate((node: HTMLElement) => {
    document
      .querySelector<HTMLElement>('[role="switch"][id$="-view-only"]')
      ?.click()
    node.click()
  })
}

for (const build of builds) {
  test.describe(`billing action permissions, ${build.name} build`, () => {
    test.beforeEach(async ({ page, docsUrl }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${docsUrl}${build.path}`)
      await expect(billing(page).table).toBeVisible()
      await waitForHydration(page)
    })

    test('runs the selection from the command palette and returns focus @cross-browser', async ({
      page,
    }) => {
      const app = billing(page)
      const options = app.palette.getByRole('option')
      await app.commands.press('Enter')
      await expect(app.palette.getByRole('combobox')).toBeFocused()
      await expect(options).toHaveText(['Export CSV'])
      await page.keyboard.press('Escape')
      await expect(app.commands).toBeFocused()

      await page
        .getByRole('searchbox', { name: 'Search invoices' })
        .fill('INV-1038')
      await app.select('INV-1038')
      await app.commands.press('Enter')
      await expect(options).toHaveText([
        'Send reminder',
        'Mark paid',
        'Download PDF',
        'Export CSV',
      ])
      await expectNoAxeViolations(page, { include: '[role="dialog"]' })
      await page.keyboard.type('mark')
      await expect(options).toHaveText(['Mark paid'])
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(app.palette).toBeHidden()
      await expect(app.commands).toBeFocused()
      await expect(app.status('INV-1038', 'Paid')).toBeVisible()

      // Refund confirms in the dialog, which hands focus back to Commands.
      await app.commands.press('Enter')
      await expect(options).toHaveText([
        'Download PDF',
        'Refund…',
        'Export CSV',
      ])
      await page.keyboard.type('refund')
      await expect(options).toHaveText(['Refund…'])
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Refund INV-1038?' })
      await expect(
        dialog.getByRole('textbox', { name: 'Refund reason' }),
      ).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(app.commands).toBeFocused()
      await expect(app.status('INV-1038', 'Paid')).toBeVisible()
    })

    test('turns an open row menu off when the permission is revoked @cross-browser', async ({
      page,
    }) => {
      const app = billing(page)
      const markPaid = app.menu.getByRole('menuitem', { name: 'Mark paid' })
      await app.actionsFor('INV-1049').press('Enter')
      await expect(markPaid).toBeFocused()
      await revoke(app.viewOnly)
      await expect(markPaid).toHaveAttribute('aria-disabled', 'true')
      await page.keyboard.press('Enter')
      await expect(app.status('INV-1049', 'Draft')).toBeVisible()
      await expectNoAxeViolations(page, {
        include: [build.gallery, '[role="menu"]'],
      })

      // Reading actions still work for a viewer.
      const download = app.menu.getByRole('menuitem', { name: 'Download PDF' })
      await page.keyboard.press('ArrowDown')
      await expect(download).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(app.menu).toBeHidden()
      await expect(app.actionsFor('INV-1049')).toBeFocused()
    })

    test('turns an open command palette off when the permission is revoked', async ({
      page,
    }) => {
      const app = billing(page)
      await app.select('INV-1049')
      await app.commands.press('Enter')
      const markPaid = app.palette.getByRole('option', { name: 'Mark paid' })
      await expect(markPaid).toBeVisible()
      await revoke(app.viewOnly)
      await expect(markPaid).toHaveAttribute('aria-disabled', 'true')
      await page.keyboard.type('mark')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(app.palette).toBeVisible()
      await expect(app.palette.getByRole('combobox')).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(app.status('INV-1049', 'Draft')).toBeVisible()
    })

    test('turns the action row, its shortcut and the drawer off for a viewer', async ({
      page,
    }) => {
      const app = billing(page)
      await app.select('INV-1049')
      const markPaid = app.bulk.getByRole('button', { name: 'Mark paid' })
      await markPaid.focus()
      await revoke(app.viewOnly)
      await expect(markPaid).toHaveAttribute('aria-disabled', 'true')
      await expect(markPaid).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(app.refused).toHaveCount(1)
      await page.keyboard.press('m')
      await expect(app.refused).toHaveCount(2)
      await page.keyboard.press('ArrowRight')
      await expect(
        app.bulk.getByRole('button', { name: 'Clear selection' }),
      ).toBeFocused()

      await app.table
        .getByRole('button', { name: 'INV-1049', exact: true })
        .click()
      const drawer = page.getByRole('dialog', { name: 'Invoice INV-1049' })
      const pay = drawer.getByRole('button', { name: 'Mark paid' })
      await expect(pay).toHaveAttribute('aria-disabled', 'true')
      await pay.press('Enter')
      await expect(pay).toBeFocused()
      await expect(app.refused).toHaveCount(3)
      await page.keyboard.press('Escape')
      await expect(app.status('INV-1049', 'Draft')).toBeVisible()
    })

    for (const surface of ['action row', 'row menu', 'palette'] as const) {
      test(`refuses a press that beats the re-render, ${surface}`, async ({
        page,
      }) => {
        const app = billing(page)
        let item: Locator
        if (surface === 'row menu') {
          await app.actionsFor('INV-1049').press('Enter')
          item = app.menu.getByRole('menuitem', { name: 'Mark paid' })
        } else {
          await app.select('INV-1049')
          item = app.bulk.getByRole('button', { name: 'Mark paid' })
          if (surface === 'palette') {
            await app.commands.press('Enter')
            item = app.palette.getByRole('option', { name: 'Mark paid' })
          }
        }
        await expect(item).toBeVisible()
        await expect(item).not.toHaveAttribute('aria-disabled', 'true')
        await revokeThenClick(item)
        await expect(app.refused).toHaveCount(1)
        await expect(app.menu).toBeHidden()
        await expect(app.palette).toBeHidden()
        await expect(app.status('INV-1049', 'Draft')).toBeVisible()
      })
    }

    test('refuses a refund whose permission went away while it was confirming', async ({
      page,
    }) => {
      const app = billing(page)
      await app.actionsFor('INV-1050').press('Enter')
      await app.menu.getByRole('menuitem', { name: 'Refund…' }).press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Refund INV-1050?' })
      await dialog
        .getByRole('textbox', { name: 'Refund reason' })
        .fill('Duplicate payment')
      await revoke(app.viewOnly)
      await dialog
        .getByRole('button', { name: 'Confirm refund' })
        .press('Enter')
      await expect(dialog).toBeHidden()
      await expect(app.refused).toHaveCount(1)
      await expect(app.status('INV-1050', 'Paid')).toBeVisible()
      await expect(app.actionsFor('INV-1050')).toBeFocused()
    })
  })
}
