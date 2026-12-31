import type { Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import {
  AxeBuilder,
  expect,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * Browser evidence for docs/components/reasoning-spec.md. The streaming example
 * runs on timers, so its page clock is paused and advanced step by step.
 */

const STREAMING = 'reasoning/streaming' satisfies GhostExampleId
const EXPAND_ALL = 'reasoning/expand-all' satisfies GhostExampleId

/** Timer schedule in the example (ms): three summaries, then the answer. */
const STEP_MS = 900

async function ask(page: Page, playgroundUrl: string) {
  await page.clock.install()
  const preview = await waitForExamplePreview(page, playgroundUrl, STREAMING)
  await page.clock.pauseAt(new Date(Date.now() + 60_000))
  await preview
    .getByRole('button', { name: 'Ask why the export failed' })
    .press('Enter')
  const root = preview.locator('.ghost-reasoning')
  return {
    preview,
    root,
    button: root.getByRole('button'),
    content: root.locator('[data-part="content"]'),
  }
}

async function expectNoViolations(page: Page, label: string): Promise<void> {
  // Firefox can crash when axe runs after role queries. Chromium and WebKit scan
  // the same markup.
  if (page.context().browser()?.browserType().name() === 'firefox') return
  const results = await new AxeBuilder({ page })
    .include('[data-testid="ghost-example-preview"]')
    .analyze()
  expect(results.violations, label).toEqual([])
}

test.describe('GhostReasoning', () => {
  test('keeps the headless disclosure and checkbox touchable as work completes', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'reasoning/headless',
    )
    const toggle = preview.getByRole('button')
    const option = preview.getByRole('checkbox', { name: 'Work is complete' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect((await toggle.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    expect(
      (await preview.locator('label').boundingBox())?.height,
    ).toBeGreaterThanOrEqual(44)
    await option.press('Space')
    await expect(option).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect((await toggle.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  })

  test(
    'streams with focus on the button, then closes without losing it',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { preview, root, button, content } = await ask(page, playgroundUrl)

      // Nothing to show yet: a label, no control that opens nothing.
      await expect(root).toHaveText('Reasoning in progress')
      await expect(button).toHaveCount(0)
      const label = root.locator('[data-part="label"]')
      const height = await label.evaluate(
        (el) => el.getBoundingClientRect().height,
      )
      expect(height).toBeGreaterThanOrEqual(44)

      await page.clock.runFor(STEP_MS)
      expect(
        await button.evaluate((el) => el.getBoundingClientRect().height),
      ).toBe(height)
      await expect(button).toHaveAccessibleName('Reasoning in progress')
      await expect(button).toHaveAttribute('aria-expanded', 'true')
      await expect(content.getByRole('listitem')).toHaveCount(1)
      await button.focus()
      const element = await button.elementHandle()

      await page.clock.runFor(STEP_MS)
      await expect(content.getByRole('listitem')).toHaveCount(2)
      await expect(button).toBeFocused()

      await page.clock.runFor(STEP_MS * 2)
      await expect(root).toHaveAttribute('data-status', 'complete')
      await expect(button).toHaveAccessibleName('Reasoning')
      await expect(button).toHaveAttribute('aria-expanded', 'false')
      await expect(button).toBeFocused()
      expect(
        await button.evaluate((now, before) => now === before, element),
      ).toBe(true)
      await page.clock.runFor(1000)
      await expect(content).toBeHidden()

      // Streamed lines and the label change are silent.
      await expect(
        preview.locator('[aria-live], [role="status"], [role="alert"]'),
      ).toHaveCount(0)
      await expect(preview.locator('[aria-busy]')).toHaveCount(0)
    },
  )

  test('reserves space for the chevron before the first step in a narrow column @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, button } = await ask(page, playgroundUrl)
    // The label alone fits on one line here. Its chevron would force a wrap.
    await root.evaluate((el) => {
      el.style.inlineSize = '9.5rem'
    })
    const height = await root
      .locator('[data-part="label"]')
      .evaluate((el) => el.getBoundingClientRect().height)
    await page.clock.runFor(STEP_MS)
    await expect(button).toBeVisible()
    expect(
      await button.evaluate((el) => el.getBoundingClientRect().height),
    ).toBe(height)
  })

  test('keeps the reader closed state while more summaries arrive', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, button, content } = await ask(page, playgroundUrl)
    await page.clock.runFor(STEP_MS)
    await button.press('Space')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await page.clock.runFor(STEP_MS)
    await expect(content.locator('li')).toHaveCount(2)
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toBeFocused()

    // A choice also outlives completion: opened again, it stays open.
    await button.press('Enter')
    await page.clock.runFor(STEP_MS * 2)
    await expect(root).toHaveAttribute('data-status', 'complete')
    await expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  test(
    'does not close over content that has focus',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { root, button, content } = await ask(page, playgroundUrl)
      await page.clock.runFor(STEP_MS)
      await content.evaluate((element) => {
        const link = document.createElement('a')
        link.href = '#source'
        link.textContent = 'Source'
        element.append(link)
      })
      const link = content.getByRole('link', { name: 'Source' })
      await link.focus()
      await page.clock.runFor(STEP_MS * 3)
      await expect(root).toHaveAttribute('data-status', 'complete')
      await expect(button).toHaveAttribute('aria-expanded', 'true')
      await expect(link).toBeVisible()
      await expect(link).toBeFocused()
      await button.focus()
      await expect(button).toHaveAttribute('aria-expanded', 'true')
    },
  )

  test(
    'toggles with Enter and Space, and follows Expand all',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        EXPAND_ALL,
      )
      const first = preview.getByRole('button', {
        name: 'Worked for 4 seconds',
      })
      const second = preview.getByRole('button', {
        name: 'Worked for 9 seconds',
      })
      await expectNoViolations(page, 'closed')

      await first.focus()
      for (const key of ['Enter', 'Space']) {
        await page.keyboard.press(key)
        await expect(first, key).toHaveAttribute('aria-expanded', 'true')
        await expect(preview.getByText('Opened invoice INV-2041')).toBeVisible()
        await expect(first, key).toBeFocused()
        await page.keyboard.press(key)
        await expect(first, key).toHaveAttribute('aria-expanded', 'false')
        await expect(preview.getByText('Opened invoice INV-2041')).toBeHidden()
        await expect(first, key).toBeFocused()
      }

      await preview.getByRole('button', { name: 'Expand all' }).click()
      await expect(first).toHaveAttribute('aria-expanded', 'true')
      await expect(second).toHaveAttribute('aria-expanded', 'true')
      await expectNoViolations(page, 'open')
      await preview.getByRole('button', { name: 'Collapse all' }).click()
      await expect(second).toHaveAttribute('aria-expanded', 'false')
    },
  )

  test('keeps the progress dot visible before and after the first step in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const { root } = await ask(page, playgroundUrl)
    for (const part of ['label', 'trigger']) {
      const colors = await root
        .locator(`[data-part="${part}"]`)
        .evaluate((el) => ({
          fill: getComputedStyle(el, '::before').backgroundColor,
          text: getComputedStyle(el).color,
        }))
      expect(colors.fill).toBe(colors.text)
      await page.clock.runFor(STEP_MS)
    }
  })

  test('keeps readable, enabled-looking text in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await waitForExamplePreview(page, playgroundUrl, EXPAND_ALL)
    const button = preview.getByRole('button', { name: 'Worked for 4 seconds' })
    const colors = await button.evaluate((element) => {
      const probe = document.createElement('span')
      probe.style.color = 'CanvasText'
      document.body.append(probe)
      const canvasText = getComputedStyle(probe).color
      probe.remove()
      return { button: getComputedStyle(element).color, canvasText }
    })
    expect(colors.button).toBe(colors.canvasText)
  })

  test('keeps the question button still with reduced motion @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const { preview, button } = await ask(page, playgroundUrl)
    const again = preview.getByRole('button', { name: 'Ask again' })
    await expect(again).toBeFocused()
    await expect(again).toHaveCSS('transition-duration', '0s')
    expect(
      await again.evaluate(
        (el) => getComputedStyle(el, '::after').transitionDuration,
      ),
    ).toBe('0s')
    await page.clock.runFor(STEP_MS)
    await again.press('Tab')
    await expect(button).toBeFocused()
  })

  test('stops the pulse and the chevron turn under reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    const { button } = await ask(page, playgroundUrl)
    await page.clock.runFor(STEP_MS)
    const motion = () =>
      button.evaluate((element) => ({
        pulse: getComputedStyle(element).animationName,
        turn: getComputedStyle(element, '::after').transitionProperty,
      }))
    expect(await motion()).toEqual({
      pulse: 'ghost-reasoning-pulse',
      turn: 'rotate',
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect((await motion()).pulse).toBe('none')
    expect((await motion()).turn).not.toBe('rotate')
  })
})
