import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostNavigationMenu browser evidence (docs/components/navigation-menu-spec.md,
 * "Test plan"), on the registered examples.
 */

const HEADER = 'navigation-menu/site-header' satisfies GhostExampleId
const FULL = 'navigation-menu/full-width' satisfies GhostExampleId
const NARROW = 'navigation-menu/narrow-screen' satisfies GhostExampleId
const HEADLESS = 'navigation-menu/headless' satisfies GhostExampleId

const trigger = (scope: Locator | Page, name: string) =>
  scope.getByRole('button', { name })
const link = (scope: Locator | Page, name: string) =>
  scope.getByRole('link', { name, exact: true })

interface Box {
  x: number
  y: number
  width: number
  height: number
}

async function getBox(target: Locator): Promise<Box> {
  const box = await target.boundingBox()
  if (!box) throw new Error('Not visible')
  return box
}

async function getCenter(target: Locator): Promise<[number, number]> {
  const box = await getBox(target)
  return [box.x + box.width / 2, box.y + box.height / 2]
}

/**
 * Records which panels are open after every change, as names of their triggers.
 * An empty entry between two names is a switch that closed first.
 */
async function recordOpen(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const nav = document.querySelector('nav[data-part=root]')
    if (!nav) throw new Error('No menu')
    const log: string[] = []
    const read = (): string =>
      [...nav.querySelectorAll('[data-part=trigger][data-state=open]')]
        .map((element) => element.textContent.trim())
        .join('+')
    new MutationObserver(() => {
      const now = read()
      if (now !== (log.at(-1) ?? '')) log.push(now)
    }).observe(nav, {
      subtree: true,
      childList: true,
      attributeFilter: ['data-state'],
    })
    Object.assign(window, { openLog: log })
  })
  return () =>
    page.evaluate(() => (window as unknown as { openLog: string[] }).openLog)
}

/** Moves the mouse in small steps with real time between them. */
async function glide(
  page: Page,
  from: readonly [number, number],
  to: readonly [number, number],
  steps = 12,
): Promise<void> {
  for (let step = 1; step <= steps; step += 1) {
    const part = step / steps
    await page.mouse.move(
      from[0] + (to[0] - from[0]) * part,
      from[1] + (to[1] - from[1]) * part,
    )
    await page.waitForTimeout(12)
  }
}

