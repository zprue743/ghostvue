import type { Locator, Page } from '@playwright/test'

import {
  expect,
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostScrollArea` manifests. The component never
 * intercepts keys: on the focused root the browser scrolls natively. With
 * `stickToBottom`, keys that scroll up release following and reaching the
 * bottom (End, or ArrowDown, PageDown, or Space at the end) re-engages it.
 */

const top = (root: Locator) => root.evaluate((element) => element.scrollTop)
const maxTop = (root: Locator) =>
  root.evaluate((element) => element.scrollHeight - element.clientHeight)

/** Waits until a native, possibly animated, keyboard scroll has settled. */
async function settle(page: Page, root: Locator): Promise<number> {
  let previous = -1
  await expect
    .poll(async () => {
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(resolve))
          }),
      )
      const current = await top(root)
      const stable = current === previous
      previous = current
      return stable
    })
    .toBe(true)
  return previous
}

/**
 * Waits until no `scroll` event has come for 300ms. An animation that goes on
 * after a jump rests for a few frames first, which `settle` takes for its end.
 */
async function scrollingEnded(root: Locator): Promise<void> {
  await root.evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        let timer = setTimeout(finish, 300)
        function restart() {
          clearTimeout(timer)
          timer = setTimeout(finish, 300)
        }
        function finish() {
          element.removeEventListener('scroll', restart)
          resolve()
        }
        element.addEventListener('scroll', restart)
      }),
  )
}

playgroundTest.describe('GhostScrollArea keyboard', () => {
  playgroundTest(
    'the focused named root scrolls natively from every scroll key while focus stays @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'scroll-area/basic',
      )
      const root = preview.getByRole('region', { name: 'Activity log' })
      await expect(root).toHaveAttribute('tabindex', '0')
      await expect(root).not.toHaveAttribute('data-stuck', /.*/)
      await expectNoAxeViolations(page)
      await root.focus()
      await expect(root).toBeFocused()

      // Downward keys scroll toward the end, upward keys back.
      for (const key of ['ArrowDown', 'PageDown', 'Space']) {
        const before = await settle(page, root)
        await page.keyboard.press(key)
        await expect.poll(() => top(root), key).toBeGreaterThan(before)
        await expect(root, key).toBeFocused()
      }
      // WebKit animates key scrolls, and a key pressed mid-animation can stop
      // short of its target, so every key waits for the last scroll to settle.
      await settle(page, root)
      await page.keyboard.press('End')
      const max = await maxTop(root)
      await expect.poll(() => top(root)).toBeGreaterThanOrEqual(max - 1)
      for (const key of ['ArrowUp', 'PageUp', 'Shift+Space']) {
        const before = await settle(page, root)
        await page.keyboard.press(key)
        await expect.poll(() => top(root), key).toBeLessThan(before)
        await expect(root, key).toBeFocused()
        await settle(page, root)
        await page.keyboard.press('End')
        await expect.poll(() => top(root), key).toBeGreaterThanOrEqual(max - 1)
      }
      await settle(page, root)
      await page.keyboard.press('Home')
      await expect.poll(() => top(root)).toBe(0)
      await expect(root).toBeFocused()
    },
  )

  playgroundTest(
    'stickToBottom: upward keys release following, End and reaching the bottom re-engage it @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'scroll-area/stick-to-bottom',
      )
      // Fill the log, then stop: the keys are checked on settled content.
      await preview.getByRole('button', { name: 'Run build' }).click()
      await expect(preview.getByText('Build finished in 6.1s')).toBeAttached({
        timeout: 15_000,
      })
      const root = preview.getByRole('region', { name: 'Build output' })
      const state = preview.getByText(/Following output|Paused while you read/)
      await expect(root).toHaveAttribute('data-stuck', 'true')
      await root.focus()
      await expect(root).toBeFocused()
      await settle(page, root)

      // Each upward key releases. The matching downward key scrolls the same
      // distance back to the bottom, which re-engages following, as End does.
      const pairs = [
        ['ArrowUp', 'ArrowDown'],
        ['PageUp', 'PageDown'],
        ['Shift+Space', 'Space'],
        ['Home', 'End'],
      ] as const
      for (const [up, down] of pairs) {
        await page.keyboard.press(up)
        await expect(root, up).toHaveAttribute('data-stuck', 'false')
        await expect(state, up).toHaveText('Paused while you read')
        await expect(root, up).toBeFocused()
        await settle(page, root)
        await page.keyboard.press(down)
        await expect(root, down).toHaveAttribute('data-stuck', 'true')
        await expect(state, down).toHaveText('Following output')
        await expect(root, down).toBeFocused()
        await settle(page, root)
      }
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'the build log example keeps focus while it runs and after a jump to the latest line @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'scroll-area/stick-to-bottom',
      )
      const build = preview.getByRole('button', { name: 'Run build' })
      const root = preview.getByRole('region', { name: 'Build output' })
      await build.press('Enter')
      await expect(build).toHaveAttribute('aria-busy', 'true')
      await expect(build).toBeFocused()
      await expect(preview.getByText('Build finished in 6.1s')).toBeAttached({
        timeout: 15_000,
      })
      await expect(build).toBeFocused()

      // Chromium and Firefox still animate the upward scroll when the jump
      // comes. The rest of it must not undo the jump.
      const jump = preview.getByRole('button', { name: 'Jump to latest' })
      const scrollUp = [
        ['Home', () => root.press('Home')],
        ['PageUp', () => root.press('PageUp')],
        ['wheel', () => page.mouse.wheel(0, -400)],
      ] as const
      await root.hover()
      for (const [name, scroll] of scrollUp) {
        await scroll()
        await expect(root, name).toHaveAttribute('data-stuck', 'false')
        await jump.press('Enter')
        await expect(jump, name).toHaveCount(0)
        await expect(root, name).toBeFocused()
        await scrollingEnded(root)
        await expect(root, name).toHaveAttribute('data-stuck', 'true')
        expect(await top(root), name).toBeGreaterThanOrEqual(
          (await maxTop(root)) - 1,
        )
      }

      // A new upward scroll right after a jump still releases.
      for (const [name, scroll] of scrollUp) {
        await root.press('Home')
        await expect(root, name).toHaveAttribute('data-stuck', 'false')
        await jump.press('Enter')
        await expect(root, name).toHaveAttribute('data-stuck', 'true')
        await scroll()
        await expect(root, name).toHaveAttribute('data-stuck', 'false')
        await scrollingEnded(root)
        await expect(root, name).toHaveAttribute('data-stuck', 'false')
      }
    },
  )
})
