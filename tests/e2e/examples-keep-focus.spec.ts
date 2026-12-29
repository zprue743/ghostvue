import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * A button that turns itself off, or goes away, when it is pressed must not
 * take keyboard focus with it. Readers copy these examples, so the buttons use
 * `aria-disabled`, or the example moves focus to something that stays.
 */

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

async function press(target: Locator, key = 'Enter'): Promise<void> {
  await target.focus()
  await target.press(key)
}

interface Case {
  id: GhostExampleId
  name: string
  /** Brings the example to where one press turns the button off. */
  prepare?: (page: Page) => Promise<void>
}

const edit = (page: Page) =>
  press(page.getByRole('checkbox', { name: /^NOT/ }).first(), 'Space')

const cases: readonly Case[] = [
  { id: 'query-builder/issue-triage', name: 'Reset', prepare: edit },
  { id: 'query-builder/shared-filter', name: 'Reset', prepare: edit },
  { id: 'query-builder/themed-saved-filters', name: 'Reset', prepare: edit },
  { id: 'query-builder/themed-issue-report', name: 'Reset', prepare: edit },
  { id: 'query-builder/themed-custom-editor', name: 'Reset', prepare: edit },
  {
    id: 'query-builder/text-filter',
    name: 'Reset',
    prepare: async (page) => {
      await press(button(page, 'Apply filter'))
      await edit(page)
    },
  },
  {
    id: 'listbox/mail-list-multiple',
    name: 'Archive',
    prepare: (page) => press(page.getByRole('option').first(), 'Space'),
  },
  {
    id: 'meter/storage-quota',
    name: 'Delete 5 GB',
    prepare: async (page) => {
      // From 38 GB, one press before the last.
      for (let times = 0; times < 6; times += 1) {
        await press(button(page, 'Delete 5 GB'))
      }
    },
  },
  {
    id: 'stepper/basic',
    name: 'Back',
    prepare: (page) => press(button(page, 'Next')),
  },
  { id: 'slider/price-filter', name: 'Any price' },
  {
    id: 'progress/upload-queue',
    name: 'Reset',
    prepare: (page) => press(button(page, 'Advance +15%')),
  },
  { id: 'data-table/csv-export', name: 'Delete issue 58 on the server' },
  {
    id: 'board/sprint-planning',
    name: 'Teammate moves Fix login to Sprint 12',
  },
  {
    id: 'board/schedule-round-trip',
    name: "Teammate renames Maya's Fix login card",
  },
  {
    id: 'diff/review-actions',
    name: 'Start again',
    prepare: async (page) => {
      const accept = page.getByRole('button', { name: /^Accept change/ })
      const count = await accept.count()
      expect(count).toBeGreaterThan(0)
      for (let index = 0; index < count; index += 1) {
        await press(accept.nth(index))
        await expect(accept.nth(index)).toHaveAttribute('aria-pressed', 'true')
      }
      await press(button(page, 'Submit review'))
    },
  },
]

test.describe('Example buttons keep focus', () => {
  for (const { id, name, prepare } of cases) {
    test(`${id}: ${name}`, async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, id)
      await prepare?.(page)
      const target = button(page, name)
      // Start again takes over the button of Submit review, so its name
      // changes back when it is pressed.
      const element = await target.elementHandle()
      await expect(target).toBeEnabled()
      await press(target)
      await expect
        .poll(() => element.getAttribute('aria-disabled'))
        .toBe('true')
      expect(
        await element.evaluate((node) => node === document.activeElement),
      ).toBe(true)
    })
  }

  test('data-table/themed-invoices: Mark paid, with a paid invoice selected', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/themed-invoices',
    )
    const paid = page
      .getByRole('row')
      .filter({ hasText: 'Paid' })
      .getByRole('checkbox')
      .first()
    await press(paid, 'Space')
    await expect(page.getByText('3 selected')).toBeVisible()
    const markPaid = button(page, 'Mark paid')
    await press(markPaid)
    await expect(page.getByText('1 selected')).toBeVisible()
    await expect(markPaid).toHaveAttribute('aria-disabled', 'true')
    await expect(markPaid).toBeFocused()
  })

  test('form/nested-webhooks: Remove goes away with its row', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'form/nested-webhooks')
    const remove = button(page, 'Remove')
    await press(button(page, 'Add endpoint'))
    await expect(remove).toHaveCount(3)
    await press(remove.last())
    await expect(remove).toHaveCount(2)
    await expect(button(page, 'Add endpoint')).toBeFocused()
    await press(remove.last())
    await expect(remove).toHaveCount(0)
    await expect(button(page, 'Add endpoint')).toBeFocused()
  })

  test('listbox/mail-list: Archive, until the inbox is empty', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'listbox/mail-list')
    const archive = button(page, 'Archive')
    const messages = page.getByRole('option')
    await archive.focus()
    for (let left = await messages.count(); left > 0; left -= 1) {
      await page.keyboard.press('Enter')
      await expect(messages).toHaveCount(left - 1)
      await expect(archive).toBeFocused()
    }
    await expect(archive).toHaveAttribute('aria-disabled', 'true')
  })

  test('file-upload/button-only: the only file moves focus to Remove, and back', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'file-upload/button-only')
    const trigger = button(page, 'Choose avatar')
    const chooser = page.waitForEvent('filechooser')
    await press(trigger)
    await (
      await chooser
    ).setFiles({
      name: 'me.png',
      mimeType: 'image/png',
      buffer: Buffer.from('x'),
    })
    const remove = page.getByRole('button', { name: /^Remove/ })
    await expect(trigger).toBeDisabled()
    await expect(remove).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(trigger).toBeFocused()
  })

  test('visually-hidden/icon-name: Delete hands focus to the result', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'visually-hidden/icon-name',
    )
    await press(button(page, 'Delete Q3 revenue'))
    await expect(page.getByText('Report deleted.')).toBeFocused()
  })
})
