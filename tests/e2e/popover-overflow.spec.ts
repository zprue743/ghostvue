import type { Locator, Page } from '@playwright/test'

import { expect, expectNoAxeViolations } from '../support'
import { playgroundTest as test } from '../support/playground'

/*
 * Popovers and hover cards longer than the room beside their trigger (popover
 * spec, "Long popovers amendment"; hover card spec, "Long cards amendment").
 * The fixture page is apps/playground/popover-overflow.html; the query picks
 * the variant.
 */

test.use({ viewport: { width: 1000, height: 700 } })

async function openPage(page: Page, playgroundUrl: string, query = '') {
  await page.goto(`${playgroundUrl}/popover-overflow.html?${query}`)
  await expect(button(page, 'After')).toBeVisible()
}

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })
const surface = (page: Page) => page.getByTestId('overflow-content')
const scrollTop = (locator: Locator) =>
  locator.evaluate((node) => node.scrollTop)
/** How far the box still is from its end, in pixels. */
const roomBelow = (locator: Locator) =>
  locator.evaluate(
    (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
  )

/** Opens the popover with the keyboard, or the card by focus. */
async function openByKey(page: Page, name = 'Open') {
  await button(page, name).focus()
  if (!page.url().includes('kind=hover-card'))
    await page.keyboard.press('Enter')
  await expect(surface(page)).toBeVisible()
}

/** The box in window pixels, after the enter transition has ended. */
async function box(locator: Locator) {
  await locator.evaluate((node) =>
    Promise.all(node.getAnimations().map((animation) => animation.finished)),
  )
  const rect = await locator.boundingBox()
  if (!rect) throw new Error('The surface is not laid out')
  return { ...rect, bottom: rect.y + rect.height, right: rect.x + rect.width }
}

async function expectInWindow(page: Page, locator: Locator) {
  await expect(async () => {
    const rect = await box(locator)
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
    expect(rect.y).toBeGreaterThanOrEqual(-0.5)
    expect(rect.bottom).toBeLessThanOrEqual(height + 0.5)
    expect(rect.x).toBeGreaterThanOrEqual(-0.5)
    expect(rect.right).toBeLessThanOrEqual(width + 0.5)
  }).toPass({ timeout: 5000 })
}

/** The whole of `item` is painted inside `outer`. */
async function expectShown(outer: Locator, item: Locator) {
  await expect(async () => {
    const edge = await box(outer)
    const rect = await box(item)
    // Scroll positions snap to pixels, so allow a fraction of one.
    expect(rect.y).toBeGreaterThan(edge.y - 1)
    expect(rect.bottom).toBeLessThan(edge.bottom + 1)
  }).toPass({ timeout: 5000 })
}

test.describe('long popovers', () => {
  for (const control of ['none', 'button', 'text'] as const) {
    test(`the keyboard reaches the text after the last control, control=${control} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `control=${control}`)
      await openByKey(page)
      const content = surface(page)
      await expect(content).toHaveAttribute('data-overflow', 'vertical')
      await expect(content).toHaveAttribute('tabindex', '0')
      await expectInWindow(page, content)

      // Focus on open still goes to the first control.
      if (control !== 'none') {
        const first = content.locator('button, input').first()
        await expect(first).toBeFocused()
        await page.keyboard.press('Shift+Tab')
      }
      await expect(content).toBeFocused()
      await page.keyboard.press('End')
      await expectShown(content, page.getByTestId('overflow-end'))
      // WebKit animates the scroll. Home before End is done stops it short of
      // the top by what was left to scroll, in a plain scrolling div as well.
      await expect.poll(() => roomBelow(content)).toBeLessThan(1)
      await page.keyboard.press('Home')
      await expect.poll(() => scrollTop(content)).toBe(0)
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
    })
  }

  for (const [name, query] of [
    ['portaled', ''],
    ['inline', 'inline'],
    ['portaled in a modal dialog', 'dialog'],
    ['inline in a modal dialog', 'dialog&inline'],
  ] as const) {
    test(`Tab and Shift+Tab stop at the content, ${name} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, query)
      const content = surface(page)
      const action = button(page, 'Action')
      await openByKey(page)
      await expect(action).toBeFocused()

      await page.keyboard.press('Shift+Tab')
      await expect(content).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(button(page, 'Open')).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(content).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(action).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(button(page, 'After')).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(action).toBeFocused()
      await expect(content).toBeVisible()
    })

    test(`Tab passes through content without controls, ${name} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `${query}&control=none`)
      const content = surface(page)
      await openByKey(page)
      await expect(content).toBeFocused()

      await page.keyboard.press('Tab')
      await expect(button(page, 'After')).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(content).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(button(page, 'Open')).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(content).toBeFocused()
      await expect(content).toBeVisible()
    })
  }

  test('focus on open goes to [data-autofocus] @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'autofocus')
    await openByKey(page)
    await expect(button(page, 'Main')).toBeFocused()
    await expect(surface(page)).toHaveAttribute('tabindex', '0')
    await expect(button(page, 'Main')).toBeFocused()
  })

  test('a first control below the visible part is shown on open @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'control=none&before=60')
    await openByKey(page)
    await expect(button(page, 'Last')).toBeFocused()
    await expectShown(surface(page), button(page, 'Last'))
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('the side with more room is used after the window shrinks and grows', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'top=300&lines=14')
    await openByKey(page)
    const content = surface(page)
    const trigger = button(page, 'Open')
    const side = async () =>
      (await box(content)).y > (await box(trigger)).y ? 'below' : 'above'

    // 14 lines need more than either side has, and below has more room.
    await expect(content).toHaveAttribute('data-overflow', 'vertical')
    expect(await side()).toBe('below')

    await page.setViewportSize({ width: 1000, height: 450 })
    await expect.poll(side).toBe('above')
    await expectInWindow(page, content)

    await page.setViewportSize({ width: 1000, height: 1400 })
    await expect.poll(side).toBe('below')
    await expect(content).toHaveAttribute('data-overflow', 'none')
    await expect(content).toHaveAttribute('tabindex', '-1')
    await expectInWindow(page, content)
  })

  test('a focused control stays in view, and a scrolled popover stays where it is', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'control=text')
    await openByKey(page)
    const content = surface(page)
    const note = page.getByRole('textbox', { name: 'Note' })
    await expect(note).toBeFocused()
    await page.setViewportSize({ width: 1000, height: 400 })
    await expectInWindow(page, content)
    await expectShown(content, note)

    await content.evaluate((node) => {
      node.scrollTop = 300
    })
    await page.setViewportSize({ width: 1000, height: 500 })
    await expectInWindow(page, content)
    expect(await scrollTop(content)).toBe(300)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  // `room`: the app's own CSS uses the property, without `data-overflow`.
  for (const css of ['', '&css=room']) {
    test(`new positioning options keep the scroll position${css}`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `control=text${css}`)
      await openByKey(page)
      const content = surface(page)
      await expect(content).toHaveAttribute('data-overflow', 'vertical')
      await content.evaluate((node) => {
        node.scrollTop = 20
      })
      const before = (await box(content)).y
      await page.keyboard.type('far')
      await expect.poll(async () => (await box(content)).y).toBe(before + 4)
      expect(await scrollTop(content)).toBe(20)
    })
  }

  test('content that fits again keeps its focus and stops being a Tab stop', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'control=none')
    await openByKey(page)
    const content = surface(page)
    await expect(content).toBeFocused()
    await button(page, 'Shorten').evaluate((node: HTMLElement) => {
      node.click()
    })
    await expect(content).toHaveAttribute('data-overflow', 'none')
    await expect(content).toHaveAttribute('tabindex', '-1')
    await expect(content).toBeFocused()
  })

  test('a short popover is no Tab stop and does not clip an inline menu', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'lines=1&menu')
    await openByKey(page)
    const content = surface(page)
    await expect(content).toHaveAttribute('data-overflow', 'none')
    await expect(content).toHaveAttribute('tabindex', '-1')
    await expect(content).toHaveCSS('overflow', 'visible')

    await button(page, 'Menu').click()
    const last = page.getByRole('menuitem', { name: 'Item 8' })
    await expect(last).toBeVisible()
    expect((await box(last)).bottom).toBeGreaterThan(
      (await box(content)).bottom,
    )
    await last.click({ trial: true })
  })

  for (const [css, overflow, tabindex] of [
    ['none', 'vertical', '-1'],
    ['room', 'vertical', '0'],
    ['own', 'none', '0'],
  ] as const) {
    test(`headless content with css=${css} is a Tab stop only when it scrolls`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `css=${css}`)
      await openByKey(page)
      await expect(button(page, 'Action')).toBeFocused()
      await expect(surface(page)).toHaveAttribute('data-overflow', overflow)
      await expect(surface(page)).toHaveAttribute('tabindex', tabindex)
      await page.keyboard.press('Shift+Tab')
      await expect(
        tabindex === '0' ? surface(page) : button(page, 'Open'),
      ).toBeFocused()
    })
  }

  for (const control of ['none', 'button']) {
    test(`a long popover has no axe violations, control=${control}`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `control=${control}`)
      await openByKey(page)
      await expect(surface(page)).toHaveAttribute('tabindex', '0')
      await box(surface(page))
      await expectNoAxeViolations(page, {
        include: '[data-testid="overflow-content"]',
      })
    })
  }

  test('a long breadcrumb list and the color picker stay in a low window', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1000, height: 300 })
    await openPage(page, playgroundUrl, 'kind=ellipsis&lines=40')
    await page.locator('.ghost-breadcrumb-ellipsis').click()
    const list = page.locator('.ghost-breadcrumb-ellipsis-content')
    await expect(list).toHaveAttribute('tabindex', '0')
    await expectInWindow(page, list)
    const last = page.getByRole('link', { name: 'Level 40' })
    await last.focus()
    await expectShown(list, last)

    await openPage(page, playgroundUrl, 'kind=color')
    await page.locator('.ghost-color-picker-trigger').click()
    const picker = surface(page)
    await expect(picker).toHaveAttribute('tabindex', '0')
    await expectInWindow(page, picker)
    await page.setViewportSize({ width: 1000, height: 1000 })
    await expect(picker).toHaveAttribute('data-overflow', 'none')
    await expect(picker).toHaveAttribute('tabindex', '-1')
  })
})

test.describe('long hover cards', () => {
  test('Tab enters a card without controls, End shows its last line and Escape goes back @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(
      page,
      playgroundUrl,
      'kind=hover-card&control=none&close=100',
    )
    const content = surface(page)
    const trigger = button(page, 'Open')
    await openByKey(page)
    await expect(content).toHaveAttribute('tabindex', '0')
    // Opening does not move focus.
    await expect(trigger).toBeFocused()
    await expectInWindow(page, content)

    await page.keyboard.press('Tab')
    await expect(content).toBeFocused()
    await page.keyboard.press('End')
    await expectShown(content, page.getByTestId('overflow-end'))
    // Well past the 100ms closeDelay.
    await page.waitForTimeout(400)
    await expect(content).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(content).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  for (const [name, query] of [
    ['portaled', ''],
    ['inline', '&inline'],
    ['portaled in a modal dialog', '&dialog'],
  ] as const) {
    test(`Tab and Shift+Tab stop at the card, ${name} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `kind=hover-card${query}`)
      const content = surface(page)
      const action = button(page, 'Action')
      await openByKey(page)
      await expect(content).toHaveAttribute('tabindex', '0')
      await page.keyboard.press('Tab')
      await expect(content).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(action).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(content).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(button(page, 'Open')).toBeFocused()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(action).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(button(page, 'After')).toBeFocused()
    })
  }

  test('a shared card starts at its top at the next trigger @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'kind=shared&control=none')
    const content = surface(page)
    await button(page, 'First').hover()
    await expect(content).toHaveAttribute('data-overflow', 'vertical')
    await content.evaluate((node) => {
      node.scrollTop = node.scrollHeight
    })
    await expectShown(content, page.getByTestId('overflow-end'))
    await button(page, 'Second').hover()
    await expect(content).toContainText('End of Second')
    await expectShown(content, page.getByText('Start of Second'))
    await expect(content).toHaveAttribute('data-overflow', 'vertical')
    expect(await scrollTop(content)).toBe(0)
  })

  test('a short card is no Tab stop, and a long one has no axe violations', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'kind=hover-card&lines=1&control=none')
    await openByKey(page)
    await expect(surface(page)).toHaveAttribute('data-overflow', 'none')
    await expect(surface(page)).toHaveAttribute('tabindex', '-1')
    await expect(surface(page)).toHaveCSS('overflow', 'visible')

    await openPage(page, playgroundUrl, 'kind=hover-card&control=none')
    await openByKey(page)
    await expect(surface(page)).toHaveAttribute('tabindex', '0')
    await box(surface(page))
    await expectNoAxeViolations(page, {
      include: '[data-testid="overflow-content"]',
    })
  })
})
