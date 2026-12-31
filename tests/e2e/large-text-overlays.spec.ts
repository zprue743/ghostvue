import type { Locator, Page } from '@playwright/test'

import {
  expect,
  expectNoAxeViolations,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * Examples whose overlay is longer than a phone window with 200% text
 * (popover spec, "Long popovers amendment"; date picker spec, "Available
 * height amendment"). Touch screens get the larger targets.
 */
test.use({ viewport: { width: 375, height: 667 }, hasTouch: true })

type ExampleId = Parameters<typeof waitForExamplePreview>[2]

async function openExample(page: Page, playgroundUrl: string, id: ExampleId) {
  const preview = await waitForExamplePreview(page, playgroundUrl, id)
  await page.addStyleTag({ content: ':root { font-size: 200% }' })
  return preview
}

async function expectInWindow(page: Page, locator: Locator) {
  await expect(async () => {
    await locator.evaluate((node) =>
      Promise.all(node.getAnimations().map((animation) => animation.finished)),
    )
    const rect = await locator.boundingBox()
    const size = page.viewportSize()
    if (!rect || !size) throw new Error('The surface is not laid out')
    expect(rect.y).toBeGreaterThanOrEqual(-0.5)
    expect(rect.y + rect.height).toBeLessThanOrEqual(size.height + 0.5)
    expect(rect.x).toBeGreaterThanOrEqual(-0.5)
    expect(rect.x + rect.width).toBeLessThanOrEqual(size.width + 0.5)
  }).toPass({ timeout: 5000 })
}

/** Nothing clips `item`: not the window, and not the surface that scrolls. */
const expectShown = (item: Locator) =>
  expect(item).toBeInViewport({ ratio: 0.9 })

type End = 'end' | 'start'

/** How far `surface` can still scroll to its end or its start. */
const distanceTo = (surface: Locator, end: End) =>
  surface.evaluate((node, target): [x: number, y: number] => {
    const isEnd = target === 'end'
    return [
      (isEnd ? node.scrollWidth - node.clientWidth : 0) - node.scrollLeft,
      (isEnd ? node.scrollHeight - node.clientHeight : 0) - node.scrollTop,
    ]
  }, end)

async function wheel(page: Page, surface: Locator, end: End) {
  await surface.hover()
  // No further than the end, or the page under it would scroll too.
  await page.mouse.wheel(...(await distanceTo(surface, end)))
}

/** Drags a finger across `surface` until it has arrived. */
async function swipe(page: Page, surface: Locator, end: End) {
  const rect = await surface.boundingBox()
  if (!rect) throw new Error('The surface is not laid out')
  const center = [rect.x + rect.width / 2, rect.y + rect.height / 2] as const
  const reach = [rect.width * 0.4, rect.height * 0.4] as const
  const client = await page.context().newCDPSession(page)
  const touch = (type: string, axis: 0 | 1, offset: number) =>
    client.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints: [
        {
          x: center[0] + (axis === 0 ? offset : 0),
          y: center[1] + (axis === 1 ? offset : 0),
        },
      ],
    })
  await expect(async () => {
    const left = await distanceTo(surface, end)
    // One axis at a time: a drag keeps to the one it started on.
    const axis = Math.abs(left[1]) > 1 ? 1 : 0
    if (Math.abs(left[axis]) > 1) {
      // The finger moves against the scroll direction.
      const start = Math.sign(left[axis]) * reach[axis]
      await touch('touchStart', axis, start)
      for (let step = 1; step <= 8; step++) {
        await touch('touchMove', axis, start * (1 - step / 4))
      }
      // Rest before lifting, or the momentum scrolls on under the next steps.
      await page.waitForTimeout(100)
      await touch('touchMove', axis, -start)
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
    }
    const [x, y] = await distanceTo(surface, end)
    expect(Math.abs(x) + Math.abs(y)).toBeLessThanOrEqual(2)
  }).toPass({ timeout: 10_000, intervals: [50] })
  await client.detach()
}

/** Both ends can be scrolled to, by wheel and by touch. */
async function expectBothEnds(
  page: Page,
  scroller: Locator,
  first: Locator,
  last: Locator,
) {
  for (const scroll of [wheel, swipe]) {
    await scroll(page, scroller, 'end')
    await expectShown(last)
    await scroll(page, scroller, 'start')
    await expectShown(first)
  }
}

