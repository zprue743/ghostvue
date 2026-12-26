import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostCarousel browser evidence (docs/components/carousel-spec.md, "Test
 * plan"), on the registered examples.
 */

const PHOTOS = 'carousel/photos' satisfies GhostExampleId
const THUMBNAILS = 'carousel/thumbnails' satisfies GhostExampleId
const AUTOPLAY = 'carousel/autoplay' satisfies GhostExampleId
const HEADLESS = 'carousel/headless' satisfies GhostExampleId

const button = (preview: Locator, name: string) =>
  preview.getByRole('button', { name, exact: true })

/** The slide that fills the viewport, and what the component says about it. */
function read(preview: Locator) {
  return preview.evaluate((element) => {
    const viewport = element.querySelector('[data-part=viewport]')
    if (!viewport) throw new Error('No carousel')
    const slides = Array.from(viewport.children)
    const { left } = viewport.getBoundingClientRect()
    return {
      visible: slides.findIndex(
        (slide) => Math.abs(slide.getBoundingClientRect().left - left) < 1.5,
      ),
      current: slides.findIndex((slide) => slide.hasAttribute('data-current')),
      status: element.querySelector('[role=status]')?.textContent.trim(),
    }
  })
}

/** Waits until this slide is current and in view. The last pixel may still move. */
async function expectSlide(preview: Locator, index: number): Promise<void> {
  await expect
    .poll(async () => {
      const { visible, current } = await read(preview)
      return [visible, current]
    })
    .toEqual([index, index])
}

/**
 * Waits until the scroll to this slide is over. It takes real time. With a clock
 * that the test moves, running it on meanwhile ends the carousel's wait for the
 * scroll, and what is left of it then counts as a swipe, which stops autoplay.
 */
async function expectRest(preview: Locator, index: number): Promise<void> {
  await expectSlide(preview, index)
  let last: number | undefined
  await expect
    .poll(
      async () => {
        const previous = last
        last = await preview
          .locator('[data-part=viewport]')
          .evaluate((element) => element.scrollLeft)
        return last === previous
      },
      { intervals: [100] },
    )
    .toBe(true)
}

/**
 * Scrolls the slides without the component's help, as a trackpad does, by a part
 * of their width. Snapping finishes the move. Call it at rest: Chromium drops a
 * scripted `scrollBy` on a snapping row that still scrolls, unlike a real swipe.
 */
async function swipe(preview: Locator, slides: number): Promise<void> {
  await preview.locator('[data-part=viewport]').evaluate((element, by) => {
    element.dispatchEvent(new WheelEvent('wheel', { deltaX: 1 }))
    element.scrollBy({ left: element.clientWidth * by, behavior: 'smooth' })
  }, slides)
}

/** Adds a link to every slide, for examples without one. */
async function addLinks(preview: Locator): Promise<void> {
  await preview.locator('[data-part=slide]').evaluateAll((slides) => {
    slides.forEach((slide, index) => {
      const link = document.createElement('a')
      link.href = '#'
      link.textContent = `Link ${String(index + 1)}`
      slide.append(link)
    })
  })
}

test.describe('GhostCarousel @component:GhostCarousel', () => {
  test('keyboard: the buttons keep focus, and only the current slide is in the Tab order @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, PHOTOS)
    await expectNoAxeViolations(page)
    const carousel = preview.getByRole('region', { name: 'A day in the hills' })
    await expect(carousel).toHaveAttribute('aria-roledescription', 'carousel')
    await addLinks(preview)
    // An element after the carousel, to see where Tab leaves it.
    await preview.evaluate((element) => {
      const after = document.createElement('button')
      after.textContent = 'After'
      element.append(after)
    })

    await button(preview, 'Previous slide').focus()
    await page.keyboard.press('Tab')
    await expect(button(preview, 'Next slide')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(preview.getByText('Link 1', { exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button(preview, 'After')).toBeFocused()

    await button(preview, 'Next slide').focus()
    await page.keyboard.press('Enter')
    await expect(button(preview, 'Next slide')).toBeFocused()
    // At once, while the slides still move.
    await page.keyboard.press('Tab')
    await expect(preview.getByText('Link 2', { exact: true })).toBeFocused()
    await expectSlide(preview, 1)
    expect((await read(preview)).status).toBe('2 of 4: Noon')

    await button(preview, 'Next slide').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('Space')
    await expectSlide(preview, 3)
    expect((await read(preview)).status).toBe('4 of 4: Night')
    await expect(button(preview, 'Next slide')).toBeFocused()
    await expect(button(preview, 'Next slide')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await page.keyboard.press('Space')
    await expectSlide(preview, 3)
    await expectNoAxeViolations(page)
  })

  test('without anything to focus in the slides, the viewport is no Tab stop @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADLESS)
    await button(preview, 'Next slide').focus()
    await page.keyboard.press('Tab')
    expect(
      await preview.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(false)
  })

  test('swiping, fast presses and resizing leave the model and the view in step @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, PHOTOS)
    await swipe(preview, 1)
    await expectSlide(preview, 1)
    expect((await read(preview)).status).toBe('2 of 4: Noon')
    const next = button(preview, 'Next slide')
    await next.click()
    await next.click()
    await expectSlide(preview, 3)
    await button(preview, 'Previous slide').click()
    await button(preview, 'Previous slide').click()
    await next.click()
    await expectSlide(preview, 2)
    await page.setViewportSize({ width: 320, height: 640 })
    await expectRest(preview, 2)
    await swipe(preview, -1)
    await expectSlide(preview, 1)
    await page.setViewportSize({ width: 900, height: 640 })
    await expectSlide(preview, 1)
    // The page itself does not scroll sideways.
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true)
  })

  test('in right-to-left text the first slide is at the right, and the buttons still work @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, PHOTOS)
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    const next = button(preview, 'Next slide')
    await next.click()
    await expectRest(preview, 1)
    await swipe(preview, -1)
    await expectSlide(preview, 2)
    const [nextBox, previousBox] = await Promise.all([
      next.boundingBox(),
      button(preview, 'Previous slide').boundingBox(),
    ])
    expect(nextBox?.x ?? 0).toBeLessThan(previousBox?.x ?? 0)
    await button(preview, 'Previous slide').click()
    await expectSlide(preview, 1)
  })

  test('focus in a slide that goes moves to the next button @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, AUTOPLAY)
    const story = preview.locator('[data-current]').getByRole('link')
    await story.focus()
    await swipe(preview, 1)
    await expectSlide(preview, 1)
    await expect(button(preview, 'Next slide')).toBeFocused()
  })

  test('thumbnails go to a slide and say which one is shown @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, THUMBNAILS)
    await expectSlide(preview, 1)
    // It opened on the second slide without an animation or an announcement.
    expect((await read(preview)).status).toBe('')
    await expectNoAxeViolations(page)
    await button(preview, 'Moss').focus()
    await page.keyboard.press('Enter')
    await expectSlide(preview, 0)
    await expect(button(preview, 'Moss')).toBeFocused()
    await expect(button(preview, 'Moss')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // With loop, the last slide is before the first.
    await button(preview, 'Previous').click()
    await expectSlide(preview, 2)
  })

  test('buttons are at least 24 pixels @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, AUTOPLAY)
    for (const name of ['Pause slides', 'Previous slide', 'Next slide']) {
      const box = await button(preview, name).boundingBox()
      expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThan(24)
    }
    await expectNoAxeViolations(page)
  })
})

