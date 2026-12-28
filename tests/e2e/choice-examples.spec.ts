import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The combobox, select and command palette pattern examples (the "Patterns"
 * sections of their specs): what an app builds with the existing parts, driven
 * the way a person would.
 */

const options = (page: Page) => page.getByRole('option')

/** An open list is portaled to the body, outside the page's landmarks. */
const openCombobox = {
  include: [
    '[data-testid="ghost-example-preview"]',
    '.ghost-combobox-content[data-state="open"]',
  ],
}

test.describe('combobox/create-option', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await waitForExamplePreview(page, playgroundUrl, 'combobox/create-option')
  })

  test('lists every project again after a choice and after leaving', async ({
    page,
  }) => {
    const input = page.getByRole('combobox', { name: 'Project' })
    await input.click()
    await expect(options(page)).toHaveCount(4)
    await input.fill('edge')
    await options(page).filter({ hasText: 'edge-gateway' }).click()
    await expect(input).toHaveValue('edge-gateway')

    await input.press('ArrowDown')
    await expect(options(page)).toHaveCount(4)
    await input.press('Escape')

    await input.fill('b')
    await input.press('Tab')
    await expect(input).toHaveValue('edge-gateway')
    await input.click()
    await expect(options(page)).toHaveCount(4)
    await expectNoAxeViolations(page, openCombobox)
  })

  test('creates a new project once and selects it', async ({ page }) => {
    const input = page.getByRole('combobox', { name: 'Project' })
    await input.fill('status-page')
    await expect(options(page)).toHaveText(['Create “status-page”'])
    await input.press('ArrowUp')
    await input.press('Enter')
    await expect(input).toHaveValue('status-page')
    await expect(page.getByText('Created status-page.')).toBeVisible()

    await input.press('ArrowDown')
    await expect(options(page)).toHaveCount(5)
    await expect(
      page.getByRole('option', { name: 'status-page', exact: true }),
    ).toHaveAttribute('aria-selected', 'true')
    // An exact match, in any case, offers no second project.
    await input.fill('Status-Page')
    await expect(options(page)).toHaveText(['status-page'])
  })

  test('the clear button empties the field and returns focus to it', async ({
    page,
  }) => {
    const input = page.getByRole('combobox', { name: 'Project' })
    const clear = page.getByRole('button', { name: 'Clear project' })
    await expect(clear).toHaveCount(0)
    await input.fill('check')
    await options(page).filter({ hasText: 'checkout-api' }).click()
    await clear.focus()
    await page.keyboard.press('Enter')
    await expect(input).toHaveValue('')
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(clear).toHaveCount(0)
  })
})

test.describe('combobox/removable-choices', () => {
  const tags = (page: Page) =>
    page.getByRole('list', { name: 'Selected reviewers' }).getByRole('listitem')

  test.beforeEach(async ({ page, playgroundUrl }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'combobox/removable-choices',
    )
  })

  test('a removed tag is no longer checked in the list, and can be added again', async ({
    page,
  }) => {
    const input = page.getByRole('combobox', { name: 'Reviewers' })
    const maya = page.getByRole('option', { name: 'Maya Chen' })
    await expect(tags(page)).toHaveText(['Maya Chen', 'Jonas Weber'])
    await page.getByRole('button', { name: 'Remove Maya Chen' }).click()
    await expect(tags(page)).toHaveText(['Jonas Weber'])

    await input.click()
    await expect(maya).toHaveAttribute('aria-selected', 'false')
    await expect(
      page.getByRole('option', { name: 'Jonas Weber' }),
    ).toHaveAttribute('aria-selected', 'true')
    await expectNoAxeViolations(page, openCombobox)
    await input.fill('maya')
    await input.press('ArrowDown')
    await input.press('Enter')
    await expect(tags(page)).toHaveText(['Jonas Weber', 'Maya Chen'])
    // The query is empty here, and Backspace still leaves the choices alone.
    await input.fill('')
    await input.press('Backspace')
    await expect(tags(page)).toHaveCount(2)
  })

  test('removing by keyboard moves to the next tag, then to the list', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Remove Maya Chen' }).focus()
    await page.keyboard.press('Delete')
    await expect(
      page.getByRole('button', { name: 'Remove Jonas Weber' }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(tags(page)).toHaveCount(0)
    await expect(
      page.getByRole('list', { name: 'Selected reviewers' }),
    ).toBeFocused()
    await expect(page.getByText('No reviewers yet.')).toBeVisible()
    await expectNoAxeViolations(page)
  })
})

test('combobox/capped-list: a query finds an invoice past the cap by keyboard', async ({
  page,
  playgroundUrl,
}) => {
  await waitForExamplePreview(page, playgroundUrl, 'combobox/capped-list')
  const input = page.getByRole('combobox', { name: 'Invoice' })
  await input.click()
  await expect(options(page)).toHaveCount(50)
  await expect(
    page.getByRole('group', { name: 'Invoices, 50 of 2,000' }),
  ).toBeVisible()
  await expectNoAxeViolations(page, openCombobox)

  await input.fill('INV-2987')
  await expect(options(page)).toHaveCount(1)
  await input.press('ArrowDown')
  await input.press('Enter')
  await expect(input).toHaveValue('INV-2987, Canopy Digital')
})

