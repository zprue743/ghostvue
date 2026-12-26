import { expect, test, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

const tag = '@component:GhostDatePicker'

let playground: Awaited<ReturnType<typeof startStaticServer>>

test.beforeAll(async () => {
  playground = await startStaticServer('apps/playground/dist')
})

test.afterAll(async () => {
  await playground.close()
})

async function openFixture(page: Page) {
  await page.goto(`${playground.url}/date-picker-presets.html`)
  await expect(page.getByLabel('Arrival')).toHaveValue('2026-11-02')
}

async function openExample(page: Page, id: string) {
  await page.goto(`${playground.url}/examples.html?id=date-picker/${id}`)
  await expect(page.locator('[data-ghost-date-picker]').first()).toBeVisible()
}

test.describe('GhostDatePicker presets', { tag }, () => {
  test('a refused preset keeps the dialog and the value, and says why once', async ({
    page,
  }) => {
    await openFixture(page)
    await page.getByRole('button', { name: 'Choose stay' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    // Counts what the live region says, not what it holds at the end.
    await dialog.getByRole('status').evaluate((status) => {
      const said: string[] = []
      Object.assign(window, { said })
      new MutationObserver(() => {
        if (status.textContent.trim()) {
          said.push(status.textContent.trim())
        }
      }).observe(status, {
        childList: true,
        characterData: true,
        subtree: true,
      })
    })
    await dialog.getByRole('button', { name: 'Whole month' }).click()

    await expect(page.getByTestId('result')).toHaveText('false')
    await expect(dialog.getByRole('status')).toHaveText(
      'Stays are limited to 14 nights',
    )
    expect(
      await page.evaluate(() => (window as unknown as { said: string[] }).said),
    ).toEqual(['Stays are limited to 14 nights'])
    await expect(dialog).toBeVisible()
    await expect(page.getByLabel('Arrival')).toHaveValue('2026-11-02')
    await expect(page.getByLabel('Departure')).toHaveValue('2026-11-04')
  })

  test('a refused preset beside a closed picker does not block its form', async ({
    page,
  }) => {
    await openFixture(page)
    await page.getByRole('button', { name: 'Whole month outside' }).click()
    await expect(page.getByTestId('result')).toHaveText('false')
    await expect(page.getByLabel('Arrival')).not.toHaveAttribute(
      'aria-invalid',
      'true',
    )
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByTestId('submitted')).toHaveText(
      '2026-11-02 to 2026-11-04',
    )
  })

  test(
    'focus returns to the trigger after a preset and to the input after clear',
    { tag: '@cross-browser' },
    async ({ page }) => {
      await openExample(page, 'presets')
      const trigger = page.getByRole('button', { name: 'Choose report period' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog')
      await expect(
        dialog.locator('[data-ghost-calendar-date]:focus'),
      ).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

      const preset = dialog.getByRole('button', { name: 'Last 7 days' })
      await preset.focus()
      await page.keyboard.press('Enter')
      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect(page.getByLabel('First day')).toHaveValue('2026-11-11')
      await expect(page.getByLabel('Last day')).toHaveValue('2026-11-17')

      const clear = page.getByRole('button', { name: 'Clear dates' })
      await clear.focus()
      await page.keyboard.press('Enter')
      await expect(clear).toHaveCount(0)
      await expect(page.getByLabel('First day')).toBeFocused()
      await expect(page.getByLabel('First day')).toHaveValue('')
    },
  )

  test('presets come before the calendar in Tab order and clear the close button', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await openExample(page, 'presets')
    await page.getByRole('button', { name: 'Choose report period' }).click()
    const dialog = page.getByRole('dialog')
    const close = dialog.locator('[data-part="close"]')
    await close.focus()
    for (const name of [
      'Today',
      'Last 7 days',
      'Last 30 days',
      'This quarter',
      'Previous month',
    ]) {
      await page.keyboard.press('Tab')
      await expect(dialog.getByRole('button', { name })).toBeFocused()
    }
    const [closeBox, presetBox] = await Promise.all([
      close.boundingBox(),
      dialog.getByRole('button', { name: 'Last 7 days' }).boundingBox(),
    ])
    expect(closeBox).not.toBeNull()
    expect(
      (presetBox?.x ?? Infinity) + (presetBox?.width ?? 0),
    ).toBeLessThanOrEqual(closeBox?.x ?? 0)
  })

  test('a birthday is three choices away', async ({ page }) => {
    await openExample(page, 'birthday')
    await page.getByRole('button', { name: 'Choose date of birth' }).click()
    const dialog = page.getByRole('dialog')
    const [month, year] = [
      dialog.getByRole('combobox', { name: 'Month' }),
      dialog.getByRole('combobox', { name: 'Year' }),
    ]
    await expect(year.locator('option')).toHaveCount(121)
    await year.selectOption('1958')
    await month.selectOption({ label: 'May' })
    await dialog.locator('[data-ghost-calendar-date="1958-05-23"]').click()
    await expect(dialog).toHaveCount(0)
    await expect(
      page.getByRole('textbox', { name: 'Date of birth' }),
    ).toHaveValue('1958-05-23')
  })
})
