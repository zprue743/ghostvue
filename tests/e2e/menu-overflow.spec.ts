import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Menus, submenus and combobox lists longer than the room beside their
 * trigger (dropdown menu spec, "Long menus amendment"; combobox spec, "List
 * height amendment"). The fixture page is apps/playground/menu-overflow.html;
 * the query picks the variant.
 */

test.use({ viewport: { width: 1000, height: 700 } })

const KINDS = ['dropdown', 'context', 'menubar', 'combobox'] as const
type Kind = (typeof KINDS)[number]

async function openPage(
  page: Page,
  playgroundUrl: string,
  query: string,
): Promise<void> {
  await page.goto(new URL(`/menu-overflow.html?${query}`, playgroundUrl).href)
  await expect(page.getByTestId('overflow-trigger')).toBeVisible()
}

function parts(page: Page) {
  return {
    trigger: page.getByTestId('overflow-trigger'),
    content: page.getByTestId('overflow-content'),
    child: page.getByTestId('overflow-sub-content'),
    more: page.getByRole('menuitem', { name: 'More' }),
    item: (name: string) =>
      page
        .getByRole('menuitem', { name, exact: true })
        .or(page.getByRole('option', { name, exact: true })),
  }
}

async function openMenu(page: Page, kind: Kind = 'dropdown') {
  const { trigger, content } = parts(page)
  await trigger.click({ button: kind === 'context' ? 'right' : 'left' })
  await expect(content).toBeVisible()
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

async function expectInWindow(page: Page, surface: Locator) {
  await expect(async () => {
    const rect = await box(surface)
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
    expect(rect.y).toBeGreaterThanOrEqual(-0.5)
    expect(rect.bottom).toBeLessThanOrEqual(height + 0.5)
    expect(rect.x).toBeGreaterThanOrEqual(-0.5)
    expect(rect.right).toBeLessThanOrEqual(width + 0.5)
    expect(rect.height).toBeGreaterThan(100)
  }).toPass({ timeout: 5000 })
}

/** The item is painted inside the surface, with its 4px focus ring. */
async function expectItemIn(surface: Locator, item: Locator, ring = 0) {
  await expect(async () => {
    const outer = await box(surface)
    const rect = await box(item)
    // Scroll positions snap to pixels, so allow a fraction of one.
    expect(rect.y - ring).toBeGreaterThan(outer.y - 1)
    expect(rect.bottom + ring).toBeLessThan(outer.bottom + 1)
  }).toPass({ timeout: 5000 })
}

/** Whether a pointer at the middle of `item` would reach it. */
const isHittable = (item: Locator) =>
  item.evaluate((node) => {
    const rect = node.getBoundingClientRect()
    return node.contains(
      document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      ),
    )
  })

const scrollTop = (locator: Locator) =>
  locator.evaluate((node) => node.scrollTop)
const scrollY = (page: Page) => page.evaluate(() => window.scrollY)

test.describe('long menus and combobox lists', () => {
  for (const kind of KINDS) {
    for (const [name, top, side] of [
      ['near the top', 60, 'below'],
      ['near the bottom', 600, 'above'],
    ] as const) {
      test(`${kind} ${name} stays in the window and scrolls @cross-browser`, async ({
        page,
        playgroundUrl,
      }) => {
        await openPage(page, playgroundUrl, `kind=${kind}&top=${String(top)}`)
        await openMenu(page, kind)
        const { trigger, content } = parts(page)
        await expectInWindow(page, content)
        expect(
          await content.evaluate(
            (node) => node.scrollHeight - node.clientHeight,
          ),
        ).toBeGreaterThan(500)
        // The context menu opens at the pointer, over its trigger.
        if (kind !== 'context') {
          const list = await box(content)
          const anchor = await box(trigger)
          if (side === 'below') {
            expect(list.y).toBeGreaterThanOrEqual(anchor.bottom - 0.5)
          } else {
            expect(list.bottom).toBeLessThanOrEqual(anchor.y + 0.5)
          }
        }
        expect(await scrollY(page)).toBe(0)
      })
    }

    test(`${kind} keys keep the active item in view @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `kind=${kind}`)
      await openMenu(page, kind)
      const { content, item } = parts(page)
      const isCombobox = kind === 'combobox'
      const expectActive = async (name: string) => {
        if (isCombobox) {
          await expect(item(name)).toHaveAttribute('data-highlighted')
        } else {
          await expect(item(name)).toBeFocused()
        }
        await expectItemIn(content, item(name), isCombobox ? 0 : 4)
      }

      if (isCombobox) await page.keyboard.press('ArrowDown')
      await expectActive('Item 1')
      for (let index = 2; index <= 25; index++) {
        await page.keyboard.press('ArrowDown')
      }
      await expectActive('Item 25')
      await page.keyboard.press('End')
      await expectActive('Item 50')
      // End again after scrolling away: nothing moves but the list.
      await content.evaluate((node) => {
        node.scrollTop = 0
      })
      await page.keyboard.press('End')
      await expectActive('Item 50')
      await page.keyboard.press('ArrowDown')
      await expectActive('Item 1')
      await page.keyboard.press('ArrowUp')
      await expectActive('Item 50')
      await page.keyboard.press('Home')
      await expectActive('Item 1')
      if (!isCombobox) {
        await page.keyboard.type('Item 33')
        await expectActive('Item 33')
      }
      expect(await scrollY(page)).toBe(0)
    })
  }

  test('a menu opened from the end, and a list opened by a key, show the active item', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, '')
    await parts(page).trigger.focus()
    await page.keyboard.press('ArrowUp')
    await expect(parts(page).item('Item 50')).toBeFocused()
    await expectItemIn(parts(page).content, parts(page).item('Item 50'), 4)

    await openPage(page, playgroundUrl, 'kind=combobox')
    await parts(page).trigger.focus()
    await page.keyboard.press('ArrowUp')
    await expect(parts(page).item('Item 50')).toHaveAttribute(
      'data-highlighted',
    )
    await expectItemIn(parts(page).content, parts(page).item('Item 50'))
  })

  for (const kind of ['dropdown', 'combobox'] as const) {
    test(`${kind} still fits after the window shrinks and grows while open`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `kind=${kind}&top=150&count=20`)
      const { content, item, trigger } = parts(page)
      await trigger.focus()
      await page.keyboard.press('ArrowUp')
      await expectItemIn(content, item('Item 20'))

      await page.setViewportSize({ width: 1000, height: 420 })
      await expectInWindow(page, content)
      await expectItemIn(content, item('Item 20'))

      // A list the user scrolled away stays put.
      await content.evaluate((node) => {
        node.scrollTop = 30
      })
      await page.setViewportSize({ width: 1000, height: 400 })
      await expectInWindow(page, content)
      expect(await scrollTop(content)).toBe(30)

      await page.setViewportSize({ width: 1000, height: 1200 })
      await expectInWindow(page, content)
      await expect
        .poll(() =>
          content.evaluate((node) => node.scrollHeight - node.clientHeight),
        )
        .toBe(0)
      await expectItemIn(content, item('Item 20'))
    })
  }

  for (const kind of ['dropdown', 'combobox'] as const) {
    test(`${kind} moves back to the side where all of it fits`, async ({
      page,
      playgroundUrl,
    }) => {
      // Capped above its trigger, then given room for the whole of it there.
      // At its capped height it would also fit below.
      await openPage(page, playgroundUrl, `kind=${kind}&top=1200&count=14`)
      const { content, trigger } = parts(page)
      await page.setViewportSize({ width: 1000, height: 300 })
      const place = (y: number) =>
        page.evaluate((offset) => {
          window.scrollTo(0, 1200 - offset)
        }, y)
      await place(210)
      await openMenu(page, kind)
      await expect
        .poll(async () => (await box(content)).bottom)
        .toBeLessThanOrEqual((await box(trigger)).y + 0.5)

      await page.setViewportSize({ width: 1000, height: 1000 })
      await place(700)
      await expect(async () => {
        const list = await box(content)
        expect(list.bottom).toBeLessThanOrEqual((await box(trigger)).y + 0.5)
        expect(
          await content.evaluate(
            (node) => node.scrollHeight - node.clientHeight,
          ),
        ).toBe(0)
      }).toPass({ timeout: 3000 })
    })
  }

  test('a press on a half-clipped item activates that item', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'kind=combobox')
    await openMenu(page, 'combobox')
    const { content, trigger } = parts(page)
    await box(content)
    const point = await content.evaluate((node) => {
      const target = node.querySelectorAll<HTMLElement>('[role="option"]')[4]
      if (!target) throw new Error('Missing item 5')
      const rect = target.getBoundingClientRect()
      const list = node.getBoundingClientRect()
      node.scrollTop += rect.top - list.top + rect.height / 2
      return { x: list.left + list.width / 2, y: list.top + rect.height / 4 }
    })
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await page.mouse.up()
    await expect(content).toBeHidden()
    await expect(trigger).toHaveValue('Item 5')
  })

  for (const kind of ['dropdown', 'context', 'menubar'] as const) {
    test(`${kind}: a long inline submenu of a long menu is whole and in the window @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `kind=${kind}&at=40`)
      await openMenu(page, kind)
      const { content, child, more, item } = parts(page)
      await page.keyboard.type('More')
      await expect(more).toBeFocused()
      await expectItemIn(content, more, 4)
      const before = await scrollTop(content)
      await page.keyboard.press('ArrowRight')
      await expect(item('Child 1')).toBeFocused()
      await expectInWindow(page, child)

      // Beside the parent, not cut off by it, and the parent stays put.
      const parentBox = await box(content)
      const childBox = await box(child)
      expect(childBox.x).toBeGreaterThan(parentBox.x + parentBox.width / 2)
      expect(await isHittable(item('Child 1'))).toBe(true)
      expect(await scrollTop(content)).toBe(before)

      await page.keyboard.press('End')
      await expect(item('Child 50')).toBeFocused()
      await expectItemIn(child, item('Child 50'), 4)
      expect(await isHittable(item('Child 50'))).toBe(true)
      expect(await scrollTop(content)).toBe(before)

      // Closing it returns to its trigger, even one scrolled out of view.
      await content.evaluate((node) => {
        node.scrollTop = 0
      })
      await page.keyboard.press('ArrowLeft')
      await expect(more).toBeFocused()
      await expectItemIn(content, more, 4)
      expect(await scrollY(page)).toBe(0)
    })
  }

  test('a key late in the enter transition shows the whole item @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    // The transition held at a step where the surface is less than a pixel
    // short, but an item at its far end is two pixels off.
    await openPage(page, playgroundUrl, '')
    const held = await page.addStyleTag({
      content:
        '[data-testid="overflow-content"] { scale: 0.9985 !important; transition: none !important }',
    })
    await openMenu(page)
    const { content, item } = parts(page)
    await page.keyboard.type('Item 40')
    await expect(item('Item 40')).toBeFocused()
    await held.evaluate((node) => {
      node.parentNode?.removeChild(node)
    })
    await expectItemIn(content, item('Item 40'), 4)
  })

  test('an inline submenu open from the start lands beside its trigger', async ({
    page,
    playgroundUrl,
  }) => {
    // It is placed while the parent's enter transition still scales it.
    await openPage(page, playgroundUrl, 'at=5&sub=3&subopen')
    await openMenu(page)
    const { child, more, content } = parts(page)
    await expect(child).toBeVisible()
    await box(content)
    await expect(async () => {
      const trigger = await box(more)
      const rect = await box(child)
      expect(rect.x).toBeCloseTo(trigger.right, 0)
      expect(rect.y).toBeCloseTo(trigger.y, 0)
    }).toPass({ timeout: 2000 })
  })

  test('a portaled submenu stays in the window too', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'at=3&portal')
    await openMenu(page)
    await parts(page).more.click()
    await expectInWindow(page, parts(page).child)
  })

  test('a short menu does not scroll or clip its long submenu', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'count=5&at=3')
    await openMenu(page)
    const { content, child, more, item } = parts(page)
    await expect(content).toHaveAttribute('data-overflow', 'none')
    await more.click()
    await expect(item('Child 1')).toBeFocused()
    await expectInWindow(page, child)
    await expect(child).toHaveAttribute('data-overflow', 'vertical')
    // A taller inline child must not make its parent count as too long.
    await page.setViewportSize({ width: 1000, height: 600 })
    await expectInWindow(page, child)
    await expect(content).toHaveAttribute('data-overflow', 'none')
    await expect(content).toHaveCSS('overflow-y', 'visible')
  })

  test('app CSS can cap a menu and its submenu without a theme', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'headless&at=30')
    await openMenu(page)
    const { trigger, content, child, more, item } = parts(page)
    const room = () =>
      content.evaluate((node) =>
        parseFloat(
          node.style.getPropertyValue('--ghost-menu-available-height'),
        ),
      )
    expect(await room()).toBeCloseTo(700 - (await box(trigger)).bottom, 0)
    expect((await box(content)).height).toBeCloseTo(320, 0)
    await page.keyboard.type('More')
    await page.keyboard.press('ArrowRight')
    await expect(item('Child 1')).toBeFocused()
    await expectInWindow(page, child)
    await expectItemIn(content, more)
    expect(await isHittable(item('Child 1'))).toBe(true)

    await openPage(page, playgroundUrl, 'kind=combobox&headless')
    await openMenu(page, 'combobox')
    expect((await box(content)).height).toBeCloseTo(320, 0)
    await page.keyboard.press('Escape')
    await expect(content).toBeHidden()
    expect(await content.getAttribute('style')).not.toContain('--ghost')
  })
})