test('combobox/long-list: all 10,000 invoices are one key press away', async ({
  page,
  playgroundUrl,
}) => {
  await waitForExamplePreview(page, playgroundUrl, 'combobox/long-list')
  const input = page.getByRole('combobox', { name: 'Invoice' })
  await input.click()
  await expect(page.getByText('10,000 invoices')).toBeAttached()
  await input.press('End')
  const last = page.getByRole('option', { name: /^INV-20000/ })
  await expect(last).toBeInViewport()
  await expect(last).toHaveAttribute('aria-posinset', '10000')
  expect(await options(page).count()).toBeLessThan(40)
  await expectNoAxeViolations(page, openCombobox)
  await input.press('Enter')
  await expect(input).toHaveValue('INV-20000')

  // Typing a customer finds the invoices of that customer only.
  await input.fill('canopy')
  await expect(page.getByText('2,500 invoices')).toBeAttached()
  await input.press('ArrowDown')
  await input.press('Enter')
  await expect(input).toHaveValue('INV-10003')
})

test.describe('select/optional-choice', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await waitForExamplePreview(page, playgroundUrl, 'select/optional-choice')
  })

  test('"No backup" is chosen by Enter, Space and pointer, and submits none', async ({
    page,
  }) => {
    const backup = page.getByRole('combobox', { name: 'Backup' })
    const none = page.getByRole('option', { name: 'No backup' })
    await expect(backup).toHaveText('No backup')
    for (const key of ['Enter', 'Space', 'pointer']) {
      await backup.click()
      await page.getByRole('option', { name: 'Daniel Reyes' }).click()
      await expect(backup).toHaveText('Daniel Reyes')
      await backup.click()
      if (key === 'pointer') {
        await none.click()
      } else {
        await page.keyboard.press('Home')
        await expect(none).toBeFocused()
        await page.keyboard.press(key)
      }
      await expect(none).toBeHidden()
      await expect(backup).toHaveText('No backup')
    }
    const submitted = await page
      .locator('form')
      .evaluate((form) => [...new FormData(form as HTMLFormElement).entries()])
    expect(submitted).toEqual([
      ['owner', 'maya'],
      ['backup', 'none'],
    ])
    await page.getByRole('button', { name: 'Save on-call' }).click()
    await expect(page.getByText('Saved Maya Okafor, no backup.')).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test('clearing the owner shows the placeholder, keeps focus and blocks saving', async ({
    page,
  }) => {
    const owner = page.getByRole('combobox', { name: 'Owner' })
    await page.getByRole('button', { name: 'Clear owner' }).click()
    await expect(owner).toHaveText('Choose an owner')
    await expect(owner).toBeFocused()
    await expect(page.getByRole('button', { name: 'Clear owner' })).toHaveCount(
      0,
    )
    await page.getByRole('button', { name: 'Save on-call' }).click()
    await expect(page.getByText(/^Saved/)).toHaveCount(0)
    expect(
      await page
        .locator('form')
        .evaluate((form) => (form as HTMLFormElement).checkValidity()),
    ).toBe(false)
  })
})

test.describe('command-palette/nested-pages', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'command-palette/nested-pages',
    )
    await page.getByRole('button', { name: 'Open commands' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('combobox')).toBeFocused()
  })

  test('opens a page, and Backspace returns only from an empty input', async ({
    page,
  }) => {
    const input = page.getByRole('combobox')
    await input.pressSequentially('region')
    await input.press('ArrowDown')
    await input.press('Enter')
    await expect(input).toHaveValue('')
    await expect(input).toBeFocused()
    await expect(options(page)).toHaveText(['us-east', 'eu-west', 'ap-south'])
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await expectNoAxeViolations(page)

    await input.pressSequentially('e')
    await input.press('Backspace')
    await expect(input).toHaveValue('')
    await expect(options(page)).toHaveCount(3)
    await expect(page.getByText('Change region', { exact: true })).toBeVisible()
    await input.press('Backspace')
    await expect(options(page).first()).toHaveText('Open project…')
    await expect(input).toBeFocused()
  })

  for (const way of ['pointer', 'keyboard']) {
    test(`the Back button returns focus to the input by ${way}`, async ({
      page,
    }) => {
      const input = page.getByRole('combobox')
      await options(page).filter({ hasText: 'Open project…' }).click()
      const back = page.getByRole('button', { name: 'Back to all commands' })
      if (way === 'pointer') {
        await back.click()
      } else {
        await page.keyboard.press('Shift+Tab')
        await expect(back).toBeFocused()
        await page.keyboard.press('Enter')
      }
      await expect(options(page).first()).toHaveText('Open project…')
      await expect(input).toBeFocused()
    })
  }

  test('runs a command from a page, closes, and starts at the first page again', async ({
    page,
  }) => {
    const opener = page.getByRole('button', { name: 'Open commands' })
    await options(page).filter({ hasText: 'Change region…' }).click()
    await options(page).filter({ hasText: 'eu-west' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(opener).toBeFocused()
    await expect(page.locator('output')).toHaveText('Change region: eu-west')

    await opener.press('Enter')
    await expect(options(page).first()).toHaveText('Open project…')
    await options(page).first().click()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(opener).toBeFocused()
  })
})
