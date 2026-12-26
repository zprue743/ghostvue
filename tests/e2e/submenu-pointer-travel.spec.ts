import type { Locator, Page } from '@playwright/test'

import { AxeBuilder, expect, playgroundTest as test } from '../support'

/*
 * Pointer travel toward a submenu (docs/components/submenu-spec.md, "Pointer
 * travel"). The fixture page is apps/playground/submenu-travel.html. Each case
 * moves a real mouse in steps and advances a paused clock, so no test sleeps
 * and every hover delay is exact. Every case runs in each host; the crossing
 * cases also run with a flipped child, a portaled child and right to left.
 */

interface Host {
  kind: 'dropdown' | 'context' | 'menubar'
  /** Opens the root menu from its focused trigger. */
  key: string
}

const HOSTS: Host[] = [
  { kind: 'dropdown', key: 'Enter' },
  { kind: 'context', key: 'Shift+F10' },
  { kind: 'menubar', key: 'Enter' },
]

const VARIANTS = [
  { name: 'inline', query: '' },
  { name: 'flipped', query: '&flip' },
  { name: 'portaled', query: '&portal' },
  { name: 'right to left', query: '&rtl' },
] as const

interface Box {
  x: number
  y: number
  width: number
  height: number
}

interface Point {
  x: number
  y: number
}

const fileTrigger = (page: Page) => page.getByTestId('File-trigger')
const subTrigger = (page: Page, name: string) =>
  page.getByRole('menuitem', { name, exact: true })

async function box(locator: Locator): Promise<Box> {
  const found = await locator.boundingBox()
  if (!found) throw new Error('Element has no box')
  return found
}

const center = (area: Box): Point => ({
  x: area.x + area.width / 2,
  y: area.y + area.height / 2,
})

const inside = (area: Box, point: Point) =>
  point.x >= area.x &&
  point.x <= area.x + area.width &&
  point.y >= area.y &&
  point.y <= area.y + area.height

async function openPage(
  page: Page,
  playgroundUrl: string,
  query: string,
  options: { clock?: boolean } = {},
): Promise<string[]> {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  // Counts the document's pointermove listeners, so a test can show that a
  // journey leaves none behind.
  await page.addInitScript(() => {
    const listeners = new Set<unknown>()
    const add = document.addEventListener.bind(document)
    const remove = document.removeEventListener.bind(document)
    document.addEventListener = (
      ...args: Parameters<Document['addEventListener']>
    ) => {
      if (args[0] === 'pointermove') listeners.add(args[1])
      add(...args)
    }
    document.removeEventListener = (
      ...args: Parameters<Document['removeEventListener']>
    ) => {
      if (args[0] === 'pointermove') listeners.delete(args[1])
      remove(...args)
    }
    Object.defineProperty(window, '__pointermoveListeners', {
      get: () => listeners.size,
    })
  })
  if (options.clock !== false) await page.clock.install()
  await page.goto(
    new URL(`/submenu-travel.html?kind=${query}`, playgroundUrl).href,
  )
  await page.addStyleTag({
    content: `*, *::before, *::after {
      animation: none !important;
      transition: none !important;
    }`,
  })
  await expect(fileTrigger(page)).toBeVisible()
  if (options.clock !== false) {
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
  }
  return errors
}

const pointermoveListeners = (page: Page) =>
  page.evaluate(() =>
    Number(Reflect.get(window, '__pointermoveListeners') ?? 0),
  )

async function openRoot(page: Page, host: Host): Promise<void> {
  await fileTrigger(page).focus()
  await page.keyboard.press(host.key)
  await expect(subTrigger(page, 'Delete')).toBeFocused()
}

/** Hovers a trigger until its child is open and placed. Focus stays put. */
async function hoverOpen(page: Page, name: string): Promise<void> {
  const trigger = subTrigger(page, name)
  await page.mouse.move(...xy(center(await box(trigger))))
  await page.clock.runFor(100)
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId(`${name}-content`)).toHaveAttribute(
    'data-placement',
    /./,
  )
  await page.clock.runFor(50)
}

