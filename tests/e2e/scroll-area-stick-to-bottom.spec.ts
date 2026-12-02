import type { Locator, Page } from '@playwright/test'

import {
  AxeBuilder,
  expect,
  gotoPlayground,
  playgroundTest as test,
} from '../support'

/*
 * GhostScrollArea stickToBottom in a real layout (scroll-area spec, ST1–ST12).
 * Fixtures live in apps/playground/src/StickToBottomReference.vue: a text-only
 * log whose root is the tab stop, and a log with buttons and a nested
 * scrollable block. Streams append a line every 50ms.
 */

type LogId = 'text' | 'controls'

interface StickHooks {
  __ghostStickToBottom?: {
    start: (id: LogId) => void
    stop: (id: LogId) => void
    append: (id: LogId, count?: number) => void
    scrollToBottom: (id: LogId, smooth?: boolean) => void
    setSmoothBehavior: (value: boolean) => void
  }
}

async function open(page: Page, playgroundUrl: string) {
  await gotoPlayground(page, playgroundUrl)
  const section = page.getByTestId('stick-to-bottom-playground')
  await section.scrollIntoViewIfNeeded()
  await page.waitForFunction(() =>
    Boolean((window as unknown as StickHooks).__ghostStickToBottom),
  )
  return {
    section,
    text: page.getByTestId('stick-text-log'),
    controls: page.getByTestId('stick-controls-log'),
  }
}

async function call(
  page: Page,
  method: 'start' | 'stop',
  id: LogId,
): Promise<void> {
  await page.evaluate(
    ([name, log]) => {
      ;(window as unknown as StickHooks).__ghostStickToBottom?.[name](log)
    },
    [method, id] as const,
  )
}

async function distance(log: Locator): Promise<number> {
  return log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)
}

async function scrollTop(log: Locator): Promise<number> {
  return log.evaluate((el) => el.scrollTop)
}