test.describe('GhostCarousel autoplay @component:GhostCarousel', () => {
  const DURATION = 7000

  /** The example with a clock that the test moves. */
  async function open(page: Page, url: string): Promise<Locator> {
    await page.clock.install()
    const preview = await waitForExamplePreview(page, url, AUTOPLAY)
    // Shorter than one slide. A longer jump advances and runs the timers of that
    // scroll at once, and then nothing can finish it while the clock stands still.
    await page.clock.pauseAt(new Date(Date.now() + 1000))
    await expectRest(preview, await currentOf(preview))
    return preview
  }

  /** Runs the clock until the next slide, which then comes to rest. */
  async function expectNext(preview: Locator, from: number): Promise<void> {
    await preview.page().clock.runFor(DURATION)
    await expectRest(preview, (from + 1) % 3)
  }

  const currentOf = async (preview: Locator): Promise<number> =>
    (await read(preview)).current

  test('advances, waits for the pointer and stops for keyboard focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.mouse.move(0, 0)
    const preview = await open(page, playgroundUrl)
    const carousel = preview.getByRole('region')
    await expect(button(preview, 'Pause slides')).toBeVisible()
    const start = await currentOf(preview)
    await expectNext(preview, start)
    expect((await read(preview)).status).toBe('')

    await carousel.hover()
    const hovered = await currentOf(preview)
    await page.clock.runFor(3 * DURATION)
    expect(await currentOf(preview)).toBe(hovered)
    await expect(button(preview, 'Pause slides')).toBeVisible()
    await page.mouse.move(0, 0)
    await expectNext(preview, hovered)

    // Tab enters at the first control, which then says Play.
    await page.getByRole('link', { name: 'All examples' }).focus()
    await page.keyboard.press('Tab')
    await expect(button(preview, 'Play slides')).toBeFocused()
    const stopped = await currentOf(preview)
    await page.clock.runFor(3 * DURATION)
    expect(await currentOf(preview)).toBe(stopped)
    await page.keyboard.press('Enter')
    await expect(button(preview, 'Pause slides')).toBeFocused()
    await expectNext(preview, stopped)
    // Focus that goes on into the carousel stops it again.
    await page.keyboard.press('Tab')
    await expect(button(preview, 'Play slides')).toBeVisible()
  })

  test('Pause pauses, with a click and with Enter @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl)
    for (let round = 0; round < 2; round += 1) {
      await button(preview, 'Pause slides').click()
      await expect(button(preview, 'Play slides')).toBeVisible()
      await page.mouse.move(0, 0)
      const paused = await currentOf(preview)
      await page.clock.runFor(3 * DURATION)
      expect(await currentOf(preview)).toBe(paused)
      await button(preview, 'Play slides').click()
      await expect(button(preview, 'Pause slides')).toBeVisible()
      await page.mouse.move(0, 0)
      await expectNext(preview, paused)
    }
  })

  test('never starts by itself under reduced motion @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await open(page, playgroundUrl)
    await expect(button(preview, 'Play slides')).toBeVisible()
    await page.clock.runFor(3 * DURATION)
    expect(await currentOf(preview)).toBe(0)
  })

  test('waits while the carousel is out of view', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl)
    await preview.evaluate((element) => {
      const space = document.createElement('div')
      space.style.blockSize = '300vh'
      element.after(space)
      window.scrollTo(0, document.body.scrollHeight)
    })
    // The observer reports with a frame, which this clock does not run.
    await expect
      .poll(async () => {
        const before = await currentOf(preview)
        await page.clock.runFor(DURATION)
        return (await currentOf(preview)) === before
      })
      .toBe(true)
    const hidden = await currentOf(preview)
    await page.clock.runFor(3 * DURATION)
    expect(await currentOf(preview)).toBe(hidden)
    await expect(button(preview, 'Pause slides')).toBeAttached()
  })
})

test.describe('GhostCarousel touch @component:GhostCarousel', () => {
  test.use({ hasTouch: true })

  test('a finger swipes to the next slide, and a tap on Pause pauses', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, AUTOPLAY)
    await button(preview, 'Pause slides').tap()
    await expect(button(preview, 'Play slides')).toBeVisible()
    const box = await preview.locator('[data-part=viewport]').boundingBox()
    if (!box) throw new Error('No viewport')
    const client = await page.context().newCDPSession(page)
    const y = box.y + box.height / 2
    const touch = (type: string, x?: number) =>
      client.send('Input.dispatchTouchEvent', {
        type: type as 'touchStart',
        touchPoints: x === undefined ? [] : [{ x, y }],
      })
    await touch('touchStart', box.x + box.width * 0.9)
    for (let step = 1; step <= 10; step += 1) {
      await touch('touchMove', box.x + box.width * (0.9 - step * 0.07))
    }
    // Nothing is decided while the finger is down.
    expect((await read(preview)).current).toBe(0)
    await touch('touchEnd')
    await expectSlide(preview, 1)
    expect((await read(preview)).status).toBe('2 of 3: Corner Bakery')
  })
})
