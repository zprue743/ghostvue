import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Toasts that fade out (toast spec, "Exit motion"). The exit is stretched to ten
 * seconds and ended by finishing the toast's own animations, so no step races it.
 * The fixture is apps/playground/src/ToastExit.vue.
 */

const toasts = (page: Page) => page.locator('[data-ghost-toast]')
const open = (page: Page) =>
  page.locator('[data-ghost-toast][data-state="open"]')
const leaving = (page: Page) =>
  page.locator('[data-ghost-toast][data-state="closed"]')
const press = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).click()
const text = (page: Page, id: string) => page.getByTestId(id)

async function finish(locator: Locator): Promise<void> {
  await locator.evaluateAll((elements) => {
    for (const element of elements) {
      for (const animation of element.getAnimations()) animation.finish()
    }
  })
}

async function start(page: Page, url: string, look: string, ...ids: string[]) {
  await page.clock.install()
  await page.goto(`${url}/toast-exit.html?look=${look}`)
  await page.addStyleTag({
    content: `:root, body, [data-ghost-toast][data-state='closed'] {
      --ghost-motion-exit-duration: 10s !important;
    }
    body:not(.ghost-theme) .ghost-toast[data-state='closed'] {
      transition-duration: 10s !important;
    }`,
  })
  for (const id of ids) await press(page, `Show ${id}`)
  await expect(open(page)).toHaveCount(ids.length)
  await finish(open(page))
}

async function expectPicture(toast: Locator): Promise<void> {
  await expect(toast).toHaveAttribute('inert', '')
  await expect(toast).toHaveCSS('pointer-events', 'none')
}

