import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'

/*
 * Spring arrival of the themed dialog, drawer and popover. The open state is
 * stretched far past the test, so every "during arrival" step really happens
 * mid-flight, and exits keep their own timing. Nothing sleeps or counts frames.
 */
async function stretchArrival(page: Page): Promise<void> {
  await page.addStyleTag({
    content: `[data-state='open'] {
      --ghost-motion-duration-fast: 600s !important;
      --ghost-motion-enter-duration: 600s !important;
      --ghost-motion-fade-duration: 600s !important;
      --ghost-motion-spring-gentle-duration: 600s !important;
      --ghost-motion-spring-snappy-duration: 600s !important;
    }`,
  })
}

async function openNestedExample(
  page: Page,
  playgroundUrl: string,
  { stretch }: { stretch: boolean },
): Promise<Locator> {
  await waitForExamplePreview(page, playgroundUrl, 'dialog/nested')
  if (stretch) await stretchArrival(page)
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

/** Opens a playground section with a themed page, so portaled parts get tokens. */
async function openPlayground(
  page: Page,
  playgroundUrl: string,
  section: 'Drawer' | 'Popover',
) {
  await gotoPlaygroundSection(page, playgroundUrl, section)
  await page.evaluate(() => {
    document.documentElement.classList.add('ghost-theme')
  })
  await stretchArrival(page)
}

/** Opens one playground overlay from its trigger and waits for its surface. */
async function openOverlay(page: Page, prefix: string) {
  const trigger = page.getByTestId(`${prefix}-trigger`)
  const content = page.getByTestId(`${prefix}-content`)
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(content).toHaveAttribute('data-state', 'open')
  return { trigger, content }
}

test.describe('Themed drawer arrival', () => {
  for (const { prefix, edge } of [
    { prefix: 'drawer-side-start', edge: 'left' },
    { prefix: 'drawer-side-end', edge: 'right' },
    { prefix: 'drawer-side-top', edge: 'top' },
    { prefix: 'drawer-side-bottom', edge: 'bottom' },
    { prefix: 'drawer-rtl-start', edge: 'right' },
    { prefix: 'drawer-rtl-end', edge: 'left' },
  ] as const) {
    test(`${prefix} slides in without a gap at the ${edge} edge @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await openPlayground(page, playgroundUrl, 'Drawer')
      const { trigger, content } = await openOverlay(page, prefix)
      await expect
        .poll(() => runningMotion(content))
        .toEqual(['opacity', 'translate'])
      const { easing, gaps, size } = await content.evaluate((element, side) => {
        const slide = element
          .getAnimations()
          .find(
            (animation) =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === 'translate',
          )
        const timing = slide?.effect?.getComputedTiming()
        if (!slide || typeof timing?.duration !== 'number') {
          throw new Error('The drawer is not sliding')
        }
        slide.pause()
        const measured: number[] = []
        for (let step = 0; step <= 50; step += 1) {
          slide.currentTime = timing.duration * Math.min(step / 50, 0.9999)
          const box = element.getBoundingClientRect()
          const { clientWidth } = document.documentElement
          measured.push(
            {
              left: box.left,
              right: clientWidth - box.right,
              top: box.top,
              bottom: window.innerHeight - box.bottom,
            }[side],
          )
        }
        const { width, height } = element.getBoundingClientRect()
        return {
          easing: timing.easing,
          gaps: measured,
          size: side === 'left' || side === 'right' ? width : height,
        }
      }, edge)
      expect(easing).toContain('linear(')
      // It starts just outside its edge, lands on it, and never passes it.
      expect(gaps[0]).toBeCloseTo(-size, 0)
      expect(Math.abs(gaps.at(-1) ?? NaN)).toBeLessThan(0.5)
      expect(Math.max(...gaps)).toBeLessThan(0.1)

      // Closing before it has arrived still releases the page.
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
      await expect(content).toHaveCount(0)
      await expect(page.locator('#app')).not.toHaveAttribute('inert')
    })
  }

  test('reduced motion only fades the drawer', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openPlayground(page, playgroundUrl, 'Drawer')
    const { content } = await openOverlay(page, 'drawer-side-end')
    await expect.poll(() => runningMotion(content)).toEqual(['opacity'])
    await expect(content).toHaveCSS('translate', 'none')
  })
})

test.describe('Themed popover arrival', () => {
  test('springs from 96% and settles at full size @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await openPlayground(page, playgroundUrl, 'Popover')
    const { trigger, content } = await openOverlay(page, 'popover-themed')
    await expect
      .poll(() => runningMotion(content))
      .toEqual(['opacity', 'scale'])
    const scales = await content.evaluate((element) => {
      const growth = element
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === 'scale',
        )
      const duration = growth?.effect?.getComputedTiming().duration
      if (!growth || typeof duration !== 'number') {
        throw new Error('The popover is not growing')
      }
      growth.pause()
      const measured: number[] = []
      for (let step = 0; step <= 50; step += 1) {
        growth.currentTime = duration * Math.min(step / 50, 0.9999)
        measured.push(Number.parseFloat(getComputedStyle(element).scale))
      }
      return measured
    })
    expect(scales[0]).toBeCloseTo(0.96, 3)
    expect(Math.max(...scales)).toBeGreaterThan(1.002)
    expect(Math.max(...scales)).toBeLessThan(1.005)
    expect(scales.at(-1)).toBeCloseTo(1, 3)

    // Closing before it has arrived starts the exit and unmounts.
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
    await expect(content).toHaveCount(0)
  })

  test('reduced motion only fades the popover', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openPlayground(page, playgroundUrl, 'Popover')
    const { content } = await openOverlay(page, 'popover-themed')
    await expect.poll(() => runningMotion(content)).toEqual(['opacity'])
    const scale = await content.evaluate(
      (element) => getComputedStyle(element).scale,
    )
    expect(['none', '1']).toContain(scale)
  })
})