/** Waits a few real frames so streamed chunks and observers have run. */
async function frames(page: Page, count = 6): Promise<void> {
  await page.evaluate(async (n) => {
    for (let index = 0; index < n; index += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
  }, count)
}

/**
 * Largest distance from the bottom seen before paint while a stream runs.
 * A ResizeObserver created after the component's runs after it in the same
 * rendering step, so it sees what the next frame paints.
 */
async function maxDistanceWhileStreaming(_page: Page, log: Locator) {
  return log.evaluate(async (el) => {
    let worst = 0
    let samples = 0
    const observer = new ResizeObserver(() => {
      samples += 1
      worst = Math.max(worst, el.scrollHeight - el.clientHeight - el.scrollTop)
    })
    const content = el.firstElementChild
    if (content) observer.observe(content)
    await new Promise((resolve) => setTimeout(resolve, 600))
    observer.disconnect()
    return samples > 1 ? worst : Number.POSITIVE_INFINITY
  })
}

/**
 * Waits until a native (possibly animated) keyboard or wheel scroll has
 * finished, so the next step does not race the browser's own animation.
 */
async function settle(page: Page, log: Locator): Promise<void> {
  let previous = -1
  await expect
    .poll(async () => {
      await frames(page, 3)
      const current = await scrollTop(log)
      const stable = current === previous
      previous = current
      return stable
    })
    .toBe(true)
}

async function isInside(inner: Locator, outer: Locator): Promise<boolean> {
  const [a, b] = await Promise.all([inner.boundingBox(), outer.boundingBox()])
  if (!a || !b) return false
  return a.y + a.height > b.y && a.y < b.y + b.height
}

test.describe('GhostScrollArea stickToBottom', () => {
  test('follows a stream, releases on wheel up, re-engages with End, and returns on request', async ({
    page,
    playgroundUrl,
  }) => {
    const { text } = await open(page, playgroundUrl)
    await expect(text).toHaveAttribute('data-stuck', 'true')
    expect(await distance(text)).toBeLessThanOrEqual(2)

    await call(page, 'start', 'text')
    expect(await maxDistanceWhileStreaming(page, text)).toBeLessThanOrEqual(2)

    // The reader scrolls up with the wheel: following stops and the position
    // holds while later chunks arrive below.
    await text.hover()
    await page.mouse.wheel(0, -200)
    await expect(text).toHaveAttribute('data-stuck', 'false')
    await expect(page.getByTestId('stick-text-state')).toHaveText('false')
    await frames(page, 10)
    const held = await scrollTop(text)
    await page.waitForTimeout(400)
    expect(Math.abs((await scrollTop(text)) - held)).toBeLessThanOrEqual(1)
    expect(await distance(text)).toBeGreaterThan(2)

    // Keyboard: the root is the tab stop in a text-only log. Chrome animates
    // End toward the bottom it saw at keydown, so a 50ms stream would keep
    // moving the bottom away; pause it for the key checks.
    await call(page, 'stop', 'text')
    await text.focus()
    await expect(text).toBeFocused()
    await expect(text).toHaveAttribute('tabindex', '0')
    await expect(text).toHaveAttribute('role', 'region')
    await expect(text).toHaveAccessibleName('Streaming build log')
    await page.keyboard.press('End')
    await expect(text).toHaveAttribute('data-stuck', 'true')
    await settle(page, text)

    for (const key of ['ArrowUp', 'PageUp', 'Home', 'Shift+Space']) {
      await page.keyboard.press(key)
      await expect(text, key).toHaveAttribute('data-stuck', 'false')
      await expect(text, key).toBeFocused()
      await settle(page, text)
      await page.keyboard.press('End')
      await expect(text, key).toHaveAttribute('data-stuck', 'true')
      await settle(page, text)
    }

    // scrollToBottom() returns and resumes following.
    await call(page, 'start', 'text')
    await page.keyboard.press('PageUp')
    await expect(text).toHaveAttribute('data-stuck', 'false')
    await settle(page, text)
    await page.evaluate(() => {
      ;(window as unknown as StickHooks).__ghostStickToBottom?.scrollToBottom(
        'text',
      )
    })
    await expect(text).toHaveAttribute('data-stuck', 'true')
    expect(await maxDistanceWhileStreaming(page, text)).toBeLessThanOrEqual(2)

    // A v-model write of true (the "Jump to latest" button) returns too.
    await text.hover()
    await page.mouse.wheel(0, -300)
    const jump = page.getByTestId('stick-text-jump')
    await expect(jump).toBeVisible()
    await settle(page, text)
    await jump.click()
    await expect(text).toHaveAttribute('data-stuck', 'true')
    await expect(jump).toBeHidden()
    expect(await maxDistanceWhileStreaming(page, text)).toBeLessThanOrEqual(2)

    await call(page, 'stop', 'text')
  })

  test('keeps a keyboard-focused button in an earlier entry on screen (ST6)', async ({
    page,
    playgroundUrl,
  }) => {
    const { controls } = await open(page, playgroundUrl)
    await expect(controls).toHaveAttribute('data-stuck', 'true')
    // Controls inside: the root is not a tab stop.
    await expect(controls).not.toHaveAttribute('tabindex', '0')

    await page.getByTestId('stick-after-controls').focus()
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByTestId('stick-nested')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    const button = page.getByTestId('stick-copy-12')
    await expect(button).toBeFocused()

    await call(page, 'start', 'controls')
    await page.waitForTimeout(1200)
    await call(page, 'stop', 'controls')
    await expect(button).toBeFocused()
    expect(await isInside(button, controls)).toBe(true)
    await expect(controls).toHaveAttribute('data-stuck', 'false')
  })

  test('a mouse click on a button in a moving entry lands on that button (ST9)', async ({
    page,
    playgroundUrl,
  }) => {
    const { controls } = await open(page, playgroundUrl)
    const button = page.getByTestId('stick-copy-12')
    await expect(button).toBeVisible()
    expect(await isInside(button, controls)).toBe(true)

    // Measure and press before the stream starts, so the press itself is not
    // racing a follow step; the stream then runs for the whole press.
    const box = await button.boundingBox()
    if (!box) throw new Error('button has no box')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    const heightBefore = await controls.evaluate((el) => el.scrollHeight)
    await call(page, 'start', 'controls')
    // Content keeps arriving while the button is pressed.
    await page.waitForTimeout(300)
    expect(await controls.evaluate((el) => el.scrollHeight)).toBeGreaterThan(
      heightBefore,
    )
    await page.mouse.up()
    await expect(page.getByTestId('stick-clicks-12')).toHaveText('1')

    // Pointer focus does not stop following; it catches up after release.
    await expect(controls).toHaveAttribute('data-stuck', 'true')
    expect(await maxDistanceWhileStreaming(page, controls)).toBeLessThanOrEqual(
      2,
    )
    await call(page, 'stop', 'controls')
  })

  test('a wheel over a nested scrollable block leaves following on (ST5)', async ({
    page,
    playgroundUrl,
  }) => {
    const { controls } = await open(page, playgroundUrl)
    const nested = page.getByTestId('stick-nested')
    await nested.hover()
    const nestedBefore = await scrollTop(nested)
    await page.mouse.wheel(0, -60)
    await expect.poll(() => scrollTop(nested)).toBeLessThan(nestedBefore)
    await frames(page, 6)
    await expect(controls).toHaveAttribute('data-stuck', 'true')

    await page.evaluate(() => {
      ;(window as unknown as StickHooks).__ghostStickToBottom?.append(
        'controls',
        4,
      )
    })
    await frames(page, 4)
    expect(await distance(controls)).toBeLessThanOrEqual(2)
  })

  test('follows instantly when the root has scroll-behavior: smooth', async ({
    page,
    playgroundUrl,
  }) => {
    const { text } = await open(page, playgroundUrl)
    await page.evaluate(() => {
      ;(
        window as unknown as StickHooks
      ).__ghostStickToBottom?.setSmoothBehavior(true)
    })
    await expect(text).toHaveCSS('scroll-behavior', 'smooth')
    for (let round = 0; round < 4; round += 1) {
      const after = await page.evaluate(async () => {
        ;(window as unknown as StickHooks).__ghostStickToBottom?.append(
          'text',
          3,
        )
        const el = document.querySelector<HTMLElement>(
          '[data-testid="stick-text-log"]',
        )
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        )
        return el ? el.scrollHeight - el.clientHeight - el.scrollTop : -1
      })
      expect(after).toBeGreaterThanOrEqual(0)
      expect(after).toBeLessThanOrEqual(2)
    }
  })

  test('passes axe with following on and off', async ({
    page,
    playgroundUrl,
  }) => {
    const { text } = await open(page, playgroundUrl)
    const scan = async () => {
      const results = await new AxeBuilder({ page })
        .include('[data-testid="stick-to-bottom-playground"]')
        .analyze()
      expect(results.violations).toEqual([])
    }
    await scan()
    await text.hover()
    await page.mouse.wheel(0, -200)
    await expect(text).toHaveAttribute('data-stuck', 'false')
    await scan()
  })
})