test.describe('toast exit @component:GhostToast', () => {
  test('Close is complete at once, and the end of the exit changes nothing @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await start(page, playgroundUrl, 'default', 'one', 'two', 'three')
    await press(page, 'Show four')
    await expect(text(page, 'visible')).toHaveText('one two three')
    const from = page.getByRole('button', { name: 'Dismiss all' })
    await from.focus()
    const boxes = await toasts(page).evaluateAll((all) =>
      all.map((element) => (element as HTMLElement).offsetHeight),
    )
    await toasts(page).nth(1).getByRole('button', { name: 'Dismiss' }).focus()
    await page.keyboard.press('Enter')

    // The next toast is there while the old one fades in its place.
    await expect(text(page, 'visible')).toHaveText('one three four')
    await expect(text(page, 'dismissed')).toHaveText('two')
    await expect(from).toBeFocused()
    await expect(toasts(page)).toHaveCount(4)
    await expect(toasts(page).nth(1)).toHaveAttribute('data-state', 'closed')
    await expect(toasts(page).nth(3)).toContainText('Message four')
    await expectPicture(leaving(page))
    expect(
      await toasts(page).evaluateAll((all) =>
        all.map((element) => (element as HTMLElement).offsetHeight),
      ),
    ).toEqual([...boxes, boxes[0]])

    await page.keyboard.press('Tab')
    const next = page.getByRole('button', { name: 'Open dialog' })
    await expect(next).toBeFocused()
    await finish(leaving(page))
    await expect(toasts(page)).toHaveCount(3)
    await expect(next).toBeFocused()
    await expect(text(page, 'dismissed')).toHaveText('two')
  })

  test('every way out calls onDismiss once', async ({
    page,
    playgroundUrl,
  }) => {
    await start(page, playgroundUrl, 'default', 'one')
    const log: string[] = []
    const gone = async () => {
      log.push('one')
      await expect(text(page, 'dismissed')).toHaveText(log.join(' '))
      await expect(text(page, 'visible')).toHaveText('')
      await expect(leaving(page)).toHaveCount(1)
      await page.clock.runFor(20_000)
      await finish(leaving(page))
      await expect(toasts(page)).toHaveCount(0)
      await expect(text(page, 'dismissed')).toHaveText(log.join(' '))
      await press(page, 'Show one')
      await expect(open(page)).toHaveCount(1)
      await finish(open(page))
    }
    await page.clock.runFor(8000)
    await gone()
    await open(page).getByRole('button', { name: 'Undo' }).focus()
    await page.keyboard.press('Escape')
    await gone()
    await press(page, 'Dismiss one')
    await gone()

    await press(page, 'Show two')
    await press(page, 'Show three')
    await expect(open(page)).toHaveCount(3)
    await finish(open(page))
    await press(page, 'Dismiss all')
    await expect(leaving(page)).toHaveCount(3)
    await expect(text(page, 'dismissed')).toHaveText(
      [...log, 'one', 'two', 'three'].join(' '),
    )
    await finish(leaving(page))
    await expect(toasts(page)).toHaveCount(0)
  })

  test('a leaving toast cannot be pressed, focused or hovered', async ({
    page,
    playgroundUrl,
  }) => {
    await start(page, playgroundUrl, 'default', 'one', 'two')
    const undo = await toasts(page)
      .first()
      .getByRole('button', { name: 'Undo' })
      .boundingBox()
    if (!undo) throw new Error('Expected a rendered action')
    await press(page, 'Dismiss one')
    await expectPicture(leaving(page))
    await page.mouse.click(undo.x + undo.width / 2, undo.y + undo.height / 2)
    await expect(text(page, 'pressed')).toHaveText('0')
    await expect(text(page, 'reasons')).toHaveText('')

    // Tab goes from the page into the toast that is still open.
    await page.getByRole('button', { name: 'Remove region' }).focus()
    await page.keyboard.press('Tab')
    await expect(open(page).getByRole('button', { name: 'Undo' })).toBeFocused()
    await expect(leaving(page)).toHaveCount(1)
  })

  test('a promoted toast gets its full time from its promotion', async ({
    page,
    playgroundUrl,
  }) => {
    await start(page, playgroundUrl, 'default', 'one', 'two', 'three')
    await press(page, 'Show four')
    await page.clock.runFor(4000)
    await press(page, 'Dismiss one')
    await expect(text(page, 'visible')).toHaveText('two three four')
    await page.clock.runFor(6000)
    await expect(text(page, 'visible')).toHaveText('three four')
    await expect(leaving(page)).toHaveCount(2)
    await page.clock.runFor(2000)
    await expect(text(page, 'visible')).toHaveText('three')
  })

  for (const [look, tone] of [
    ['map', 'accent'],
    ['card', 'accent'],
  ] as const) {
    test(`keeps the props of its root (${look})`, async ({
      page,
      playgroundUrl,
    }) => {
      await start(page, playgroundUrl, look, 'one')
      const before = await toasts(page).evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      )
      await press(page, 'Dismiss')
      await expect(text(page, 'dismissed')).toHaveText('one')
      await expectPicture(leaving(page))
      await expect(leaving(page)).toHaveAttribute('data-tone', tone)
      await expect(leaving(page)).toHaveCSS('background-color', before)
      if (look === 'map') {
        // Content that reads the app's state by itself stays live.
        await expect(leaving(page).getByTestId('live')).toHaveText('1')
      } else {
        await expect(leaving(page)).toContainText('Message one in accent')
      }
      await finish(leaving(page))
      await expect(toasts(page)).toHaveCount(0)
    })
  }

  test('a headless toast plays the exit of the app', async ({
    page,
    playgroundUrl,
  }) => {
    await start(page, playgroundUrl, 'headless', 'one')
    await press(page, 'Dismiss')
    await expectPicture(leaving(page))
    await finish(leaving(page))
    await expect(toasts(page)).toHaveCount(0)
  })

  test('other content and a stack of your own leave at once', async ({
    page,
    playgroundUrl,
  }) => {
    const messages: string[] = []
    page.on('console', (message) => messages.push(message.text()))
    for (const look of ['own', 'stack']) {
      await page.goto(`${playgroundUrl}/toast-exit.html?look=${look}`)
      await press(page, 'Show one')
      const item = page.locator('[data-part="viewport"] > *')
      await expect(item).toHaveCount(1)
      const left = await item.evaluate(async (element) => {
        const button = [...element.querySelectorAll('button')].at(-1)
        button?.click()
        await new Promise((resolve) => setTimeout(resolve))
        return element.isConnected
      })
      expect(left).toBe(false)
    }
    expect(messages.filter((message) => message.includes('GHOST'))).toEqual([])
  })

  test('a new toast with the id of a leaving one replaces it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await start(page, playgroundUrl, 'default', 'one', 'two')
    const announcer = page.locator('[data-part="announcer-polite"] span')
    await press(page, 'Dismiss one')
    await expect(leaving(page)).toHaveCount(1)
    const old = await leaving(page).elementHandle()
    await announcer.evaluate((element) => {
      element.textContent = 'read'
    })
    await press(page, 'Show one')
    await expect(leaving(page)).toHaveCount(0)
    await expect(toasts(page)).toHaveCount(2)
    await expect(toasts(page).last()).toContainText('Message one')
    await expect(announcer).toHaveText('Message one')
    expect(await old.evaluate((element) => element.isConnected)).toBe(false)
    await finish(toasts(page))
    await page.clock.runFor(4000)
    await expect(open(page)).toHaveCount(2)

    // Dismissed and shown again in one tick: still another toast.
    const last = await toasts(page).last().elementHandle()
    await press(page, 'Replace one')
    await expect(toasts(page)).toHaveCount(2)
    expect(await last.evaluate((element) => element.isConnected)).toBe(false)
    await page.clock.runFor(6000)
    await expect(text(page, 'visible')).toHaveText('one')
    await page.clock.runFor(2000)
    await expect(text(page, 'visible')).toHaveText('')
  })

  test('reduced motion removes a toast in the same frame', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await start(page, playgroundUrl, 'default', 'one')
    const left = await toasts(page).evaluate(async (element) => {
      const buttons = [...element.querySelectorAll('button')]
      buttons.at(-1)?.click()
      await new Promise((resolve) => requestAnimationFrame(resolve))
      return element.isConnected
    })
    expect(left).toBe(false)
  })

  test('removing the region removes a leaving toast', async ({
    page,
    playgroundUrl,
  }) => {
    await start(page, playgroundUrl, 'default', 'one')
    await press(page, 'Dismiss')
    await expect(leaving(page)).toHaveCount(1)
    await press(page, 'Remove region')
    await expect(toasts(page)).toHaveCount(0)
    await expect(text(page, 'dismissed')).toHaveText('one')
  })

  test('has no accessibility violations while open, leaving and gone, or with a dialog', async ({
    page,
    playgroundUrl,
  }) => {
    await start(page, playgroundUrl, 'default', 'one', 'two')
    await expectNoAxeViolations(page)
    await press(page, 'Dismiss one')
    await expect(leaving(page)).toHaveCount(1)
    await expectNoAxeViolations(page)
    await finish(leaving(page))
    await expect(toasts(page)).toHaveCount(1)
    await press(page, 'Open dialog')
    await open(page).getByRole('button', { name: 'Dismiss' }).click()
    await expect(leaving(page)).toHaveCount(1)
    await expect(page.getByRole('dialog')).toBeVisible()
    await expectNoAxeViolations(page)
    await finish(leaving(page))
    await expect(toasts(page)).toHaveCount(0)
    await expect(page.getByRole('dialog')).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test.describe('after a swipe', () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 700 } })

    test('fades where it was released', async ({ page, playgroundUrl }) => {
      await start(page, playgroundUrl, 'default', 'one')
      const cdp = await page.context().newCDPSession(page)
      const box = await toasts(page)
        .locator('[data-part="title"]')
        .boundingBox()
      const root = await toasts(page).boundingBox()
      if (!box || !root) throw new Error('Expected a rendered toast')
      const y = box.y + box.height / 2
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + 10 + x, y }],
        })
      await touch('touchStart')
      for (const x of [20, 40, 60]) await touch('touchMove', x)
      await touch('touchEnd')

      await expectPicture(leaving(page))
      const released = await leaving(page).boundingBox()
      expect(released?.x).toBeCloseTo(root.x + 60, 0)
      expect(released?.y).toBeCloseTo(root.y, 0)
      await expect(text(page, 'dismissed')).toHaveText('one')
      await touch('touchStart', 60)
      await touch('touchMove', 100)
      await touch('touchEnd')
      expect((await leaving(page).boundingBox())?.x).toBe(released?.x)
      await finish(leaving(page))
      await expect(toasts(page)).toHaveCount(0)
    })
  })
})
