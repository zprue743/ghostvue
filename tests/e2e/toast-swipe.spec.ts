import type { CDPSession, Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Swiping toasts away (toast spec, "Swipe to dismiss"). The touches go through
 * the browser's own input pipeline, so `touch-action`, scrolling and the click
 * after a tap are the real ones. The fixture is apps/playground/src/ToastSwipe.vue.
 */

interface Point {
  x: number
  y: number
}

const toasts = (page: Page) => page.locator('[data-ghost-toast]')
const dismissed = (page: Page) => page.getByTestId('dismissed')

function touchscreen(cdp: CDPSession) {
  const send = (
    type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
    ...points: Point[]
  ) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map((point, id) => ({ ...point, id })),
    })
  return {
    send,
    /** Presses and moves in steps, without a release. */
    async drag(from: Point, x: number, y = 0, steps = 6) {
      await send('touchStart', from)
      for (let step = 1; step <= steps; step += 1) {
        await send('touchMove', {
          x: from.x + (x * step) / steps,
          y: from.y + (y * step) / steps,
        })
      }
    },
  }
}

async function center(locator: Locator): Promise<Point> {
  const rect = await locator.boundingBox()
  if (!rect) throw new Error('Expected a rendered element')
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

async function open(page: Page, url: string, query = '') {
  await page.clock.install()
  await page.goto(`${url}/toast-swipe.html?${query}`)
  await page.getByRole('button', { name: 'Show one' }).click()
  await expect(toasts(page)).toHaveCount(1)
  await toasts(page)
    .first()
    .evaluate((element) => {
      for (const animation of element.getAnimations()) animation.finish()
    })
  return touchscreen(await page.context().newCDPSession(page))
}

const title = (page: Page) =>
  page.locator('[data-ghost-toast] [data-part="title"]')

test.describe('toast swipe @component:GhostToast', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 700 } })

  for (const x of [60, -60]) {
    test(`a swipe of ${String(x)} pixels dismisses once`, async ({
      page,
      playgroundUrl,
    }) => {
      const touch = await open(page, playgroundUrl)
      const root = toasts(page).first()
      const before = await center(root)
      await touch.drag(await center(title(page)), x)
      await expect(root).toHaveAttribute('data-swiping', '')
      await expect
        .poll(() =>
          root.evaluate((element) =>
            element.style.getPropertyValue('--ghost-toast-swipe-x'),
          ),
        )
        .toBe(`${String(x)}px`)
      expect((await center(root)).x - before.x).toBeCloseTo(x, 0)
      await expect(page.getByTestId('reasons')).toContainText('swipe')

      // The countdown waits, so a timeout cannot dismiss it a second time.
      await page.clock.runFor(20_000)
      await expect(root).toBeVisible()
      await touch.send('touchEnd')
      await expect(toasts(page)).toHaveCount(0)
      await page.clock.runFor(20_000)
      await expect(dismissed(page)).toHaveText('one')
    })
  }

  test('a short swipe returns with the time that was left', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl)
    const root = toasts(page).first()
    const before = await center(root)
    await page.clock.runFor(3000)
    await touch.drag(await center(title(page)), 40)
    await expect(root).toHaveAttribute('data-swiping', '')
    const left = Number(await page.getByTestId('remaining').textContent())
    expect(left).toBeGreaterThan(4500)
    expect(left).toBeLessThanOrEqual(5000)
    await page.clock.runFor(20_000)
    await touch.send('touchEnd')

    await expect(root).not.toHaveAttribute('data-swiping')
    await expect(page.getByTestId('reasons')).not.toContainText('swipe')
    await expect
      .poll(async () => Math.round((await center(root)).x - before.x))
      .toBe(0)
    await expect(page.getByTestId('remaining')).toHaveText(String(left))
    // The controlled clock also follows real time, so leave it some room.
    await page.clock.runFor(left - 1500)
    await expect(root).toBeVisible()
    await page.clock.runFor(1500)
    await expect(toasts(page)).toHaveCount(0)
    await expect(dismissed(page)).toHaveText('one')
  })

  test('a canceled swipe slides back, and jumps with reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl)
    const root = toasts(page).first()
    const moving = () => root.evaluate((e) => e.getAnimations().length)
    await touch.drag(await center(title(page)), 40)
    await touch.send('touchEnd')
    await expect(root).not.toHaveAttribute('data-swiping')
    expect(
      await root.evaluate((element) => {
        const { transitionProperty, transitionDuration } =
          getComputedStyle(element)
        return [transitionProperty, transitionDuration]
      }),
    ).toEqual(['transform', expect.not.stringMatching(/^0s$/)])

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await touch.drag(await center(title(page)), 40)
    await touch.send('touchEnd')
    await expect(root).not.toHaveAttribute('data-swiping')
    expect(await moving()).toBe(0)
  })

  test('a swipe from a button does not press it, and a tap does', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl)
    const undo = page.getByRole('button', { name: 'Undo' })
    // 10 pixels is within what browsers still report as a tap.
    for (const x of [10, 30]) {
      await touch.drag(await center(undo), x, 0, 2)
      await touch.send('touchEnd')
      await page
        .evaluate(
          () => new Promise((resolve) => requestAnimationFrame(resolve)),
        )
        .catch(() => undefined)
      await expect(page.getByTestId('undone')).toHaveText('0')
    }
    await touch.drag(
      await center(page.getByRole('button', { name: 'Dismiss' })),
      -10,
      0,
      2,
    )
    await touch.send('touchEnd')
    await expect(toasts(page)).toHaveCount(1)

    await undo.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('undone')).toHaveText('1')
    await undo.tap()
    await expect(page.getByTestId('undone')).toHaveText('2')
    await expect(toasts(page)).toHaveCount(1)
  })

  test('scrolling over a toast scrolls the page', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl)
    const root = toasts(page).first()
    expect(await root.evaluate((e) => getComputedStyle(e).touchAction)).toBe(
      'pan-y pinch-zoom',
    )
    await touch.drag(await center(title(page)), 20, -200, 10)
    await touch.send('touchEnd')
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(50)
    await expect(root).not.toHaveAttribute('data-swiping')
    await expect(toasts(page)).toHaveCount(1)
  })

  test('a second finger and a canceled touch give up the swipe', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl)
    const root = toasts(page).first()
    const from = await center(title(page))
    await touch.drag(from, 60)
    await expect(root).toHaveAttribute('data-swiping', '')
    await touch.send(
      'touchStart',
      { x: from.x + 60, y: from.y },
      { x: 50, y: 50 },
    )
    await expect(root).not.toHaveAttribute('data-swiping')
    await touch.send('touchEnd')
    await expect(toasts(page)).toHaveCount(1)

    await touch.drag(from, 60)
    await expect(root).toHaveAttribute('data-swiping', '')
    await touch.send('touchCancel')
    await expect(root).not.toHaveAttribute('data-swiping')
    await expect(toasts(page)).toHaveCount(1)
    await expect(page.getByTestId('reasons')).not.toContainText('swipe')
  })

  test('fields and controls with their own drag never start one', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl, 'custom')
    const root = toasts(page).first()
    for (const part of [page.getByLabel('Reply'), page.getByTestId('handle')]) {
      await touch.drag(await center(part), 60)
      await expect(root).not.toHaveAttribute('data-swiping')
      await touch.send('touchEnd')
      await expect(toasts(page)).toHaveCount(1)
    }
    await touch.drag(await center(title(page)), 60)
    await touch.send('touchEnd')
    await expect(toasts(page)).toHaveCount(0)
  })

  test('each toast is swiped alone, and Escape still works', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl)
    await page.getByRole('button', { name: 'Show two' }).click()
    await expect(toasts(page)).toHaveCount(2)
    await touch.drag(await center(title(page).first()), 60)
    await expect(toasts(page).last()).not.toHaveAttribute('data-swiping')
    await expectNoAxeViolations(page)
    await toasts(page).first().getByRole('button', { name: 'Undo' }).focus()
    await page.keyboard.press('Escape')
    await expect(toasts(page)).toHaveCount(1)
    await touch.send('touchEnd')
    await expect(dismissed(page)).toHaveText('one')
    await expect(toasts(page)).toContainText('Message two')
    await expect(toasts(page)).not.toHaveAttribute('data-swiping')
  })

  test('the headless root moves nothing by itself', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl, 'headless')
    const root = toasts(page).first()
    const before = await center(root)
    await touch.drag(await center(title(page)), 60)
    await expect(root).toHaveAttribute('data-swiping', '')
    expect(await center(root)).toEqual(before)
    await touch.send('touchEnd')
    await expect(toasts(page)).toHaveCount(0)
  })

  test('off by default, and turning it off ends a swipe', async ({
    page,
    playgroundUrl,
  }) => {
    const touch = await open(page, playgroundUrl, 'off')
    const root = toasts(page).first()
    await expect(root).not.toHaveAttribute('style')
    await touch.drag(await center(title(page)), 60)
    await expect(root).not.toHaveAttribute('data-swiping')
    await touch.send('touchEnd')
    await expect(toasts(page)).toHaveCount(1)

    const toggle = () =>
      page.getByRole('button', { name: 'Toggle swipe' }).dispatchEvent('click')
    await toggle()
    await touch.drag(await center(title(page)), 60)
    await expect(root).toHaveAttribute('data-swiping', '')
    await toggle()
    await expect(root).not.toHaveAttribute('data-swiping')
    await touch.send('touchEnd')
    await expect(toasts(page)).toHaveCount(1)
    await expect(page.getByTestId('reasons')).not.toContainText('swipe')
  })

  test('the mouse selects text instead', async ({ page, playgroundUrl }) => {
    await open(page, playgroundUrl)
    const { x, y } = await center(title(page))
    // Whole pixels: Chromium can place the caret at the end of the text when a
    // press falls between two.
    const from = Math.floor(x) - 40
    await page.mouse.move(from, y)
    await page.mouse.down()
    await page.mouse.move(from + 80, y, { steps: 5 })
    await expect(toasts(page)).not.toHaveAttribute('data-swiping')
    expect(
      await page.evaluate(() => getSelection()?.toString().length ?? 0),
    ).toBeGreaterThan(0)
    await page.mouse.up()
    await expect(toasts(page)).toHaveCount(1)
  })
})