test.describe('GhostScrollArea stickToBottom touch', () => {
  test.use({ hasTouch: true })

  test('a touch drag up releases and a drag back to the bottom re-engages on lift (ST9)', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Touch gestures are driven by CDP.')
    const { text } = await open(page, playgroundUrl)
    const box = await text.boundingBox()
    if (!box) throw new Error('log has no box')
    const cdp = await page.context().newCDPSession(page)
    const x = Math.round(box.x + box.width / 2)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: y === undefined ? [] : [{ x, y: Math.round(y) }],
      })
    /** Moves one finger from `fromY` to `toY` without lifting it. */
    const drag = async (fromY: number, toY: number) => {
      await touch('touchStart', fromY)
      for (let step = 1; step <= 10; step += 1) {
        await touch('touchMove', fromY + ((toY - fromY) * step) / 10)
      }
    }
    const top = box.y + 20
    const bottom = box.y + box.height - 20

    // Finger moves down, content scrolls up: released while the finger is
    // still down, since an upward scroll releases during a suspension too.
    await drag(top, bottom)
    await expect(text).toHaveAttribute('data-stuck', 'false')
    await touch('touchEnd')
    await expect(text).toHaveAttribute('data-stuck', 'false')
    expect(await distance(text)).toBeGreaterThan(2)

    // Drag back past the bottom: re-engagement waits for the lift.
    await drag(bottom, top)
    await touch('touchMove', top - 200)
    await expect.poll(() => distance(text)).toBeLessThanOrEqual(2)
    await expect(text).toHaveAttribute('data-stuck', 'false')
    await touch('touchEnd')
    await expect(text).toHaveAttribute('data-stuck', 'true')
    await page.evaluate(() => {
      ;(window as unknown as StickHooks).__ghostStickToBottom?.append('text', 5)
    })
    await frames(page, 4)
    expect(await distance(text)).toBeLessThanOrEqual(2)
  })
})

test.describe('GhostScrollArea stickToBottom reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('follows a stream and returns instantly from a smooth scrollToBottom (ST12)', async ({
    page,
    playgroundUrl,
  }) => {
    const { text } = await open(page, playgroundUrl)
    await call(page, 'start', 'text')
    expect(await maxDistanceWhileStreaming(page, text)).toBeLessThanOrEqual(2)
    await call(page, 'stop', 'text')

    await text.focus()
    await page.keyboard.press('Home')
    await expect(text).toHaveAttribute('data-stuck', 'false')
    await settle(page, text)
    const remaining = await page.evaluate(async () => {
      ;(window as unknown as StickHooks).__ghostStickToBottom?.scrollToBottom(
        'text',
        true,
      )
      const el = document.querySelector<HTMLElement>(
        '[data-testid="stick-text-log"]',
      )
      await new Promise((resolve) => requestAnimationFrame(resolve))
      return el ? el.scrollHeight - el.clientHeight - el.scrollTop : -1
    })
    expect(remaining).toBeGreaterThanOrEqual(0)
    expect(remaining).toBeLessThanOrEqual(2)
    await expect(text).toHaveAttribute('data-stuck', 'true')
  })
})