test.describe('GhostNavigationMenu @component:GhostNavigationMenu', () => {
  test('keyboard: Enter and Space toggle, and Tab walks through the open panel @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
    const products = trigger(preview, 'Products')
    const resources = trigger(preview, 'Resources')
    await products.focus()
    await expect(products).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('Enter')
    await expect(products).toHaveAttribute('aria-expanded', 'true')
    await expect(products).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(products).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('Space')
    await expect(products).toHaveAttribute('aria-expanded', 'true')

    for (const name of ['Billing', 'Invoices', 'Reports']) {
      await page.keyboard.press('Tab')
      await expect(link(preview, name)).toBeFocused()
    }
    await expect(products).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Tab')
    await expect(resources).toBeFocused()
    // Leaving the item closed it, and focus alone opened nothing.
    await expect(link(preview, 'Billing')).toHaveCount(0)
    await expect(resources).toHaveAttribute('aria-expanded', 'false')
  })

  test('keyboard: Escape closes the panel first, and then the drawer around it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, NARROW)
    await trigger(preview, 'Menu').click()
    const drawer = page.getByRole('dialog', { name: 'Harbor' })
    const products = trigger(drawer, 'Products')
    await products.focus()
    await page.keyboard.press('Enter')
    await link(drawer, 'Invoices').focus()
    await page.keyboard.press('Escape')
    await expect(link(drawer, 'Invoices')).toHaveCount(0)
    await expect(products).toBeFocused()
    await expect(drawer).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    await expect(trigger(preview, 'Menu')).toBeFocused()
  })

  for (const steps of [2, 8, 40]) {
    test(`crossing all triggers in ${String(steps)} steps never opens two panels @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
      const readLog = await recordOpen(page)
      const start = await getBox(trigger(preview, 'Products'))
      const end = await getBox(link(preview, 'Contact'))
      const y = start.y + start.height / 2
      const [left, right] = [start.x + 4, end.x + end.width - 4] as const
      await glide(page, [left, y], [right, y], steps)
      await glide(page, [right, y], [left, y], steps)
      const products = trigger(preview, 'Products')
      await expect(products).toHaveAttribute('aria-expanded', 'true')
      const log = await readLog()
      expect(log.at(-1)).toBe('Products')
      expect(log.filter((entry) => entry.includes('+'))).toEqual([])
      await page.mouse.move(1, 1)
      await expect(products).toHaveAttribute('aria-expanded', 'false')
    })
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`the pointer reaches every corner of the panel in ${dir} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const products = trigger(preview, 'Products')
      const panel = preview.locator('[data-part=content]')
      const readLog = await recordOpen(page)
      const start = await getCenter(products)
      for (const [atEnd, atBottom] of [
        [true, false],
        [true, true],
        [false, false],
        [false, true],
      ]) {
        await page.mouse.move(start[0] - 3, start[1])
        await page.mouse.move(start[0], start[1])
        await expect(panel).toHaveCount(1)
        await expect
          .poll(() =>
            panel.evaluate((element) => element.getAnimations().length),
          )
          .toBe(0)
        const box = await getBox(panel)
        // The panel starts where its trigger does, in reading direction.
        const own = await getBox(products)
        const offset =
          dir === 'ltr'
            ? box.x - own.x
            : box.x + box.width - (own.x + own.width)
        expect(Math.abs(offset)).toBeLessThan(1)
        // Inside the rounded corner.
        const target = [
          atEnd ? box.x + box.width - 8 : box.x + 8,
          atBottom ? box.y + box.height - 8 : box.y + 8,
        ] as const
        await glide(page, start, target, 30)
        await page.waitForTimeout(400)
        await expect(products).toHaveAttribute('aria-expanded', 'true')
        await page.mouse.move(1, 1)
        await expect(panel).toHaveCount(0)
      }
      expect([...new Set(await readLog())]).toEqual(['Products', ''])
    })
  }

  test('a pointer that rests on another trigger on its way switches @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
    const readLog = await recordOpen(page)
    const products = trigger(preview, 'Products')
    const start = await getCenter(products)
    await page.mouse.move(start[0] - 3, start[1])
    await page.mouse.move(...start)
    await expect(products).toHaveAttribute('aria-expanded', 'true')
    const next = await getBox(trigger(preview, 'Resources'))
    await glide(page, start, [next.x + 6, next.y + next.height - 3], 20)
    await expect(trigger(preview, 'Resources')).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(await readLog()).toEqual(['Products', 'Resources'])
  })

  for (const delay of [0, 100, 200, 2000]) {
    test(`a click ${String(delay)} ms after pointing leaves the panel open @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
      const products = trigger(preview, 'Products')
      const [x, y] = await getCenter(products)
      await page.mouse.move(x - 3, y)
      await page.mouse.move(x, y)
      if (delay > 0) await page.waitForTimeout(delay)
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForTimeout(150)
      await expect(products).toHaveAttribute('aria-expanded', 'true')
      // And it stays when the pointer leaves.
      await page.mouse.move(1, 1)
      await page.waitForTimeout(500)
      await expect(products).toHaveAttribute('aria-expanded', 'true')
      await products.click()
      await page.waitForTimeout(300)
      await expect(products).toHaveAttribute('aria-expanded', 'false')
    })
  }

  test('a click switches in one update, and one outside closes @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADLESS)
    const books = trigger(preview, 'Books')
    await books.click()
    await expect(books).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('heading', { level: 1 }).click()
    await expect(books).toHaveAttribute('aria-expanded', 'false')

    await waitForExamplePreview(page, playgroundUrl, HEADER)
    const readLog = await recordOpen(page)
    await trigger(preview, 'Products').focus()
    await page.keyboard.press('Enter')
    await expect(link(preview, 'Billing')).toBeVisible()
    await trigger(preview, 'Resources').click()
    await expect(link(preview, 'Guides')).toBeVisible()
    await expect(link(preview, 'Billing')).toHaveCount(0)
    expect(await readLog()).toEqual(['Products', 'Resources'])
  })

  test('a link opened by keyboard and pressed by mouse is followed, and focus stays in the menu @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
    const products = trigger(preview, 'Products')
    await products.focus()
    await page.keyboard.press('Enter')
    const invoices = link(preview, 'Invoices')
    const [x, y] = await getCenter(invoices)
    await page.mouse.move(x, y)
    await page.mouse.down()
    // A browser that does not focus links must not close the panel yet.
    await page.waitForTimeout(100)
    await expect(invoices).toBeVisible()
    await page.mouse.up()
    await expect(page).toHaveURL(/#invoices$/)
    await expect(invoices).toHaveCount(0)

    // By keyboard, focus was in the panel.
    await products.focus()
    await page.keyboard.press('Enter')
    await link(preview, 'Reports').focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#reports$/)
    await expect(products).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(link(preview, 'Reports')).toBeVisible()
    await page.goBack()
    await expect(link(preview, 'Reports')).toHaveCount(0)
  })

  test('Escape dismisses a hovered panel and leaves focus alone @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
    const resources = trigger(preview, 'Resources')
    await resources.focus()
    const [x, y] = await getCenter(trigger(preview, 'Products'))
    await page.mouse.move(x - 3, y)
    await page.mouse.move(x, y)
    await expect(link(preview, 'Billing')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(link(preview, 'Billing')).toHaveCount(0)
    await expect(resources).toBeFocused()
    await page.mouse.move(x + 3, y)
    await page.waitForTimeout(300)
    await expect(link(preview, 'Billing')).toHaveCount(0)
  })

  test('a panel without room below its trigger opens above it, and never leaves the window @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 })
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
    const nav = preview.locator('nav')
    const products = trigger(preview, 'Products')
    const panel = preview.locator('[data-part=content]')
    /** Puts the menu `top` pixels from the top of a page that cannot scroll. */
    const place = (top: number) =>
      nav.evaluate(
        (element, value) => {
          Object.assign(element.style, {
            position: 'fixed',
            insetBlockStart: value,
          })
        },
        `${String(top)}px`,
      )

    await place(520)
    await products.click()
    await expect
      .poll(async () => {
        const [box, anchor] = [await getBox(panel), await getBox(products)]
        return box.y >= 0 && box.y + box.height <= anchor.y
      })
      .toBe(true)
    await page.keyboard.press('Tab')
    await expect(link(preview, 'Billing')).toBeFocused()

    // With hover, the way up to the panel is as good as the way down.
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await page.mouse.move(1, 1)
    const start = await getCenter(products)
    await glide(page, [1, 1], start)
    await expect(panel).toBeVisible()
    await glide(page, start, await getCenter(panel))
    await page.waitForTimeout(400)
    await expect(panel).toBeVisible()

    // No room on either side: it scrolls in what there is.
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await page.setViewportSize({ width: 800, height: 200 })
    await place(60)
    await products.click()
    await expect
      .poll(async () => {
        const box = await getBox(panel)
        return box.y >= 0 && box.y + box.height <= 200
      })
      .toBe(true)
  })

  test('panels fit a narrow and a low window, and pass axe', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 600 })
    for (const id of [HEADER, FULL, HEADLESS] as const) {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      await expectNoAxeViolations(page)
      const last = preview.locator('[data-part=trigger]').last()
      await last.click()
      const panel = preview.locator('[data-part=content]')
      await expect(panel).toBeVisible()
      await page.mouse.move(1, 1)
      await expect
        .poll(() => panel.evaluate((element) => element.getAnimations().length))
        .toBe(0)
      const box = await getBox(panel)
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(320)
      await expectNoAxeViolations(page)
    }

    const narrow = await waitForExamplePreview(page, playgroundUrl, NARROW)
    await trigger(narrow, 'Menu').click()
    const drawer = page.getByRole('dialog', { name: 'Harbor' })
    await trigger(drawer, 'Products').click()
    await expect(link(drawer, 'Billing')).toBeVisible()
    await expectNoAxeViolations(page)

    // Low enough to scroll, with room to do so below the trigger.
    await page.setViewportSize({ width: 800, height: 440 })
    const preview = await waitForExamplePreview(page, playgroundUrl, FULL)
    await trigger(preview, 'Products').click()
    const panel = preview.locator('[data-part=content]')
    await expect
      .poll(async () => {
        const box = await getBox(panel)
        return box.y + box.height
      })
      .toBeLessThanOrEqual(440)
    expect(
      await panel.evaluate(
        (element) => element.scrollHeight > element.clientHeight,
      ),
    ).toBe(true)
    const menu = await getBox(preview.locator('nav'))
    const box = await getBox(panel)
    expect(Math.abs(box.width - menu.width)).toBeLessThan(1)
  })
})

test.describe('GhostNavigationMenu touch @component:GhostNavigationMenu', () => {
  test.use({ hasTouch: true })

  test('every tap in a drawer reaches what was tapped @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    const preview = await waitForExamplePreview(page, playgroundUrl, NARROW)
    await trigger(preview, 'Menu').tap()
    const drawer = page.getByRole('dialog', { name: 'Harbor' })
    const readLog = await recordOpen(page)
    await trigger(drawer, 'Products').tap()
    await expect(link(drawer, 'Billing')).toBeVisible()
    await trigger(drawer, 'Resources').tap()
    await expect(link(drawer, 'Guides')).toBeVisible()
    await expect(link(drawer, 'Billing')).toHaveCount(0)
    await trigger(drawer, 'Resources').tap()
    await expect(link(drawer, 'Guides')).toHaveCount(0)
    await trigger(drawer, 'Products').tap()
    // Text around the menu is not a way to close a panel in the page's flow.
    await drawer.getByText('Harbor').tap()
    await expect(link(drawer, 'Billing')).toBeVisible()
    expect(await readLog()).toEqual(['Products', 'Resources', '', 'Products'])
    await link(drawer, 'Invoices').tap()
    await expect(page).toHaveURL(/#invoices$/)
    await expect(drawer).toHaveCount(0)
  })

  test('a tap toggles a panel in a row, and one outside closes it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADER)
    const products = trigger(preview, 'Products')
    await products.tap()
    await expect(link(preview, 'Billing')).toBeVisible()
    await products.tap()
    await expect(link(preview, 'Billing')).toHaveCount(0)
    await products.tap()
    await trigger(preview, 'Resources').tap()
    await expect(link(preview, 'Guides')).toBeVisible()
    await page.getByRole('heading', { level: 1 }).tap()
    await expect(link(preview, 'Guides')).toHaveCount(0)
  })
})