test('the countdown example matches the time that is left @component:GhostToast', async ({
  page,
  playgroundUrl,
}) => {
  await page.clock.install()
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'toast/countdown',
  )
  await preview.getByRole('button', { name: 'Send message' }).click()
  const toast = toasts(page).first()
  const bar = toast.locator('.toast-countdown__bar')
  /** Milliseconds that a paused bar stands for. */
  const shown = () =>
    bar.evaluate((element) => {
      const [animation] = element.getAnimations()
      const width = element.getBoundingClientRect().width
      const full = element.parentElement?.clientWidth ?? 0
      return {
        state: animation?.playState,
        left: (width / full) * 8000,
        // The delay is the time that had passed before this bar was made.
        said: 8000 + Number(animation?.effect?.getTiming().delay),
      }
    })

  // Two pauses: a bar that counts the first one twice is seconds off.
  let previous = 8000
  for (const advance of [3000, 2000]) {
    await page.mouse.move(0, 0)
    await page.clock.runFor(advance)
    await toast.hover()
    await expect.poll(async () => (await shown()).state).toBe('paused')
    const { left, said } = await shown()
    expect(Math.abs(left - said)).toBeLessThan(60)
    expect(previous - said).toBeGreaterThanOrEqual(advance)
    // The controlled clock also follows real time.
    expect(previous - said).toBeLessThan(advance + 1500)
    previous = said
  }
  await expectNoAxeViolations(page)
  await page.mouse.move(0, 0)
  await expect.poll(async () => (await shown()).state).toBe('running')
  await page.clock.runFor(previous)
  await expect(toasts(page)).toHaveCount(0)
})
