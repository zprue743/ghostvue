import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Color, border and focus-ring motion in recipes that have no travel or scale.
 * Transition and animation events say whether the browser animated at all, so
 * the checks need no sleeps and no frame timing.
 */
interface RecipeCase {
  name: string
  id: GhostExampleId
  part: string
  /** What changes the part's look. `recolor` stands in for a theme switch. */
  act: 'hover' | 'pick' | 'focus' | 'recolor'
  /** One event the default motion must still produce. */
  motion: string
  /** Attribute and value that prove a pick took effect. */
  picked?: readonly [name: string, value: string]
}

const cases: readonly RecipeCase[] = [
  {
    name: 'breadcrumb link',
    id: 'breadcrumb/collapsed',
    part: '.ghost-breadcrumb-link',
    act: 'hover',
    motion: 'color',
  },
  {
    name: 'code block copy button',
    id: 'code-block/shell',
    part: '.ghost-code-block [data-part="copy"]',
    act: 'hover',
    motion: 'background-color',
  },
  {
    name: 'input border',
    id: 'input/themed',
    part: '.ghost-input',
    act: 'hover',
    motion: 'border-top-color',
  },
  {
    name: 'input focus ring',
    id: 'input/themed',
    part: '.ghost-input',
    act: 'focus',
    motion: 'ghost-input-focus-enter',
  },
  {
    name: 'link',
    id: 'link/themed',
    part: '.ghost-link',
    act: 'hover',
    motion: 'color',
  },
  {
    // Its ring keeps one color when picked, so only a theme change moves it.
    name: 'radio ring',
    id: 'radio-group/themed',
    part: '.ghost-radio-group-item',
    act: 'recolor',
    motion: 'background-color::before',
  },
  {
    name: 'tab',
    id: 'tabs/themed',
    part: '.ghost-tabs-trigger[data-state="inactive"]:enabled',
    act: 'pick',
    motion: 'background-color',
    picked: ['aria-selected', 'true'],
  },
  {
    name: 'toggle group item',
    id: 'toggle-group/themed',
    part: '.ghost-toggle-group-item[data-state="off"]',
    act: 'pick',
    motion: 'background-color',
    picked: ['data-state', 'on'],
  },
]

/** Records every transition and animation that starts inside the page. */
async function recordMotion(page: Page): Promise<void> {
  await page.evaluate(() => {
    const log: string[] = []
    Object.assign(window, { ghostMotionLog: log })
    document.addEventListener('transitionrun', (event) => {
      log.push(event.propertyName + event.pseudoElement)
    })
    document.addEventListener('animationstart', (event) => {
      log.push(event.animationName + event.pseudoElement)
    })
  })
}

/** Returns the motion since the last call, after two frames have rendered. */
async function takeMotion(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    const log: unknown = Reflect.get(window, 'ghostMotionLog')
    if (!Array.isArray(log)) throw new Error('Motion is not being recorded')
    return log.splice(0).map(String)
  })
}

async function act(target: Locator, kind: RecipeCase['act']): Promise<void> {
  if (kind === 'hover') await target.hover()
  if (kind === 'pick') await target.click()
  if (kind === 'focus') await target.focus()
  if (kind === 'recolor') {
    await target.evaluate((element: HTMLElement) => {
      element.style.setProperty('--ghost-surface-bg', 'rebeccapurple')
    })
  }
}

test.describe('Reduced motion in themed color and focus states', () => {
  for (const { name, id, part, act: kind, motion, picked } of cases) {
    test(`${name} changes at once, and animates again without the preference`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      // Pin the node: picking it changes the state the selector matches.
      await preview
        .locator(part)
        .first()
        .evaluate((element) => {
          element.setAttribute('data-testid', 'reduced-motion-target')
        })
      const target = page.getByTestId('reduced-motion-target')

      await recordMotion(page)
      await act(target, kind)
      if (picked) await expect(target).toHaveAttribute(...picked)
      if (kind === 'focus') {
        await expect(target).toBeFocused()
        await expect(target).toHaveCSS('outline-style', 'solid')
        await expect(target).not.toHaveCSS('outline-offset', '0px')
      }
      expect(await takeMotion(page)).toEqual([])

      // Undo the change, then repeat it with ordinary motion.
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.mouse.move(0, 0)
      await target.evaluate((element: HTMLElement) => {
        element.blur()
        element.removeAttribute('style')
      })
      if (picked) {
        await preview
          .locator(`${part}:not([data-testid="reduced-motion-target"])`)
          .first()
          .click()
        await expect(target).not.toHaveAttribute(...picked)
      }
      await takeMotion(page)
      await act(target, kind)
      await expect
        .poll(async () => (await takeMotion(page)).includes(motion))
        .toBe(true)
    })
  }

  test('turning the preference on ends a focus ring that is still growing', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'input/themed',
    )
    const input = preview.locator('.ghost-input').first()
    // Stretch the entrance far past the test so it can't finish by itself.
    await input.evaluate((element: HTMLElement) => {
      element.style.setProperty('--ghost-motion-intensity', '10000')
    })
    await input.focus()
    const running = () =>
      input.evaluate((element) => element.getAnimations().length)
    await expect.poll(running).toBeGreaterThan(0)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(running).toBe(0)
    await expect(input).toBeFocused()
    await expect(input).toHaveCSS('outline-style', 'solid')
    await expect(input).toHaveCSS('outline-offset', '2px')
  })
})