const xy = (point: Point): [number, number] => [point.x, point.y]

interface Layout {
  trigger: Box
  child: Box
  /** 1 when the child is to the right of its trigger, -1 to the left. */
  side: 1 | -1
}

async function layout(page: Page, name: string): Promise<Layout> {
  const trigger = await box(subTrigger(page, name))
  const child = await box(page.getByTestId(`${name}-content`))
  const side = child.x >= trigger.x + trigger.width - 1 ? 1 : -1
  return { trigger, child, side }
}

/** Moves in steps of at most `size` pixels, running the clock between them. */
async function travel(
  page: Page,
  from: Point,
  to: Point,
  options: {
    size?: number
    ms?: number
    each?: (point: Point) => Promise<void>
  } = {},
): Promise<void> {
  const size = options.size ?? 2
  const count = Math.max(
    1,
    Math.ceil(
      Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) / size,
    ),
  )
  for (let index = 1; index <= count; index += 1) {
    const point = {
      x: from.x + ((to.x - from.x) * index) / count,
      y: from.y + ((to.y - from.y) * index) / count,
    }
    await page.mouse.move(point.x, point.y)
    await page.clock.runFor(options.ms ?? 100)
    await options.each?.(point)
  }
}

function events(page: Page): Promise<string[]> {
  return page
    .getByTestId('events')
    .innerText()
    .then((text) => text.split(' ').filter(Boolean))
}

async function expectExpanded(
  page: Page,
  name: string,
  value: 'true' | 'false',
): Promise<void> {
  await expect(subTrigger(page, name)).toHaveAttribute('aria-expanded', value)
}

