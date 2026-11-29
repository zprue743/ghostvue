import type { Page } from '@playwright/test'

/**
 * Resolves once every finite CSS animation and transition inside the matched
 * elements (and their descendants) has finished.
 *
 * axe samples rendered colors, so a scan that lands during an entrance fade
 * measures text blended toward the surface and reports contrast ratios that
 * never exist at rest (for example 1.6:1 on a menu item that settles at
 * 4.5:1+). How often a scan lands mid-fade depends on runner load, which made
 * menu scans flaky on shared CI runners — most often in WebKit. Wait for the
 * settled state before asserting on color.
 *
 * Only running, finite animations are awaited: infinite ones (spinners,
 * shimmer) and paused ones would never finish, and a cancelled animation
 * rejects `finished`, which counts as settled.
 */
export async function waitForAnimationsToSettle(
  page: Page,
  selectors: string | readonly string[],
): Promise<void> {
  const list = typeof selectors === 'string' ? [selectors] : [...selectors]
  await page.evaluate(async (targets) => {
    const nextFrame = () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve()
        })
      })
    const runningAnimations = () =>
      targets
        .flatMap((selector) => [...document.querySelectorAll(selector)])
        .flatMap((element) => element.getAnimations({ subtree: true }))
        .filter(
          (animation) =>
            animation.playState === 'running' &&
            animation.effect?.getComputedTiming().endTime !== Infinity,
        )
    // A transition triggered by the last key press can start on the next
    // frame, and finishing one fade can start another (submenu after parent),
    // so re-check after each settle until a frame passes with nothing running.
    for (;;) {
      await nextFrame()
      const running = runningAnimations()
      if (running.length === 0) return
      await Promise.all(
        running.map((animation) => animation.finished.catch(() => undefined)),
      )
    }
  }, list)
}
