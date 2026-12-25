import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Spring arrival of the themed dialog. The open state is stretched far past the
 * test, so every "during arrival" step really happens mid-flight, and exits
 * keep their own timing. Nothing sleeps or counts frames.
 */
async function openNestedExample(
  page: Page,
  playgroundUrl: string,
  { stretch }: { stretch: boolean },
): Promise<Locator> {
  await waitForExamplePreview(page, playgroundUrl, 'dialog/nested')
  if (stretch) {
    await page.addStyleTag({
      content: `[data-state='open'] {
        --ghost-motion-duration-fast: 600s !important;
        --ghost-motion-fade-duration: 600s !important;
        --ghost-motion-spring-snappy-duration: 600s !important;
      }`,
    })
  }
  const trigger = page.getByRole('button', { name: 'Share report' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  return trigger
}

function runningMotion(surface: Locator): Promise<string[]> {
  return surface.evaluate((element) =>
    element
      .getAnimations()
      .filter((animation) => animation instanceof CSSTransition)
      .map((transition) => transition.transitionProperty)
      .sort(),
  )
}

test.describe('Themed dialog arrival', () => {
  test('springs vertically into its centered place with focus already inside @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await openNestedExample(page, playgroundUrl, { stretch: true })
    const dialog = page.getByRole('dialog', { name: /Share Q3/ })
    const first = dialog.getByRole('button', { name: 'Revoke link' })
    await expect(first).toBeFocused()
    await expect(first).toHaveCSS('outline-style', 'solid')
    expect(await runningMotion(dialog)).toEqual(['opacity', 'translate'])

    const { path, offCenter } = await dialog.evaluate((element) => {
      const slide = element
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === 'translate',
        )
      const duration = slide?.effect?.getComputedTiming().duration
      if (!slide || typeof duration !== 'number') {
        throw new Error('The dialog is not sliding')
      }
      slide.pause()
      const measured: { x: number; y: number }[] = []
      for (let step = 0; step <= 50; step += 1) {
        slide.currentTime = duration * Math.min(step / 50, 0.9999)
        const { x, y } = element.getBoundingClientRect()
        measured.push({ x, y })
      }
      for (const animation of element.getAnimations()) animation.finish()
      const box = element.getBoundingClientRect()
      return {
        path: measured.map(({ x, y }) => ({ x: x - box.x, y: y - box.y })),
        offCenter: [
          box.x + box.width / 2 - document.documentElement.clientWidth / 2,
          box.y + box.height / 2 - window.innerHeight / 2,
        ],
      }
    })
    // It starts 4px low, passes its place, and comes to rest exactly there.
    expect(path[0]?.y).toBeCloseTo(4, 0)
    expect(Math.min(...path.map(({ y }) => y))).toBeLessThan(-0.1)
    expect(path.at(-1)?.y).toBeCloseTo(0, 1)
    for (const { x } of path) expect(x).toBeCloseTo(0, 1)
    for (const offset of offCenter) expect(Math.abs(offset)).toBeLessThan(1)
    await expect(first).toBeFocused()
  })

  test('closing during arrival releases the page and unmounts @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const trigger = await openNestedExample(page, playgroundUrl, {
      stretch: true,
    })
    const surface = page.locator('.ghost-dialog-content')
    const overlay = page.locator('.ghost-dialog-overlay')
    // Open and close three times without letting any arrival finish.
    for (let round = 0; round < 3; round += 1) {
      await expect(surface).toHaveAttribute('data-state', 'open')
      expect(await runningMotion(surface)).toContain('translate')
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
      if (round < 2) await page.keyboard.press('Enter')
    }
    await expect(surface).toHaveCount(0)
    await expect(overlay).toHaveCount(0)
    await expect(page.locator('[inert]')).toHaveCount(0)
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  })

  test('a nested dialog can open and close while its parent is still arriving @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await openNestedExample(page, playgroundUrl, { stretch: true })
    const outer = page.locator('.ghost-dialog-content').first()
    const revoke = outer.getByRole('button', { name: 'Revoke link' })
    await expect(revoke).toBeFocused()
    await page.keyboard.press('Enter')
    const inner = page.getByRole('alertdialog', { name: /Revoke the share/ })
    await expect(inner.getByRole('button', { name: 'Keep link' })).toBeFocused()
    expect(await runningMotion(outer)).toContain('translate')
    expect(await runningMotion(inner)).toContain('translate')

    await page.keyboard.press('Escape')
    await expect(page.locator('.ghost-dialog-content')).toHaveCount(1)
    await expect(outer).toHaveAttribute('data-state', 'open')
    await expect(revoke).toBeFocused()
  })

  test('reduced motion only fades, and dropping motion mid-arrival lands the dialog', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openNestedExample(page, playgroundUrl, { stretch: true })
    const surface = page.locator('.ghost-dialog-content')
    expect(await runningMotion(surface)).toEqual(['opacity'])
    await expect(surface).toHaveCSS('translate', 'none')
    await page.keyboard.press('Escape')
    await expect(surface).toHaveCount(0)

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.keyboard.press('Enter')
    await expect
      .poll(async () => (await runningMotion(surface)).includes('translate'))
      .toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect
      .poll(async () => (await runningMotion(surface)).includes('translate'))
      .toBe(false)
    await expect(surface).toHaveCSS('translate', 'none')
    await expect(
      surface.getByRole('button', { name: 'Revoke link' }),
    ).toBeFocused()
  })
})
