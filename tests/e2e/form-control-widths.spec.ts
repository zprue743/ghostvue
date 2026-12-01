import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Width rule for themed form controls: intrinsic by default, fill inside
 * GhostField, `block` forces full width. The fixture page fixes container
 * widths (toolbar and table 60rem, fields 24rem) at the default 16px root size.
 */
const FIELD_WIDTH = 384
const SLIDER_DEFAULT_WIDTH = 192

async function inlineSize(locator: Locator): Promise<number> {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected a rendered box')
  return Math.round(box.width)
}

function sliderRoot(page: Page, name: string): Locator {
  return page
    .locator('.ghost-slider')
    .filter({ has: page.getByRole('slider', { name, exact: true }) })
}

function numberInputFrame(page: Page, name: string): Locator {
  return page
    .locator('.ghost-number-input-frame')
    .filter({ has: page.getByRole('spinbutton', { name, exact: true }) })
}

test.beforeEach(async ({ page, playgroundUrl }) => {
  await page.goto(new URL('/control-widths.html', playgroundUrl).href)
  await expect(
    page.getByRole('spinbutton', { name: 'Toolbar quantity' }),
  ).toBeVisible()
})

test('form controls take their content width in a flex toolbar', async ({
  page,
}) => {
  const select = page.getByRole('combobox', { name: 'Toolbar status' })
  // Content width: far below the 60rem toolbar it used to claim.
  expect(await inlineSize(select)).toBeLessThan(120)
  expect(await inlineSize(sliderRoot(page, 'Toolbar volume'))).toBe(
    SLIDER_DEFAULT_WIDTH,
  )
  expect(
    await inlineSize(numberInputFrame(page, 'Toolbar quantity')),
  ).toBeLessThan(200)
  await expectNoAxeViolations(page)
})

test('consumer class and style size the whole control', async ({ page }) => {
  // A consumer style or class replaces the 12rem default.
  expect(await inlineSize(sliderRoot(page, 'Styled volume'))).toBe(128)
  expect(await inlineSize(sliderRoot(page, 'Classed volume'))).toBe(112)

  const classed = numberInputFrame(page, 'Classed quantity')
  await expect(classed).toHaveClass(/\bsized\b/)
  await expect(
    page.getByRole('spinbutton', { name: 'Classed quantity' }),
  ).not.toHaveClass(/\bsized\b/)
  // `.sized { inline-size: 10rem }` and `style="inline-size: 9rem"`.
  expect(await inlineSize(classed)).toBe(160)
  expect(await inlineSize(numberInputFrame(page, 'Styled quantity'))).toBe(144)
})

test('form controls fill a GhostField', async ({ page }) => {
  expect(
    await inlineSize(page.getByRole('combobox', { name: 'Field status' })),
  ).toBe(FIELD_WIDTH)
  expect(await inlineSize(sliderRoot(page, 'Field volume'))).toBe(FIELD_WIDTH)
  expect(await inlineSize(numberInputFrame(page, 'Field quantity'))).toBe(
    FIELD_WIDTH,
  )
})

test('block fills a plain container', async ({ page }) => {
  expect(
    await inlineSize(page.getByRole('combobox', { name: 'Block status' })),
  ).toBe(FIELD_WIDTH)
  expect(await inlineSize(numberInputFrame(page, 'Block quantity'))).toBe(
    FIELD_WIDTH,
  )
})

test('form controls leave room for other table columns', async ({ page }) => {
  expect(
    await inlineSize(page.getByRole('combobox', { name: 'Line status' })),
  ).toBeLessThan(120)
  expect(await inlineSize(sliderRoot(page, 'Line discount'))).toBe(
    SLIDER_DEFAULT_WIDTH,
  )
  for (const name of ['Line quantity', 'Line hours']) {
    expect(await inlineSize(numberInputFrame(page, name))).toBeLessThan(200)
  }
  // The text column keeps its one-line width instead of wrapping to 65px.
  const description = page.getByRole('cell', { name: 'Consulting retainer' })
  expect(await inlineSize(description)).toBeGreaterThan(150)
})
