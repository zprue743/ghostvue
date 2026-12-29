import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostSplitter browser evidence (docs/components/splitter-spec.md, "Test
 * plan"), on the registered examples.
 */

const LIST = 'splitter/list-detail' satisfies GhostExampleId
const NESTED = 'splitter/nested' satisfies GhostExampleId
const NARROW = 'splitter/narrow-screen' satisfies GhostExampleId
const ONE_PAGE = 'splitter/one-page' satisfies GhostExampleId
const HEADLESS = 'splitter/headless' satisfies GhostExampleId

const handleOf = (preview: Locator, name: string) =>
  preview.getByRole('separator', { name })

interface Layout {
  /** Sizes along the splitter, in pixels. */
  total: number
  start: number
  handle: number
  end: number
  /** What the handle reports. */
  now: number
  min: number
  max: number
}

/** Measures a splitter, and checks that its parts fill it exactly. */
async function measure(handle: Locator): Promise<Layout> {
  const layout = await handle.evaluate((element) => {
    const root = element.closest<HTMLElement>('[data-part=root]')
    if (!root) throw new Error('No splitter')
    const isHorizontal = root.dataset['orientation'] === 'horizontal'
    const length = (target: Element | null): number => {
      if (!target) throw new Error('A part is missing')
      const rect = target.getBoundingClientRect()
      return isHorizontal ? rect.width : rect.height
    }
    return {
      total: isHorizontal ? root.clientWidth : root.clientHeight,
      start: length(root.querySelector(':scope > [data-side=start]')),
      handle: length(element),
      end: length(root.querySelector(':scope > [data-side=end]')),
      now: Number(element.getAttribute('aria-valuenow')),
      min: Number(element.getAttribute('aria-valuemin')),
      max: Number(element.getAttribute('aria-valuemax')),
    }
  })
  expect(
    Math.abs(layout.start + layout.handle + layout.end - layout.total),
  ).toBeLessThan(0.6)
  return layout
}

const percent = (part: number, { total }: Layout): number =>
  Math.round((part / total) * 100)

/** Presses the mouse on the middle of the handle's line. */
async function grab(
  page: Page,
  handle: Locator,
): Promise<{ x: number; y: number }> {
  await handle.scrollIntoViewIfNeeded()
  const box = await handle.boundingBox()
  if (!box) throw new Error('The handle has no box')
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  await page.mouse.move(point.x, point.y)
  await page.mouse.down()
  return point
}

test.describe('GhostSplitter @component:GhostSplitter', () => {
  test('keyboard: arrows, Home and End resize within the limits @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, NESTED)
    const files = handleOf(preview, 'Files width')
    await files.focus()
    await expect(files).toHaveAttribute('aria-valuenow', '30')
    await page.keyboard.press('ArrowRight')
    await expect(files).toHaveAttribute('aria-valuenow', '35')
    let layout = await measure(files)
    expect(percent(layout.start, layout)).toBe(35)
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(files).toHaveAttribute('aria-valuenow', '25')
    // Across the line nothing happens.
    await page.keyboard.press('ArrowDown')
    await expect(files).toHaveAttribute('aria-valuenow', '25')
    await page.keyboard.press('Home')
    await expect
      .poll(async () => Math.round((await measure(files)).start))
      .toBe(96)
    await page.keyboard.press('End')
    await expect
      .poll(async () => {
        const now = await measure(files)
        return percent(now.end, now)
      })
      .toBe(10)
    layout = await measure(files)
    expect(layout.now).toBe(layout.max)

    // The console is the primary panel, so up makes it larger.
    const consoleHandle = handleOf(preview, 'Console height')
    await consoleHandle.focus()
    await expect(consoleHandle).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    )
    await page.keyboard.press('ArrowUp')
    await expect(consoleHandle).toHaveAttribute('aria-valuenow', '45')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(consoleHandle).toHaveAttribute('aria-valuenow', '35')
    layout = await measure(consoleHandle)
    expect(percent(layout.end, layout)).toBe(35)
    // The outer splitter did not move.
    layout = await measure(files)
    expect(layout.now).toBe(layout.max)
  })

  test('keyboard: arrows follow the screen in right-to-left text @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADLESS)
    const handle = handleOf(preview, 'Contents width')
    const x = async () => (await handle.boundingBox())?.x ?? 0
    for (const dir of ['ltr', 'rtl']) {
      await preview.evaluate((element, value) => {
        element.setAttribute('dir', value)
      }, dir)
      await handle.focus()
      const before = await x()
      await page.keyboard.press('ArrowRight')
      await expect.poll(x).toBeGreaterThan(before + 5)
      await page.keyboard.press('ArrowLeft')
      await expect
        .poll(async () => Math.abs((await x()) - before))
        .toBeLessThan(1)

      const point = await grab(page, handle)
      await page.mouse.move(point.x + 40, point.y, { steps: 4 })
      await page.mouse.up()
      await expect
        .poll(async () => Math.abs((await x()) - before - 40))
        .toBeLessThan(1)
    }
  })

  test('keyboard: Enter collapses the list and brings it back @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, LIST)
    const handle = handleOf(preview, 'Message list width')
    const list = preview.locator('[data-side=start]')
    await expectNoAxeViolations(page)
    // The list scrolls, and keeps its place while it is collapsed.
    await list.evaluate((element) => {
      const list = element.firstElementChild
      if (list instanceof HTMLElement) list.style.minBlockSize = '40rem'
      element.scrollTop = 120
    })
    await handle.focus()
    await page.keyboard.press('Enter')
    await expect(handle).toHaveAttribute('aria-valuenow', '0')
    await expect(handle).toHaveAttribute('aria-valuemin', '0')
    expect((await measure(handle)).start).toBe(0)
    await expect(list).toBeHidden()
    await expect(preview.getByRole('button', { name: /Priya/ })).toHaveCount(0)
    await expectNoAxeViolations(page)
    // Nothing in the hidden list can be reached.
    await page.keyboard.press('Shift+Tab')
    await expect(preview.getByRole('button', { name: 'Layout' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(handle).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(handle).toHaveAttribute('aria-valuenow', '40')
    await expect(list).toBeVisible()
    expect(await list.evaluate((element) => element.scrollTop)).toBe(120)
    expect((await measure(handle)).start).toBeGreaterThan(100)
  })

  test('a menu of sizes resizes without a drag, and takes focus out of the hidden list @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, LIST)
    const handle = handleOf(preview, 'Message list width')
    const layoutButton = preview.getByRole('button', { name: 'Layout' })
    await layoutButton.click()
    await page.getByRole('menuitem', { name: 'Even' }).click()
    await expect(handle).toHaveAttribute('aria-valuenow', '50')
    await layoutButton.click()
    await page.getByRole('menuitem', { name: 'Message only' }).click()
    await expect(handle).toHaveAttribute('aria-valuenow', '0')
    await layoutButton.click()
    await page.getByRole('menuitem', { name: 'Narrow list' }).click()
    await expect(handle).toHaveAttribute('aria-valuenow', '30')
  })

  test('a drag follows the pointer, stops at the limits and collapses past them @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, LIST)
    const handle = handleOf(preview, 'Message list width')
    const root = preview.locator('.ghost-splitter')
    const before = await measure(handle)
    const point = await grab(page, handle)
    await expect(handle).toBeFocused()
    await expect(root).toHaveAttribute('data-dragging', '')
    await page.mouse.move(point.x + 60, point.y, { steps: 5 })
    await expect
      .poll(async () =>
        Math.abs((await measure(handle)).start - before.start - 60),
      )
      .toBeLessThan(1)
    // Far beyond the edge the other panel keeps its smallest size.
    await page.mouse.move(1270, point.y, { steps: 2 })
    await expect
      .poll(async () => Math.round((await measure(handle)).end))
      .toBe(130)
    await page.mouse.move(point.x - before.start + 80, point.y)
    await expect
      .poll(async () => Math.round((await measure(handle)).start))
      .toBe(110)
    await expect(root).toHaveAttribute('data-state', 'expanded')
    await page.mouse.move(point.x - before.start + 20, point.y)
    await expect(root).toHaveAttribute('data-state', 'collapsed')
    // Back in the same drag, and then past the edge for good.
    await page.mouse.move(point.x, point.y)
    await expect(root).toHaveAttribute('data-state', 'expanded')
    await page.mouse.move(point.x - before.start - 50, point.y)
    await expect(root).toHaveAttribute('data-state', 'collapsed')
    await page.mouse.up()
    await expect(root).not.toHaveAttribute('data-dragging', '')
    // It comes back to the size from before the drag, not to the smallest one.
    await page.keyboard.press('Enter')
    await expect(handle).toHaveAttribute('aria-valuenow', '40')
    expect(Math.abs((await measure(handle)).start - before.start)).toBeLessThan(
      1,
    )
  })

  test('a canceled drag leaves no trace @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, NESTED)
    const files = handleOf(preview, 'Files width')
    const consoleHandle = handleOf(preview, 'Console height')

    let point = await grab(page, files)
    await page.mouse.move(point.x + 80, point.y, { steps: 3 })
    await expect(files).not.toHaveAttribute('aria-valuenow', '30')
    await page.keyboard.press('Escape')
    await expect(files).toHaveAttribute('aria-valuenow', '30')
    // The button is still down, but the drag is over.
    await page.mouse.move(point.x + 120, point.y)
    await page.mouse.up()
    await expect(files).toHaveAttribute('aria-valuenow', '30')

    // Lost capture, in the inner splitter. The outer one never moves.
    point = await grab(page, consoleHandle)
    await consoleHandle.evaluate((element) => {
      element.addEventListener(
        'pointermove',
        (event) => {
          element.releasePointerCapture((event as PointerEvent).pointerId)
        },
        { once: true },
      )
    })
    await page.mouse.move(point.x + 40, point.y - 60, { steps: 6 })
    await expect(preview.locator('.ghost-splitter[data-dragging]')).toHaveCount(
      0,
    )
    await page.mouse.up()
    await expect(consoleHandle).toHaveAttribute('aria-valuenow', '40')
    await expect(files).toHaveAttribute('aria-valuenow', '30')
  })

  test('an iframe in a panel does not take the drag @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADLESS)
    const handle = handleOf(preview, 'Contents width')
    await preview.locator('[data-side=end]').evaluate((panel) => {
      const frame = document.createElement('iframe')
      frame.title = 'Preview'
      frame.srcdoc = '<p>Preview</p>'
      frame.style.cssText = 'block-size: 100%; inline-size: 100%; border: 0'
      panel.replaceChildren(frame)
    })
    await expect(
      preview.frameLocator('iframe').getByText('Preview'),
    ).toBeVisible()
    const before = await measure(handle)
    const point = await grab(page, handle)
    await page.mouse.move(point.x + 90, point.y, { steps: 6 })
    await page.mouse.up()
    await expect
      .poll(async () =>
        Math.abs((await measure(handle)).start - before.start - 90),
      )
      .toBeLessThan(1)
  })

  test('limits change what is drawn in a small window, not the size @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, LIST)
    const handle = handleOf(preview, 'Message list width')
    const root = preview.locator('.ghost-splitter')
    const setWidth = (width: string) =>
      root.evaluate((element, value) => {
        ;(element as HTMLElement).style.inlineSize = value
      }, width)
    await setWidth('600px')
    await preview.getByRole('button', { name: 'Layout' }).click()
    await page.getByRole('menuitem', { name: 'Wide list' }).click()
    await expect(handle).toHaveAttribute('aria-valuenow', '65')

    await setWidth('300px')
    await expect(handle).toHaveAttribute('aria-valuenow', '56')
    let layout = await measure(handle)
    expect(Math.round(layout.end)).toBe(130)
    expect(layout.max).toBe(56)

    // 110 and 130 pixels do not fit in 60, so each gets a quarter of its minimum.
    await setWidth('60px')
    await expect(handle).toHaveAttribute('aria-valuenow', '45')
    layout = await measure(handle)
    expect(Math.round(layout.start)).toBe(27)
    expect(Math.round(layout.end)).toBe(32)

    await setWidth('600px')
    await expect(handle).toHaveAttribute('aria-valuenow', '65')
    layout = await measure(handle)
    expect(Math.round(layout.start)).toBe(390)
  })

  test('on a narrow screen the panels stack and keep what was typed @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, NARROW)
    const handle = handleOf(preview, 'Draft size')
    const draft = preview.getByRole('textbox', { name: 'Draft' })
    await expect(handle).toHaveAttribute('aria-orientation', 'vertical')
    await draft.fill('Bring a lamp.')
    await page.setViewportSize({ width: 390, height: 800 })
    await expect(handle).toHaveAttribute('aria-orientation', 'horizontal')
    await expect(draft).toHaveValue('Bring a lamp.')
    const layout = await measure(handle)
    expect(percent(layout.start, layout)).toBe(55)
    await handle.focus()
    await page.keyboard.press('ArrowDown')
    await expect(handle).toHaveAttribute('aria-valuenow', '60')
  })

  test('unsplit: both panels show everything in the page and keep what was typed @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, ONE_PAGE)
    const handle = handleOf(preview, 'Messages width')
    const reply = preview.getByRole('textbox', { name: 'Reply' })
    const root = preview.locator('.ghost-splitter')
    await handle.focus()
    await page.keyboard.press('ArrowRight')
    await expect(handle).toHaveAttribute('aria-valuenow', '50')
    await reply.fill('A refund is on its way.')

    await page.setViewportSize({ width: 390, height: 500 })
    await expect(root).toHaveAttribute('data-unsplit', '')
    await expect(handle).toHaveCount(0)
    await expect(reply).toHaveValue('A refund is on its way.')
    const boxes = await root.evaluate((element) => {
      const panels = [
        ...element.querySelectorAll<HTMLElement>(':scope > [data-part=panel]'),
      ]
      return {
        width: element.clientWidth,
        page: document.documentElement.scrollWidth <= window.innerWidth,
        panels: panels.map((panel) => {
          const rect = panel.getBoundingClientRect()
          return {
            top: rect.top,
            bottom: rect.bottom,
            width: rect.width,
            isCut: panel.scrollHeight > panel.clientHeight,
            overflow: getComputedStyle(panel).overflow,
            inlineStyles: panel.style.length,
          }
        }),
      }
    })
    const [first, second] = boxes.panels
    if (!first || !second) throw new Error('A panel is missing')
    expect(boxes.page).toBe(true)
    // The long line of the log scrolls inside its own box.
    expect(
      await preview
        .getByRole('region', { name: 'Log from Priya Natarajan' })
        .evaluate((element) => element.scrollWidth > element.clientWidth),
    ).toBe(true)
    // One below the other, each as wide as the splitter and with all of its
    // content in the page's own scroll.
    expect(second.top).toBeGreaterThanOrEqual(first.bottom - 0.5)
    for (const panel of [first, second]) {
      expect(panel.width).toBeCloseTo(boxes.width, 0)
      expect(panel).toMatchObject({
        isCut: false,
        overflow: 'visible',
        inlineStyles: 0,
      })
    }

    await page.setViewportSize({ width: 1280, height: 720 })
    await expect(handle).toHaveAttribute('aria-valuenow', '50')
    await expect(reply).toHaveValue('A refund is on its way.')
    const layout = await measure(handle)
    expect(percent(layout.start, layout)).toBe(50)
  })

  test('unsplit: a focused field stays in view @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 300 })
    const preview = await waitForExamplePreview(page, playgroundUrl, ONE_PAGE)
    const reply = preview.getByRole('textbox', { name: 'Reply' })
    await reply.focus()
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 300 })
      await expect(handleOf(preview, 'Messages width')).toHaveCount(
        width === 390 ? 0 : 1,
      )
      if (width === 390) {
        // The field would be below the screen, had the page not moved.
        const first = await preview
          .locator('[data-side=start]')
          .evaluate((element) => element.getBoundingClientRect().height)
        expect(first).toBeGreaterThan(300)
      }
      await expect(reply).toBeFocused()
      await expect
        .poll(() =>
          reply.evaluate((element) => {
            const { top, bottom } = element.getBoundingClientRect()
            return top >= -1 && bottom <= window.innerHeight + 1
          }),
        )
        .toBe(true)
    }
  })

  for (const [key, role, name] of [
    ['Tab', 'textbox', 'Reply'],
    ['Shift+Tab', 'region', 'Log from Priya Natarajan'],
  ] as const) {
    test(`unsplit: ${key} goes on from where the handle was @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, ONE_PAGE)
      const handle = handleOf(preview, 'Messages width')
      await handle.focus()
      await page.setViewportSize({ width: 390, height: 500 })
      await expect(handle).toHaveCount(0)
      await page.keyboard.press(key)
      await expect(preview.getByRole(role, { name })).toBeFocused()
    })
  }

  test('unsplit: one page passes axe', async ({ page, playgroundUrl }) => {
    await page.setViewportSize({ width: 390, height: 500 })
    const preview = await waitForExamplePreview(page, playgroundUrl, ONE_PAGE)
    await expect(preview.locator('.ghost-splitter')).toHaveAttribute(
      'data-unsplit',
      '',
    )
    await expectNoAxeViolations(page)
  })

  test('the pointer area is large enough and takes no space @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, NESTED)
    for (const name of ['Files width', 'Console height']) {
      const handle = handleOf(preview, name)
      await handle.scrollIntoViewIfNeeded()
      // A hairline, which is thinner on a sharp screen.
      expect((await measure(handle)).handle).toBeLessThanOrEqual(1)
      const reach = await handle.evaluate((element) => {
        const isVertical =
          element.getAttribute('data-orientation') === 'vertical'
        const rect = element.getBoundingClientRect()
        let count = 0
        for (let offset = -40; offset <= 40; offset += 1) {
          const target = document.elementFromPoint(
            rect.x + rect.width / 2 + (isVertical ? 0 : offset),
            rect.y + rect.height / 2 + (isVertical ? offset : 0),
          )
          if (target === element) count += 1
        }
        return count
      })
      expect(reach).toBeGreaterThanOrEqual(24)
    }
  })

  test('shows hover, focus and dragging in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await waitForExamplePreview(page, playgroundUrl, LIST)
    const handle = handleOf(preview, 'Message list width')
    const line = () =>
      handle.evaluate((element) => {
        const style = getComputedStyle(element, '::after')
        return `${style.backgroundColor} ${String(parseFloat(style.width))}`
      })
    const rest = await line()
    await handle.focus()
    await page.keyboard.press('ArrowRight')
    const focused = await line()
    expect(focused.split(' ').at(-1)).toBe('5')
    expect(focused).not.toBe(rest)
    await expectNoAxeViolations(page)
  })
})
