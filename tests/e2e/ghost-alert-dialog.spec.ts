import type { Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostAlertDialog browser evidence (docs/components/alert-dialog-spec.md,
 * "Test plan"), on the registered examples.
 */

const WORKSPACE = 'alert-dialog/delete-workspace' satisfies GhostExampleId
const FAILURE = 'alert-dialog/failed-request' satisfies GhostExampleId
const TYPED = 'alert-dialog/type-to-confirm' satisfies GhostExampleId
const ROWS = 'alert-dialog/table-row' satisfies GhostExampleId
const HEADLESS = 'alert-dialog/headless' satisfies GhostExampleId

const dialog = (page: Page) => page.getByRole('alertdialog')

test.describe('GhostAlertDialog @component:GhostAlertDialog', () => {
  test('keyboard: opens on Cancel, keeps Tab inside, and Escape, Enter and Space cancel @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, WORKSPACE)
    const trigger = preview.getByRole('button', { name: 'Delete workspace' })
    const surface = dialog(page)
    const cancel = surface.getByRole('button', { name: 'Cancel' })
    const confirm = surface.getByRole('button', { name: 'Delete workspace' })

    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(cancel).toBeFocused()
    await expectNoAxeViolations(page)
    await expect(surface).toHaveAccessibleName('Delete workspace?')
    await expect(surface).toHaveAccessibleDescription(
      'This removes 12 projects and cannot be undone.',
    )

    await page.keyboard.press('Tab')
    await expect(confirm).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(cancel).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(confirm).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(surface).toHaveCount(0)
    await expect(trigger).toBeFocused()

    for (const key of ['Enter', 'Space']) {
      await page.keyboard.press('Enter')
      await expect(cancel).toBeFocused()
      await page.keyboard.press(key)
      await expect(surface).toHaveCount(0)
      await expect(trigger).toBeFocused()
    }
    await expect(preview.getByRole('status')).toHaveText('')
  })

  test('keyboard: one confirmation runs once, and nothing closes the dialog while it runs @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, WORKSPACE)
    const trigger = preview.getByRole('button', { name: 'Delete workspace' })
    const surface = dialog(page)
    const cancel = surface.getByRole('button', { name: 'Cancel' })
    const confirm = surface.getByRole('button', { name: 'Delete workspace' })

    await trigger.focus()
    await page.keyboard.press('Space')
    await expect(cancel).toBeFocused()
    const width = (await confirm.boundingBox())?.width
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await page.keyboard.press('Escape')
    await expect(surface).toHaveAttribute('data-pending', '')
    await expect(surface.getByRole('status')).toHaveText(
      'Deleting the workspace',
    )
    await expect(confirm).toBeFocused()
    await expect(confirm).toHaveAttribute('aria-disabled', 'true')
    await expect(cancel).toHaveAttribute('aria-disabled', 'true')
    expect((await confirm.boundingBox())?.width).toBeCloseTo(width ?? 0, 0)

    await expect(surface).toHaveCount(0)
    await expect(preview.getByRole('status')).toHaveText('Workspace deleted.')
    await expect(trigger).toBeFocused()
  })

  test('a failure keeps the dialog open with focus on confirm, and the next press works @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, FAILURE)
    await preview.getByRole('button', { name: 'End plan' }).click()
    const surface = dialog(page)
    const confirm = surface.getByRole('button', { name: 'End plan' })
    const alert = surface.getByRole('alert')
    await expect(alert).toBeAttached()
    await expect(alert).toHaveText('')

    // A pointer double click is one confirmation.
    await confirm.dblclick()
    await surface.getByRole('button', { name: 'Keep plan' }).click({
      // Playwright waits for aria-disabled to go away; a user does not.
      force: true,
    })
    await expect(surface).toHaveAttribute('data-pending', '')
    await expect(alert).toHaveText(
      'The billing service did not answer. Your plan has not changed. Try again.',
    )
    await expect(confirm).toBeVisible()
    await expectNoAxeViolations(page)

    await confirm.focus()
    await page.keyboard.press('Enter')
    await expect(alert).toHaveText('')
    await expect(surface).toHaveCount(0)
    await expect(preview.getByRole('status')).toHaveText(
      'Your plan ends on March 31.',
    )
  })

  test('a click leaves focus on the confirm button, so a key retries @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, FAILURE)
    await preview.getByRole('button', { name: 'End plan' }).click()
    const surface = dialog(page)
    const confirm = surface.getByRole('button', { name: 'End plan' })
    await confirm.click()
    await expect(surface.getByRole('alert')).toHaveText(/Try again/)
    await expect(confirm).toBeFocused()
    await page.keyboard.press('Space')
    await expect(surface).toHaveCount(0)
  })

  test('a press on the backdrop does nothing @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, WORKSPACE)
    await preview.getByRole('button', { name: 'Delete workspace' }).click()
    const surface = dialog(page)
    await expect(surface).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(surface).toHaveAttribute('data-state', 'open')
    await expect(surface.getByRole('button', { name: 'Cancel' })).toBeVisible()
  })

  test('typing the name unlocks the confirm button, and Enter in the field does not confirm @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, TYPED)
    await preview.getByRole('button', { name: 'Delete project' }).click()
    const surface = dialog(page)
    const field = surface.getByRole('textbox', {
      name: 'Type atlas-web to confirm',
    })
    const confirm = surface.getByRole('button', { name: 'Delete project' })
    await expect(field).toBeFocused()
    await expect(confirm).toHaveAttribute('aria-disabled', 'true')
    await expectNoAxeViolations(page)
    await confirm.focus()
    await page.keyboard.press('Enter')
    await expect(surface).toBeVisible()

    await field.focus()
    await page.keyboard.type('atlas-web')
    await expect(confirm).not.toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Enter')
    await expect(surface).toHaveAttribute('data-state', 'open')
    await confirm.focus()
    await page.keyboard.press('Enter')
    await expect(surface).toHaveCount(0)
    await expect(preview.getByRole('status')).toHaveText('Deleted atlas-web.')
  })

  test('from a menu item, Cancel returns to the menu button and a delete moves to a row that is left @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, ROWS)
    const surface = dialog(page)
    const menuOf = (name: string) =>
      preview.getByRole('button', { name: `Actions for ${name}` })
    const askToDelete = async (name: string) => {
      await menuOf(name).focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(surface).toHaveAccessibleName(`Delete the ${name} key?`)
      await expect(
        surface.getByRole('button', { name: 'Cancel' }),
      ).toBeFocused()
    }

    await askToDelete('Mobile app')
    await page.keyboard.press('Escape')
    await expect(surface).toHaveCount(0)
    await expect(menuOf('Mobile app')).toBeFocused()

    for (const [name, next] of [
      ['Mobile app', menuOf('Nightly reports')],
      ['Nightly reports', menuOf('Website')],
      ['Website', preview.getByText('API keys', { exact: true })],
    ] as const) {
      await askToDelete(name)
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
      await expect(surface).toHaveCount(0)
      await expect(menuOf(name)).toHaveCount(0)
      await expect(next).toBeFocused()
    }
  })

  test('the buttons sit at the inline end in LTR and RTL, and stack on a phone', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, WORKSPACE)
    await preview.getByRole('button', { name: 'Delete workspace' }).click()
    const surface = dialog(page)
    const boxes = () =>
      surface.evaluate((element) => {
        const rect = (selector: string) => {
          const { left, right, top, bottom } = (
            element.querySelector(selector) ?? element
          ).getBoundingClientRect()
          return { left, right, top, bottom }
        }
        return {
          row: rect('[data-part="actions"]'),
          cancel: rect('[data-part="cancel"]'),
          confirm: rect('[data-part="confirm"]'),
        }
      })

    const ltr = await boxes()
    expect(ltr.confirm.right).toBeCloseTo(ltr.row.right, 0)
    expect(ltr.cancel.right).toBeLessThan(ltr.confirm.left)

    await surface.evaluate((element) => {
      element.setAttribute('dir', 'rtl')
    })
    const rtl = await boxes()
    expect(rtl.confirm.left).toBeCloseTo(rtl.row.left, 0)
    expect(rtl.cancel.left).toBeGreaterThan(rtl.confirm.right)

    await page.setViewportSize({ width: 360, height: 640 })
    const phone = await boxes()
    expect(phone.confirm.top).toBeGreaterThanOrEqual(phone.cancel.bottom)
    expect(phone.cancel.left).toBeCloseTo(phone.row.left, 0)
    expect(phone.cancel.right).toBeCloseTo(phone.row.right, 0)
  })

  test('the headless dialog confirms a synchronous action', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADLESS)
    await expect(preview.getByText('3 messages')).toBeVisible()
    await preview.getByRole('button', { name: 'Clear messages' }).click()
    const surface = dialog(page)
    await expect(surface.getByRole('listitem')).toHaveCount(3)
    await expectNoAxeViolations(page)
    await surface.getByRole('button', { name: 'Clear messages' }).click()
    await expect(surface).toHaveCount(0)
    await expect(preview.getByText('0 messages')).toBeVisible()
  })
})