for (const host of HOSTS) {
  test.describe(`${host.kind} submenu pointer travel`, () => {
    for (const variant of VARIANTS) {
      const query = `${host.kind}${variant.query}`

      test(`${variant.name}: a slow crossing reaches the child`, async ({
        page,
        playgroundUrl,
      }) => {
        const errors = await openPage(page, playgroundUrl, query)
        await openRoot(page, host)
        await hoverOpen(page, 'Share')
        const { trigger, child, side } = await layout(page, 'Share')
        if (variant.name === 'flipped') expect(side).toBe(-1)
        if (variant.name === 'right to left') expect(side).toBe(-1)
        const y = center(trigger).y
        const start = {
          x: side > 0 ? trigger.x + trigger.width - 2 : trigger.x + 2,
          y,
        }
        const end = {
          x: side > 0 ? child.x + 6 : child.x + child.width - 6,
          y,
        }
        expect(Math.abs(end.x - start.x)).toBeGreaterThan(30)
        await page.mouse.move(...xy(start))
        const before = await events(page)
        // 2 px every 100 ms: well over a second in the gap.
        await travel(page, start, end, {
          each: () => expectExpanded(page, 'Share', 'true'),
        })
        await page.clock.runFor(1000)
        await expectExpanded(page, 'Share', 'true')
        expect(await events(page)).toEqual(before)
        await expect(subTrigger(page, 'Delete')).toBeFocused()
        expect(await pointermoveListeners(page)).toBe(0)
        expect(errors).toEqual([])
      })

      test(`${variant.name}: so does the way back`, async ({
        page,
        playgroundUrl,
      }) => {
        await openPage(page, playgroundUrl, query)
        await openRoot(page, host)
        await hoverOpen(page, 'Share')
        const { trigger, child, side } = await layout(page, 'Share')
        const y = center(trigger).y
        const start = {
          x: side > 0 ? child.x + 4 : child.x + child.width - 4,
          y,
        }
        const end = {
          x: side > 0 ? trigger.x + trigger.width - 6 : trigger.x + 6,
          y,
        }
        await page.mouse.move(...xy(start))
        await page.clock.runFor(50)
        const before = await events(page)
        await travel(page, start, end, {
          each: () => expectExpanded(page, 'Share', 'true'),
        })
        await page.clock.runFor(1000)
        await expectExpanded(page, 'Share', 'true')
        // No close in the gap and no reopen on the trigger.
        expect(await events(page)).toEqual(before)
      })

      test(`${variant.name}: a diagonal path crosses other triggers`, async ({
        page,
        playgroundUrl,
      }) => {
        await openPage(page, playgroundUrl, query)
        await openRoot(page, host)
        await hoverOpen(page, 'Share')
        const { trigger, side } = await layout(page, 'Share')
        const export_ = await box(subTrigger(page, 'Export'))
        const print = await box(subTrigger(page, 'Print'))
        const last = await box(
          page.getByRole('menuitem', { name: 'Share 5', exact: true }),
        )
        // From the far end of Share to the near end of the last item, so the
        // line runs over Export and Print.
        const start = {
          x: trigger.x + trigger.width * (side > 0 ? 0.15 : 0.85),
          y: trigger.y + trigger.height - 2,
        }
        const target = {
          x: side > 0 ? last.x + 8 : last.x + last.width - 8,
          y: last.y + last.height / 2,
        }
        await page.mouse.move(...xy(start))
        let onExport = 0
        let onPrint = 0
        await travel(page, start, target, {
          size: 4,
          async each(point) {
            if (inside(export_, point)) onExport += 100
            if (inside(print, point)) onPrint += 100
            await expectExpanded(page, 'Export', 'false')
            await expectExpanded(page, 'Print', 'false')
            await expectExpanded(page, 'Share', 'true')
          },
        })
        expect(onExport).toBeGreaterThan(90)
        expect(onPrint).toBeGreaterThan(90)
        await page.clock.runFor(1000)
        await expectExpanded(page, 'Share', 'true')
        expect(
          (await events(page)).filter((e) => /^(Export|Print):/.test(e)),
        ).toEqual([])
      })
    }

    const query = host.kind

    /** Starts just inside Share's lower edge, at 60% across in reading order. */
    async function leaveDownward(page: Page): Promise<{
      start: Point
      layout: Layout
    }> {
      const current = await layout(page, 'Share')
      const { trigger, side } = current
      const start = {
        x: trigger.x + trigger.width * (side > 0 ? 0.6 : 0.4),
        y: trigger.y + trigger.height - 2,
      }
      await page.mouse.move(...xy(start))
      return { start, layout: current }
    }

    test('leaving the path switches promptly', async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, query)
      await openRoot(page, host)
      await hoverOpen(page, 'Share')
      const { start, layout: current } = await leaveDownward(page)
      // Onto Export, then away from the child: off the path.
      await page.mouse.move(start.x, start.y + 6)
      await page.mouse.move(start.x - current.side * 20, start.y + 12)
      await page.clock.runFor(89)
      await expectExpanded(page, 'Export', 'false')
      await page.clock.runFor(1)
      await expectExpanded(page, 'Export', 'true')
      await expectExpanded(page, 'Share', 'false')
      await expect(subTrigger(page, 'Delete')).toBeFocused()
    })

    test('stopping on the path is a choice', async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, query)
      await openRoot(page, host)
      await hoverOpen(page, 'Share')
      const { start, layout: current } = await leaveDownward(page)
      await page.mouse.move(start.x + current.side * 2, start.y + 4)
      await page.mouse.move(start.x + current.side * 8, start.y + 10)
      await page.clock.runFor(389)
      await expectExpanded(page, 'Export', 'false')
      await expectExpanded(page, 'Share', 'true')
      await page.clock.runFor(1)
      await expectExpanded(page, 'Export', 'true')
      await expectExpanded(page, 'Share', 'false')
    })

    test('Escape ends the journey', async ({ page, playgroundUrl }) => {
      await openPage(page, playgroundUrl, query)
      await openRoot(page, host)
      await hoverOpen(page, 'Share')
      const { trigger, side } = await layout(page, 'Share')
      const start = {
        x: side > 0 ? trigger.x + trigger.width - 2 : trigger.x + 2,
        y: center(trigger).y,
      }
      await page.mouse.move(...xy(start))
      await travel(page, start, { x: start.x + side * 16, y: start.y })
      // Focus never left the root menu, so Escape closes all of it.
      await page.keyboard.press('Escape')
      await expect(fileTrigger(page)).toBeFocused()
      await expect(page.getByTestId('File-content')).toBeHidden()
      const after = await events(page)
      await page.clock.runFor(1000)
      expect(await events(page)).toEqual(after)
      await expect(page.getByRole('menu')).toHaveCount(0)
      expect(await pointermoveListeners(page)).toBe(0)
    })

    test('Escape inside the child still closes one level', async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, query)
      await openRoot(page, host)
      const share = subTrigger(page, 'Share')
      await share.click()
      await page.clock.runFor(50)
      await expect(
        page.getByRole('menuitem', { name: 'Share 1', exact: true }),
      ).toBeFocused()
      const { trigger, side } = await layout(page, 'Share')
      const start = {
        x: side > 0 ? trigger.x + trigger.width - 2 : trigger.x + 2,
        y: center(trigger).y,
      }
      await page.mouse.move(...xy(start))
      await travel(page, start, { x: start.x + side * 16, y: start.y })
      await page.keyboard.press('Escape')
      await expectExpanded(page, 'Share', 'false')
      await expect(share).toBeFocused()
      await expect(page.getByTestId('File-content')).toBeVisible()
      await page.clock.runFor(1000)
      await expectExpanded(page, 'Share', 'false')
      await expect(share).toBeFocused()
      await expect(page.getByTestId('File-content')).toBeVisible()
    })

    for (const where of ['right after leaving the trigger', 'on the way']) {
      test(`a slip off the path ${where} is forgiven`, async ({
        page,
        playgroundUrl,
      }) => {
        await openPage(page, playgroundUrl, query)
        await openRoot(page, host)
        await hoverOpen(page, 'Share')
        const { start, layout: current } = await leaveDownward(page)
        const { side } = current
        const last = center(
          await box(
            page.getByRole('menuitem', { name: 'Share 5', exact: true }),
          ),
        )
        let point = { x: start.x + side * 2, y: start.y + 4 }
        await page.mouse.move(...xy(point))
        if (where === 'on the way') {
          const next = {
            x: point.x + (last.x - point.x) * 0.15,
            y: point.y + (last.y - point.y) * 0.15,
          }
          await travel(page, point, next, { size: 4 })
          point = next
        }
        const over = await page.evaluate(
          ({ x, y }) => document.elementFromPoint(x, y)?.textContent.trim(),
          point,
        )
        // Straight down, out of the area, for 20 ms.
        await page.mouse.move(point.x - side * 4, point.y + 10)
        await page.clock.runFor(20)
        await travel(page, point, last, { size: 4 })
        await page.clock.runFor(1000)
        await expectExpanded(page, 'Share', 'true')
        for (const name of ['Export', 'Print']) {
          await expectExpanded(page, name, 'false')
        }
        expect(over).toMatch(/Export|Print/)
        expect(
          (await events(page)).filter((e) => /^(Export|Print):true/.test(e)),
        ).toEqual([])
      })
    }

    test('a crossed trigger disabled or removed on the way never opens', async ({
      page,
      playgroundUrl,
    }) => {
      const errors = await openPage(page, playgroundUrl, query)
      await openRoot(page, host)
      await hoverOpen(page, 'Share')
      const { start, layout: current } = await leaveDownward(page)
      await page.mouse.move(start.x + current.side * 2, start.y + 4)
      await page.mouse.move(start.x + current.side * 8, start.y + 10)
      // A script click: no press, so the journey goes on.
      await page.getByTestId('disable-Export').evaluate((button) => {
        if (button instanceof HTMLElement) button.click()
      })
      await expect(subTrigger(page, 'Export')).toHaveAttribute(
        'aria-disabled',
        'true',
      )
      await page.clock.runFor(1000)
      await expectExpanded(page, 'Export', 'false')
      await expect(subTrigger(page, 'Delete')).toBeFocused()

      await hoverOpen(page, 'Share')
      const again = await leaveDownward(page)
      await page.mouse.move(again.start.x + current.side * 2, again.start.y + 4)
      await page.mouse.move(
        again.start.x + current.side * 8,
        again.start.y + 10,
      )
      await page.getByTestId('remove-Export').evaluate((button) => {
        if (button instanceof HTMLElement) button.click()
      })
      await expect(subTrigger(page, 'Export')).toHaveCount(0)
      await page.clock.runFor(1000)
      expect(
        (await events(page)).filter((e) => e.startsWith('Export:')),
      ).toEqual([])
      // Focus stays on a live item of the root menu.
      await expect(subTrigger(page, 'Delete')).toBeFocused()
      expect(errors).toEqual([])
    })

    test('the open trigger disabled or removed on the way ends the journey', async ({
      page,
      playgroundUrl,
    }) => {
      const errors = await openPage(page, playgroundUrl, query)
      await openRoot(page, host)
      await hoverOpen(page, 'Export')
      const { trigger, side } = await layout(page, 'Export')
      const start = {
        x: side > 0 ? trigger.x + trigger.width - 2 : trigger.x + 2,
        y: center(trigger).y,
      }
      await page.mouse.move(...xy(start))
      await travel(page, start, { x: start.x + side * 10, y: start.y })
      expect(await pointermoveListeners(page)).toBe(1)
      await page.getByTestId('disable-Export').evaluate((button) => {
        if (button instanceof HTMLElement) button.click()
      })
      await expectExpanded(page, 'Export', 'false')
      expect(await pointermoveListeners(page)).toBe(0)
      await page.clock.runFor(1000)
      await expectExpanded(page, 'Export', 'false')
      await page.getByTestId('remove-Export').evaluate((button) => {
        if (button instanceof HTMLElement) button.click()
      })
      await expect(subTrigger(page, 'Export')).toHaveCount(0)
      await page.clock.runFor(1000)
      for (const name of ['Share', 'Print']) {
        await expectExpanded(page, name, 'false')
      }
      expect(errors).toEqual([])
    })

    test('nothing is left running after an unmount mid-journey', async ({
      page,
      playgroundUrl,
    }) => {
      const errors = await openPage(page, playgroundUrl, query)
      await openRoot(page, host)
      await hoverOpen(page, 'Share')
      const { start, layout: current } = await leaveDownward(page)
      await page.mouse.move(start.x + current.side * 2, start.y + 4)
      await page.mouse.move(start.x - current.side * 20, start.y + 12)
      expect(await pointermoveListeners(page)).toBe(1)
      await page.getByTestId('unmount').evaluate((button) => {
        if (button instanceof HTMLElement) button.click()
      })
      await expect(fileTrigger(page)).toHaveCount(0)
      expect(await pointermoveListeners(page)).toBe(0)
      const after = await events(page)
      await page.clock.runFor(2000)
      expect(await events(page)).toEqual(after)
      expect(errors).toEqual([])
    })

    test('axe passes closed, with the root, and with a hovered child', async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, query, { clock: false })
      const scan = async () => {
        const results = await new AxeBuilder({ page })
          .include('.submenu-travel')
          .analyze()
        expect(results.violations).toEqual([])
      }
      await scan()
      await openRoot(page, host)
      await scan()
      const share = subTrigger(page, 'Share')
      await share.hover()
      await expect(share).toHaveAttribute('aria-expanded', 'true')
      await expect(page.getByRole('menu', { name: 'Share' })).toBeVisible()
      await expect(subTrigger(page, 'Delete')).toBeFocused()
      await scan()
    })
  })
}
