import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Width and start edge of a themed combobox list (combobox spec, "List
 * width"). The fixture page is apps/playground/combobox-width.html; the query
 * picks the variant.
 */

test.use({ viewport: { width: 1000, height: 700 } })

const property = '--ghost-combobox-input-width'

async function openList(page: Page, playgroundUrl: string, query = '') {
  await page.goto(new URL(`/combobox-width.html?${query}`, playgroundUrl).href)
  await page.getByTestId('width-input').click()
  await expect(page.getByRole('option', { name: 'EU' })).toBeVisible()
}

/** Boxes in window pixels, after the enter transition has ended. */
async function geometry(page: Page) {
  const content = page.getByTestId('width-content')
  await content.evaluate((node) =>
    Promise.all(node.getAnimations().map((animation) => animation.finished)),
  )
  const list = await content.boundingBox()
  const input = await page.getByTestId('width-input').boundingBox()
  if (!list || !input) throw new Error('The combobox is not laid out')
  return {
    list: { ...list, right: list.x + list.width },
    input: { ...input, right: input.x + input.width },
  }
}

async function expectListMatchesInput(page: Page, inputWidth: number) {
  await expect(async () => {
    const { list, input } = await geometry(page)
    expect(Math.abs(input.width - inputWidth)).toBeLessThan(1)
    expect(Math.abs(list.width - input.width)).toBeLessThan(1)
    expect(Math.abs(list.x - input.x)).toBeLessThan(1)
  }).toPass({ timeout: 5000 })
}

for (const dir of ['ltr', 'rtl']) {
  test(`a short list is as wide as its input and follows a resize in ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await openList(page, playgroundUrl, `dir=${dir}`)
    await expectListMatchesInput(page, 500)
    await page.setViewportSize({ width: 700, height: 700 })
    await expectListMatchesInput(page, 350)
    await page.setViewportSize({ width: 1000, height: 700 })
    await expectListMatchesInput(page, 500)
  })

  test(`a longer option widens the list from the start edge in ${dir}`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 600, height: 700 })
    await openList(page, playgroundUrl, `long&dir=${dir}`)
    const { list, input } = await geometry(page)
    expect(list.width).toBeGreaterThan(input.width + 20)
    const edge = dir === 'ltr' ? 'x' : 'right'
    expect(Math.abs(list[edge] - input[edge])).toBeLessThan(1)
  })
}

test('a longer option wraps and stays inside a 320px window', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await openList(page, playgroundUrl, 'long')
  const { list, input } = await geometry(page)
  expect(list.width).toBeGreaterThan(input.width)
  expect(list.x).toBeGreaterThanOrEqual(0)
  expect(list.right).toBeLessThanOrEqual(320)
  const clipped = await page
    .getByTestId('width-content')
    .evaluate((node) => node.scrollWidth - node.clientWidth)
  expect(clipped).toBe(0)
})

test('an explicit placement wins over the themed default', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl, 'placement=bottom')
  await expect(page.getByTestId('width-content')).toHaveAttribute(
    'data-placement',
    'bottom',
  )
})

test('the width property goes away on close', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl)
  const width = () =>
    page
      .getByTestId('width-content')
      .evaluate((node, name) => node.style.getPropertyValue(name), property)
  await expect.poll(width).toBe('500px')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('width-content')).toBeHidden()
  expect(await width()).toBe('')
})
