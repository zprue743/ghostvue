import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * The highlight of the themed segmented control. The travel is paused and its
 * clock stepped, so nothing depends on sleeps or frame timing.
 */

async function gotoFixture(page: Page, playgroundUrl: string) {
  await page.goto(new URL('/segmented-control-motion.html', playgroundUrl).href)
  const control = page.getByRole('group', { name: 'Segments' })
  await expect(control).toBeVisible()
  return control
}

const indicatorOf = (control: Locator) =>
  control.locator('[data-part="indicator"]')

const running = (control: Locator) =>
  indicatorOf(control).evaluate((element) => element.getAnimations().length)

/** Slows the travel so far that it can't finish while the test looks at it. */
async function stretch(control: Locator, on: boolean) {
  await control.evaluate((element, slow) => {
    if (slow) {
      element.style.setProperty(
        '--ghost-motion-spring-gentle-duration',
        '1000s',
      )
    } else {
      element.style.removeProperty('--ghost-motion-spring-gentle-duration')
    }
  }, on)
}

/**
 * Steps the running travel from start to end. Returns the gap from each edge of
 * the highlight to the same edge of the track on the axis it moves along.
 */
function sampleTravel(control: Locator) {
  return control.evaluate((element) => {
    const indicator = element.querySelector('[data-part="indicator"]')
    if (!indicator) throw new Error('The control has no highlight')
    const travel = indicator.getAnimations()
    if (travel.length === 0) throw new Error('The highlight is not moving')
    for (const animation of travel) animation.pause()
    const vertical = element.getAttribute('data-orientation') === 'vertical'
    const samples = []
    for (let step = 0; step <= 50; step += 1) {
      for (const animation of travel) {
        const duration = Number(animation.effect?.getComputedTiming().duration)
        // Stop just short of the end, where the transition would be gone.
        animation.currentTime = duration * Math.min(step / 50, 0.9999)
      }
      const outer = element.getBoundingClientRect()
      const inner = indicator.getBoundingClientRect()
      samples.push(
        vertical
          ? { start: inner.top - outer.top, end: outer.bottom - inner.bottom }
          : { start: inner.left - outer.left, end: outer.right - inner.right },
      )
    }
    for (const animation of travel) animation.finish()
    return samples
  })
}

/** The highlight covers the selected segment, once nothing moves. */
async function expectOnSelection(control: Locator, name: string) {
  await expect.poll(() => running(control), name).toBe(0)
  const off = await control.evaluate((element) => {
    const indicator = element.querySelector('[data-part="indicator"]')
    const segment = element.querySelector('[aria-pressed="true"]')
    if (!indicator || !segment) throw new Error('Nothing is selected')
    const a = indicator.getBoundingClientRect()
    const b = segment.getBoundingClientRect()
    return Math.max(
      ...(['left', 'right', 'top', 'bottom'] as const).map((edge) =>
        Math.abs(a[edge] - b[edge]),
      ),
    )
  })
  expect(off, name).toBeLessThanOrEqual(1)
}

function expectInside(samples: { start: number; end: number }[]) {
  // The track's padding is the smallest gap a resting highlight has.
  const rest = Math.min(
    ...samples.slice(-1).flatMap(({ start, end }) => [start, end]),
  )
  for (const { start, end } of samples) {
    expect(Math.min(start, end)).toBeGreaterThan(Math.min(rest, 6) - 1)
  }
}

for (const { dir, vertical } of [
  { dir: 'ltr', vertical: false },
  { dir: 'rtl', vertical: false },
  { dir: 'ltr', vertical: true },
] as const) {
  const where = vertical ? 'vertical' : dir
  test(`the highlight springs to its segment inside the track, ${where} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const control = await gotoFixture(page, playgroundUrl)
    await page.evaluate((value) => {
      document.documentElement.dir = value
    }, dir)
    if (vertical) await page.getByRole('button', { name: 'Turn' }).click()
    const segment = (name: string) =>
      control.getByRole('button', { name: `Item ${name}`, exact: true })

    // From nothing to the last segment: it appears in place.
    await expect(indicatorOf(control)).toBeHidden()
    await stretch(control, true)
    await segment('d').click()
    await expect(indicatorOf(control)).toBeVisible()
    await expectOnSelection(control, 'first selection')

    // From end to end, with the state changed at once.
    await segment('a').click()
    await expect(segment('a')).toHaveAttribute('aria-pressed', 'true')
    const samples = await sampleTravel(control)
    expect(samples).toHaveLength(51)
    expect(
      new Set(samples.map(({ start }) => Math.round(start))).size,
    ).toBeGreaterThan(5)
    expectInside(samples)

    // Removed segments resize the highlight while it moves.
    await stretch(control, false)
    await segment('d').press('Enter')
    await expectOnSelection(control, 'keyboard')
    await stretch(control, true)
    await page.getByRole('button', { name: 'Remove two' }).click()
    expectInside(await sampleTravel(control))
    await stretch(control, false)
    await expectOnSelection(control, 'removed')

    await page.getByRole('button', { name: 'Insert first' }).click()
    await expect(segment('new')).toBeVisible()
    await expectOnSelection(control, 'inserted')
    await page.getByRole('button', { name: 'Reverse' }).click()
    await expectOnSelection(control, 'reversed')
    await control.evaluate((element) => {
      element.style.inlineSize = '260px'
    })
    await expectOnSelection(control, 'resized')

    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(indicatorOf(control)).toBeHidden()
  })
}

test('reduced motion moves the highlight at once', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const control = await gotoFixture(page, playgroundUrl)
  await stretch(control, true)
  for (const name of ['Item d', 'Item a']) {
    await control.getByRole('button', { name }).click()
    expect(await running(control)).toBe(0)
    await expectOnSelection(control, name)
  }
  await page.getByRole('button', { name: 'Remove two' }).click()
  expect(await running(control)).toBe(0)
})
