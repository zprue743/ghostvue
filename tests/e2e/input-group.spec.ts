import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const scope = { include: '[data-testid="ghost-example-preview"]' }

/** Counts native submit events on the example's search form. */
async function countSubmits(form: Locator): Promise<() => Promise<number>> {
  await form.evaluate((el) => {
    el.dataset['submits'] = '0'
    el.addEventListener('submit', () => {
      el.dataset['submits'] = String(Number(el.dataset['submits']) + 1)
    })
  })
  return async () => Number(await form.getAttribute('data-submits'))
}

async function expectNoPageOverflow(page: Page): Promise<void> {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
}

test('unit suffix is read with the value, stays out of submission and keeps validity on the input @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input/unit-suffix',
  )
  const timeout = preview.getByRole('textbox', { name: 'Request timeout' })
  const unit = preview.getByText('seconds', { exact: true })
  const result = preview.getByRole('status', { name: 'Submitted entries' })

  await expect(timeout).toHaveAccessibleDescription(
    'seconds Between 1 and 120.',
  )
  await expectNoAxeViolations(page, scope)

  // The unit is not a click target; focus stays where it was.
  await unit.click()
  await expect(timeout).not.toBeFocused()

  await timeout.fill('0')
  await expect(timeout).toHaveAttribute('aria-invalid', 'true')
  await expect(timeout).toHaveAccessibleDescription(
    'seconds Between 1 and 120. Enter a whole number from 1 to 120.',
  )
  await expect(unit).not.toHaveAttribute('aria-invalid')
  await expectNoAxeViolations(page, scope)

  await timeout.fill('30')
  await expect(timeout).not.toHaveAttribute('aria-invalid')
  await timeout.press('Tab')
  await expect(
    preview.getByRole('button', { name: 'Save timeout' }),
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(result).toHaveText('timeoutSeconds=30')

  // A long translated unit wraps in its own track; the input keeps half.
  const unitId = await unit.getAttribute('id')
  if (!unitId) throw new Error('Expected the unit to carry an ID')
  const unitById = preview.locator(`[id="${unitId}"]`)
  await unitById.evaluate((el) => {
    el.textContent = 'Sekunden bis zur Zeitüberschreitung der Anfrage'
  })
  const [inputBox, groupBox] = await Promise.all([
    timeout.boundingBox(),
    unitById.locator('..').boundingBox(),
  ])
  expect(inputBox && groupBox).toBeTruthy()
  if (inputBox && groupBox)
    expect(inputBox.width).toBeGreaterThanOrEqual(groupBox.width / 2 - 1)
  await expectNoPageOverflow(page)
})

test('clear search empties the field, returns focus and never submits @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input/clearable-search',
  )
  const form = preview.getByRole('search', { name: 'Reports' })
  const submits = await countSubmits(form)
  const search = preview.getByRole('searchbox', { name: 'Search reports' })
  const clear = preview.getByRole('button', { name: 'Clear search' })
  const submit = preview.getByRole('button', { name: 'Search', exact: true })
  const reset = preview.getByRole('button', { name: 'Reset' })
  const count = preview.getByRole('status').filter({ hasText: 'reports' })
  const result = preview.getByRole('status', { name: 'Submitted entries' })

  // Empty: no clear button; the icon is not exposed.
  await expect(clear).toHaveCount(0)
  await expect(preview.locator('svg[aria-hidden="true"]')).toHaveCount(1)
  await expectNoAxeViolations(page, scope)
  await preview.getByText('Search reports', { exact: true }).click()
  await expect(search).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(submit).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(reset).toBeFocused()

  // Typed: the button joins the Tab order after the input.
  await search.fill('forecast')
  await expect(count).toHaveText('2 of 4 reports')
  await expect(clear).toHaveAttribute('type', 'button')
  await expect(clear).toHaveAccessibleName('Clear search')
  await expectNoAxeViolations(page, scope)
  await search.focus()
  for (const next of [clear, submit, reset]) {
    await page.keyboard.press('Tab')
    await expect(next).toBeFocused()
  }
  for (const previous of [submit, clear, search]) {
    await page.keyboard.press('Shift+Tab')
    await expect(previous).toBeFocused()
  }

  // Enter in the field submits once with the typed value and never clears.
  await page.keyboard.press('Enter')
  await expect(result).toHaveText('q=forecast')
  await expect(search).toHaveValue('forecast')
  expect(await submits()).toBe(1)

  // Pointer, Enter and Space each clear, focus the input and do not submit.
  for (const activate of ['click', 'Enter', 'Space'] as const) {
    await search.fill('forecast')
    if (activate === 'click') await clear.click()
    else {
      await clear.focus()
      await page.keyboard.press(activate)
    }
    await expect(search).toHaveValue('')
    await expect(search).toBeFocused()
    await expect(clear).toHaveCount(0)
    await expect(count).toHaveText('4 of 4 reports')
  }
  expect(await submits()).toBe(1)

  // Reset empties the model through GhostInput; focus stays on Reset.
  await search.fill('churn')
  await reset.click()
  await expect(search).toHaveValue('')
  await expect(clear).toHaveCount(0)
  await expect(reset).toBeFocused()
  expect(await submits()).toBe(1)
})