for (const height of [667, 480]) {
  test(`the sharing panel can be used at 200% text, ${String(height)}px high`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height })
    const preview = await openExample(
      page,
      playgroundUrl,
      'popover/share-settings',
    )
    const share = preview.getByRole('button', { name: 'Share', exact: true })
    await share.focus()
    await page.keyboard.press('Enter')
    const panel = page.getByRole('dialog')
    await expect(panel).toHaveAttribute('data-overflow', 'vertical')
    await expectInWindow(page, panel)

    // The first control is below the part that shows in the lower window.
    const restricted = panel.getByRole('radio', { name: 'Restricted' })
    await expect(restricted).toBeFocused()
    await expectShown(restricted)

    const title = panel.getByText('Share “Q3 launch plan”')
    const done = panel.getByRole('button', { name: 'Done' })
    await expectBothEnds(page, panel, title, done)

    // With the keyboard: every control, then both ends from the panel itself.
    // The segmented control is disabled while access is restricted. It scrolls
    // at this text size, so it is a Tab stop itself and the arrow keys scroll it.
    const role = panel.locator('.ghost-segmented-control')
    await page.keyboard.press('Tab')
    await expect(role).toBeFocused()
    await expectShown(role)
    const label = role.getByRole('button').last()
    await expect(async () => {
      await page.keyboard.press('ArrowRight')
      await expect(label).toBeInViewport({ ratio: 0.99, timeout: 100 })
    }).toPass({ timeout: 10_000, intervals: [50] })
    for (const name of ['Editors can invite others', 'Viewers can download']) {
      await page.keyboard.press('Tab')
      const control = panel.getByRole('switch', { name })
      await expect(control).toBeFocused()
      await expectShown(control)
    }
    await page.keyboard.press('Tab')
    await expect(done).toBeFocused()
    await expectShown(done)

    await share.focus()
    await page.keyboard.press('Tab')
    await expect(panel).toBeFocused()
    await page.keyboard.press('End')
    await expectShown(done)
    await page.keyboard.press('Home')
    await expectShown(title)
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
  })
}

for (const [id, lastDay] of [
  ['date-picker/basic', 'December 5, 2026'],
  ['date-picker/range', 'December 5, 2026'],
] as const) {
  test(`${id} can be used at 200% text`, async ({ page, playgroundUrl }) => {
    const preview = await openExample(page, playgroundUrl, id)
    await preview.locator('[data-part="trigger"]').click()
    const calendar = page.getByRole('dialog')
    await expect(calendar).toBeVisible()
    await expectInWindow(page, calendar)

    const close = calendar.locator('[data-part="close"]')
    const previous = calendar.locator('[data-part="prev"]')
    const next = calendar.locator('[data-part="next"]')
    const last = calendar.locator('[data-part="cell"]').last()
    await expect(last).toHaveAttribute('aria-label', new RegExp(lastDay))
    await expectBothEnds(page, calendar, previous, last)

    for (const control of [close, previous, next]) {
      await calendar.evaluate((node) => {
        node.scrollTop = node.scrollHeight
      })
      // From the last stop, Tab wraps to the first.
      await calendar.locator('[data-part="cell"][tabindex="0"]').focus()
      const steps = [close, previous, next].indexOf(control) + 1
      for (let step = 0; step < steps; step++) {
        await page.keyboard.press('Tab')
      }
      await expect(control).toBeFocused()
      await expectShown(control)
    }
    await calendar.locator('[data-part="cell"][tabindex="0"]').focus()
    for (let week = 0; week < 5; week++) {
      await page.keyboard.press('ArrowDown')
    }
    await expectShown(calendar.locator('[data-part="cell"]:focus'))
    await expectInWindow(page, calendar)
  })
}

test('the list of time-picker/headless can be used at 200% text', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 375, height: 480 })
  const preview = await openExample(page, playgroundUrl, 'time-picker/headless')
  const input = preview.locator('[data-part="input"]').first()
  await preview.locator('[data-part="trigger"]').first().click()
  const list = page.getByRole('listbox')
  await expect(list).toBeVisible()
  await expectInWindow(page, page.locator('[data-part="content"]'))
  const options = list.getByRole('option')
  await expectBothEnds(page, list, options.first(), options.last())

  await expect(input).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expectShown(list.locator('[data-highlighted]'))
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expectShown(list.locator('[data-highlighted]'))
})
