import type { Page } from '@playwright/test'

import { testLongList } from '../support/long-list-cases'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * A combobox with thousands of options (combobox spec, "Very long lists"). The
 * fixture page is apps/playground/combobox-long-list.html.
 */

declare global {
  interface Window {
    /** Puts more ordinary options in front. */
    addOptions: (values: readonly string[]) => void
  }
}

test.use({ viewport: { width: 900, height: 700 } })

const input = '[data-testid="long-input"]'
const content = '[data-testid="long-content"]'

async function openList(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<void> {
  await page.goto(
    new URL(`/combobox-long-list.html?${query}`, playgroundUrl).href,
  )
  await page.locator(input).click()
  await expect(page.getByRole('option').first()).toBeVisible()
  // The list grows while it opens.
  await page
    .locator(content)
    .evaluate((node) =>
      Promise.all(node.getAnimations().map((animation) => animation.finished)),
    )
}

for (const variant of ['', 'mixed']) {
  testLongList({
    name: variant ? 'combobox with other options' : 'combobox',
    open: (page, playgroundUrl, count) =>
      openList(page, playgroundUrl, `count=${String(count)}&${variant}`),
    openFlat: (page, playgroundUrl, count) =>
      openList(page, playgroundUrl, `count=${String(count)}&flat&${variant}`),
    viewport: content,
    item: '[role="option"]',
    keyAttribute: 'data-value',
    positionAttribute: 'aria-posinset',
    countAttribute: 'aria-setsize',
    overscan: 5,
    ownItems: variant ? 2 : 0,
    keyTarget: input,
    lastKey: 'End',
    outside: '[data-testid="long-outside"]',
  })
}

/** The option that Enter would choose, and whether all of it is in view. */
function readActive(page: Page) {
  return page.locator(input).evaluate((element, selector) => {
    const id = element.getAttribute('aria-activedescendant')
    const option = id === null ? null : document.getElementById(id)
    const list = document.querySelector(selector)
    if (!option || !list) return null
    const box = option.getBoundingClientRect()
    const frame = list.getBoundingClientRect()
    return {
      value: option.dataset['value'],
      position: option.ariaPosInSet,
      isVisible: box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1,
    }
  }, content)
}

test('End, then Enter, chooses item 10,000 @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl)
  await page.locator(input).press('End')
  expect(await readActive(page)).toEqual({
    value: 'item-10000',
    position: '10000',
    isVisible: true,
  })
  await page.locator(input).press('Enter')
  await expect(page.getByTestId('long-value')).toHaveText('item-10000')
  await expect(page.locator(input)).toHaveValue('Item 10000')
})

test('ArrowDown skips 50 disabled options that are not mounted @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl, 'disabled')
  for (let press = 0; press < 10; press += 1) {
    await page.locator(input).press('ArrowDown')
  }
  expect((await readActive(page))?.value).toBe('item-10')
  await expect(page.locator('[data-value="item-61"]')).toHaveCount(0)
  await page.locator(input).press('ArrowDown')
  await expect
    .poll(() => readActive(page))
    .toEqual({ value: 'item-61', position: '61', isVisible: true })
})

test('positions run through two groups and ordinary options @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl, 'count=6&mixed')
  const readPositions = () =>
    page
      .getByRole('option')
      .evaluateAll((options) =>
        options.map((option) => [
          (option as HTMLElement).dataset['value'],
          `${String(option.ariaPosInSet)}/${String(option.ariaSetSize)}`,
        ]),
      )
  expect((await readPositions()).slice(0, 9)).toEqual([
    ['first', '1/58'],
    ['item-1', '2/58'],
    ['item-2', '3/58'],
    ['item-3', '4/58'],
    ['item-4', '5/58'],
    ['item-5', '6/58'],
    ['item-6', '7/58'],
    ['other-1', '8/58'],
    ['other-2', '9/58'],
  ])
  await page.locator(input).press('End')
  await expect
    .poll(async () => (await readPositions()).slice(-2))
    .toEqual([
      ['other-50', '57/58'],
      ['last', '58/58'],
    ])
})

test('after typing, the highlighted option is in view or there is none @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl)
  const field = page.locator(input)
  await field.press('End')
  // Item 10,000 matches, behind more than a thousand others.
  await field.pressSequentially('item 1')
  await expect
    .poll(() => readActive(page))
    .toEqual({ value: 'item-10000', position: '1112', isVisible: true })

  await field.fill('item 2')
  await expect.poll(() => readActive(page)).toBeNull()
  await expect(field).not.toHaveAttribute('aria-activedescendant')
  await expect
    .poll(() => page.locator(content).evaluate((node) => node.scrollTop))
    .toBe(0)
  await expect(page.getByRole('option').first()).toHaveAttribute(
    'data-value',
    'item-2',
  )
})

test('changes above the list in view leave it in place @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl, 'count=1000&mixed')
  await page.locator(input).press('End')
  const list = page.locator(content)
  await list.evaluate((node) => {
    node.scrollTop -= 450
  })
  const option = page.locator('[data-value="other-30"]')
  await expect(option).toBeInViewport()
  const readTop = () =>
    option.evaluate((node) => node.getBoundingClientRect().top)
  const top = await readTop()

  for (const change of [
    () => {
      window.addOptions(['new', 'newer', 'newest'])
    },
    () => {
      window.longList.setKeys(window.longList.keys().slice(20))
    },
    () => {
      window.longList.setKeys([])
    },
  ]) {
    await page.evaluate(change)
    await expect
      .poll(async () => Math.abs((await readTop()) - top))
      .toBeLessThanOrEqual(1)
  }
  await expect(option).toHaveAttribute('aria-posinset', '34')
})

test('a new width also applies to options that are not mounted @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl)
  const readHeight = () =>
    page.locator(content).evaluate((node) => node.scrollHeight)
  const height = await readHeight()
  await page.setViewportSize({ width: 320, height: 700 })
  // More labels wrap, so the whole list gets longer, not just the part in view.
  await expect.poll(readHeight).toBeGreaterThan(height * 1.1)
  await page.setViewportSize({ width: 900, height: 700 })
  await expect.poll(readHeight).toBeLessThan(height * 1.05)
})

test('without a scrolling element every option is mounted', async ({
  page,
  playgroundUrl,
}) => {
  await openList(page, playgroundUrl, 'count=300&flat')
  await expect(page.getByRole('option')).toHaveCount(300)
})

for (const width of [900, 320]) {
  test(`the list keeps one width while it scrolls at ${String(width)}px @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width, height: 700 })
    await openList(page, playgroundUrl)
    const list = page.locator(content)
    const expected = await page
      .locator(input)
      .evaluate((node) => node.getBoundingClientRect().width)
    for (const top of [0, 400, 90_000, 200_000]) {
      await list.evaluate((node, top) => {
        node.scrollTop = top
      }, top)
      await expect(
        page.getByRole('option', { name: /much longer label/ }).first(),
      ).toBeAttached()
      const { inline, clipped, heights } = await list.evaluate((node) => ({
        inline: node.getBoundingClientRect().width,
        clipped: node.scrollWidth - node.clientWidth,
        heights: [...node.querySelectorAll<HTMLElement>('[role="option"]')].map(
          (option) => option.offsetHeight,
        ),
      }))
      expect(Math.abs(inline - expected)).toBeLessThan(1)
      expect(clipped).toBe(0)
      // The longer labels wrap.
      expect(Math.max(...heights)).toBeGreaterThan(Math.min(...heights) + 4)
    }
  })
}