test('clear search hides the action while read-only or disabled @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input/clearable-search',
  )
  const search = preview.getByRole('searchbox', { name: 'Search reports' })
  const clear = preview.getByRole('button', { name: 'Clear search' })
  const submit = preview.getByRole('button', { name: 'Search', exact: true })
  const result = preview.getByRole('status', { name: 'Submitted entries' })
  await preview.getByText('Example settings', { exact: true }).click()
  const readonly = preview.getByLabel('Read-only')
  const disabled = preview.getByLabel('Disabled')

  // Turning read-only on while Clear has focus moves focus to the input.
  await search.fill('forecast')
  await clear.focus()
  await readonly.evaluate((el: HTMLInputElement) => {
    el.click()
  })
  await expect(clear).toHaveCount(0)
  await expect(search).toBeFocused()
  await expect(search).toHaveAttribute('readonly', '')
  await page.keyboard.press('Tab')
  await expect(submit).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(result).toHaveText('q=forecast')
  await expectNoAxeViolations(page, scope)

  await readonly.uncheck()
  await disabled.check()
  await expect(search).toBeDisabled()
  await expect(clear).toHaveCount(0)
  await submit.click()
  await expect(result).toHaveText('No search fields submitted.')
  await expectNoAxeViolations(page, scope)

  await disabled.uncheck()
  await expect(search).toHaveValue('forecast')
  await expect(clear).toBeVisible()
})

test('clear search follows the inline direction and keeps focus visible in forced colors', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input/clearable-search',
  )
  const search = preview.getByRole('searchbox', { name: 'Search reports' })
  const clear = preview.getByRole('button', { name: 'Clear search' })
  const icon = preview.locator('svg[aria-hidden="true"]')
  await search.fill('forecast')
  await expectNoPageOverflow(page)

  async function inlineOrder(): Promise<number[]> {
    const boxes = await Promise.all(
      [icon, search, clear].map((part) => part.boundingBox()),
    )
    return boxes.map((box) => box?.x ?? Number.NaN)
  }
  const [iconX, inputX, clearX] = await inlineOrder()
  expect(iconX).toBeLessThan(inputX ?? 0)
  expect(inputX).toBeLessThan(clearX ?? 0)

  // One clear control: clicking where the UA cancel button would draw (the
  // end of the content box) must not clear the field.
  const padding = await search.evaluate((el) =>
    Number.parseFloat(getComputedStyle(el).paddingInlineEnd),
  )
  const field = await search.boundingBox()
  if (!field) throw new Error('Expected the search field to render')
  await page.mouse.click(
    field.x + field.width - padding - 6,
    field.y + field.height / 2,
  )
  await expect(search).toHaveValue('forecast')

  // Typing the first character must not resize the input.
  const filled = await search.boundingBox()
  await search.fill('')
  expect((await search.boundingBox())?.width).toBe(filled?.width)
  await search.fill('forecast')

  await preview.evaluate((el) => {
    el.setAttribute('dir', 'rtl')
  })
  const [rtlIcon, rtlInput, rtlClear] = await inlineOrder()
  expect(rtlIcon).toBeGreaterThan(rtlInput ?? 0)
  expect(rtlInput).toBeGreaterThan(rtlClear ?? 0)
  await expectNoPageOverflow(page)

  // Reach each part by keyboard so :focus-visible applies.
  await page.emulateMedia({ forcedColors: 'active' })
  await search.focus()
  for (const [key, part] of [
    ['Tab', clear],
    ['Shift+Tab', search],
  ] as const) {
    await page.keyboard.press(key)
    await expect(part).toBeFocused()
    const outline = await part.evaluate((el) => {
      const style = getComputedStyle(el)
      return { style: style.outlineStyle, width: style.outlineWidth }
    })
    expect(outline.style).not.toBe('none')
    expect(Number.parseFloat(outline.width)).toBeGreaterThan(0)
  }
})

test('headless clearable search keeps the same contract without a theme @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input/clearable-search-headless',
  )
  const form = preview.getByRole('search', { name: 'Documents' })
  const submits = await countSubmits(form)
  const search = preview.getByRole('searchbox', { name: 'Search documents' })
  const clear = preview.getByRole('button', { name: 'Clear search' })
  const submit = preview.getByRole('button', { name: 'Search', exact: true })

  await search.fill('policy')
  await expectNoAxeViolations(page, scope)
  await search.focus()
  await page.keyboard.press('Tab')
  await expect(clear).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(submit).toBeFocused()
  await clear.click()
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await expect(clear).toHaveCount(0)
  expect(await submits()).toBe(0)
  await search.fill('policy')
  await page.keyboard.press('Enter')
  await expect(
    preview.getByRole('status', { name: 'Submitted entries' }),
  ).toHaveText('q=policy')
  expect(await submits()).toBe(1)
})
