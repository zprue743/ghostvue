import type { Locator } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

async function centerOf(button: Locator): Promise<{ x: number; y: number }> {
  const box = await button.boundingBox()
  if (!box) throw new Error('The button is not visible.')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** The `number-input/stock-order` example: 1 to 40, custom icons, `keep`. */
test.describe('GhostNumberInput stock order', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await page.clock.install()
    await page.goto(
      `${playgroundUrl}/examples.html?id=number-input/stock-order`,
    )
  })

  test(
    'a typed number beyond the stock stays and is explained',
    { tag: '@cross-browser' },
    async ({ page }) => {
      const crates = page.getByRole('spinbutton', { name: 'Crates' })
      await crates.fill('150')
      await crates.press('Enter')

      await expect(crates).toBeFocused()
      await expect(crates).toHaveValue('150')
      await expect(crates).toHaveAttribute('aria-valuenow', '150')
      await expect(crates).toHaveAttribute('aria-invalid', 'true')
      await expect(crates).toHaveAccessibleDescription(
        /Only 40 crates are in stock/,
      )
      await expect(page.getByRole('status')).toHaveText('')
      await page.clock.resume()
      await expectNoAxeViolations(page)

      // Up is away from the range. Down goes to the nearest bound.
      await crates.press('ArrowUp')
      await expect(crates).toHaveValue('150')
      await crates.press('ArrowDown')
      await expect(crates).toHaveValue('40')
      await expect(crates).not.toHaveAttribute('aria-invalid', 'true')
      await crates.press('Enter')
      await expect(page.getByRole('status')).toHaveText('Ordered 40 crates.')
    },
  )

  test(
    'holding a button repeats, and a short press is one step',
    { tag: '@cross-browser' },
    async ({ page }) => {
      const crates = page.getByRole('spinbutton', { name: 'Crates' })
      const more = page.getByRole('button', { name: 'One crate more' })
      const less = page.getByRole('button', { name: 'One crate less' })
      const { x, y } = await centerOf(more)
      await page.mouse.move(x, y)

      await page.mouse.down()
      await page.clock.runFor(400)
      await expect(crates).toHaveValue('12')
      await page.mouse.up()
      await expect(crates).toHaveValue('13')

      // One step at 500 ms, two more until 650 ms, and none for the click.
      await page.mouse.down()
      await page.clock.runFor(500)
      await expect(crates).toHaveValue('14')
      await page.clock.runFor(150)
      await expect(crates).toHaveValue('16')
      await page.mouse.up()
      await page.clock.runFor(1000)
      await expect(crates).toHaveValue('16')

      // Leaving the button stops it.
      await page.mouse.down()
      await page.clock.runFor(500)
      await page.mouse.move(x, y + 200)
      await page.clock.runFor(1000)
      await expect(crates).toHaveValue('17')
      await page.mouse.up()

      // A hold ends at the bound, where the button is disabled.
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.clock.runFor(5000)
      await expect(crates).toHaveValue('40')
      await expect(more).toBeDisabled()
      await page.mouse.up()

      await less.click()
      await expect(crates).toHaveValue('39')
      await less.press('Enter')
      await expect(crates).toHaveValue('38')
    },
  )
})

test.describe('GhostNumberInput stock order on a touch screen', () => {
  test.use({ hasTouch: true })

  test('a long touch repeats without the context menu and stops when the finger leaves', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    test.skip(
      browserName !== 'chromium',
      'Touches are sent through the DevTools protocol.',
    )
    await page.goto(
      `${playgroundUrl}/examples.html?id=number-input/stock-order`,
    )
    const crates = page.getByRole('spinbutton', { name: 'Crates' })
    const more = page.getByRole('button', { name: 'One crate more' })
    const { x, y } = await centerOf(more)
    // Otherwise the page scrolls, and that alone cancels the touch.
    await more.evaluate((button) => {
      button.style.touchAction = 'none'
    })
    await page.evaluate(() => {
      window.addEventListener('contextmenu', (event) => {
        document.title = event.defaultPrevented ? 'prevented' : 'opened'
      })
    })

    const cdp = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at = y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: at }],
      })

    await touch('touchStart')
    await expect
      .poll(async () => Number(await crates.inputValue()))
      .toBeGreaterThan(14)
    await more.dispatchEvent('contextmenu')
    expect(await page.title()).toBe('prevented')

    await touch('touchMove', y + 150)
    const stopped = await crates.inputValue()
    await page.waitForTimeout(300)
    await expect(crates).toHaveValue(stopped)
    await touch('touchEnd')
    await expect(crates).toHaveValue(stopped)
  })
})
