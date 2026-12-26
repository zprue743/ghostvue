import type { Page } from '@playwright/test'

import type { TourFixtureState } from '../../apps/playground/src/tour-fixture'
import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostTour browser evidence (docs/components/tour-spec.md, "Test plan"), on the
 * registered examples and on apps/playground/tour.html, whose tour the test
 * steers through `window.tourFixture`.
 */

const FIRST_VISIT = 'tour/first-visit' satisfies GhostExampleId
const TWO_PAGES = 'tour/two-pages' satisfies GhostExampleId
const HEADLESS = 'tour/headless' satisfies GhostExampleId

const VIEWPORT = { width: 900, height: 600 }
/** What the dialog keeps to the edges of the viewport. */
const EDGE = 8

const tour = (page: Page) => page.locator('.ghost-tour-content')
const highlight = (page: Page) => page.locator('[data-part="highlight"]')
const button = (page: Page, name: string) =>
  tour(page).getByRole('button', { name, exact: true })

/** Opens the fixture with `stage` as the targets. */
async function openFixture(
  page: Page,
  playgroundUrl: string,
  stage: string,
  query = '',
): Promise<void> {
  await page.setViewportSize(VIEWPORT)
  await page.goto(new URL(`/tour.html${query}`, playgroundUrl).href)
  await page.locator('#stage').evaluate((element, html) => {
    element.innerHTML = html
  }, stage)
}

async function setState(
  page: Page,
  state: Partial<TourFixtureState>,
): Promise<void> {
  await page.evaluate((next) => {
    Object.assign(window.tourFixture, next)
  }, state)
}

/** With the keyboard: a target may cover the button. */
const start = (page: Page) => page.locator('#opener').press('Enter')

/** Boxes of the dialog, the highlight and `target`, once nothing moves. */
async function measure(page: Page, target: string) {
  let last = ''
  let same = 0
  await expect(async () => {
    const now = JSON.stringify(await read(page, target))
    same = now === last ? same + 1 : 0
    last = now
    // WebKit takes a moment to start a smooth scroll.
    expect(same).toBeGreaterThanOrEqual(4)
  }).toPass({ intervals: [100] })
  return JSON.parse(last) as Awaited<ReturnType<typeof read>>
}

function read(page: Page, target: string) {
  return page.evaluate((selector) => {
    const box = (query: string) => {
      const rect = document.querySelector(query)?.getBoundingClientRect()
      return rect
        ? {
            left: Math.round(rect.left),
            top: Math.round(rect.top),
            right: Math.round(rect.right),
            bottom: Math.round(rect.bottom),
          }
        : null
    }
    return {
      dialog: box('.ghost-tour-content'),
      highlight: box('[data-part="highlight"]'),
      target: box(selector),
      viewport: {
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
      },
    }
  }, target)
}

type Measured = Awaited<ReturnType<typeof read>>

function expectInViewport({ dialog, viewport }: Measured): void {
  expect(dialog?.left).toBeGreaterThanOrEqual(EDGE)
  expect(dialog?.top).toBeGreaterThanOrEqual(EDGE)
  expect(dialog?.right).toBeLessThanOrEqual(viewport.width - EDGE)
  expect(dialog?.bottom).toBeLessThanOrEqual(viewport.height - EDGE)
}

function overlaps({ dialog, target }: Measured): boolean {
  if (!dialog || !target) throw new Error('Nothing to compare.')
  return (
    dialog.left < target.right &&
    target.left < dialog.right &&
    dialog.top < target.bottom &&
    target.top < dialog.bottom
  )
}

function expectInTheMiddle({ dialog, viewport }: Measured): void {
  if (!dialog) throw new Error('No dialog.')
  expect(
    Math.abs(dialog.left + dialog.right - viewport.width),
  ).toBeLessThanOrEqual(2)
  expect(
    Math.abs(dialog.top + dialog.bottom - viewport.height),
  ).toBeLessThanOrEqual(2)
}

const target = (id: string, style: string) =>
  `<div id="${id}" style="position: absolute; background: silver; ${style}">${id}</div>`
const TALL_PAGE = '<div style="block-size: 3000px"></div>'

test.describe('GhostTour @component:GhostTour', () => {
  test('keyboard: Enter and Space move through the steps, and focus stays on a button @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      FIRST_VISIT,
    )
    const opener = preview.getByRole('button', { name: 'Take the tour' })
    await opener.focus()
    await page.keyboard.press('Enter')
    const status = tour(page).getByRole('status')
    await expect(tour(page)).toHaveAttribute('role', 'dialog')
    await expect(button(page, 'Next')).toBeFocused()
    await expect(status).toHaveText('')

    await page.keyboard.press('Enter')
    await expect(status).toHaveText(
      'Step 2 of 3. Search. The search field above the list finds projects by name, and by the people in them.',
    )
    await expect(button(page, 'Next')).toBeFocused()

    // Back goes away with the step it was on.
    await page.keyboard.press('Shift+Tab')
    await expect(button(page, 'Back')).toBeFocused()
    await page.keyboard.press('Space')
    await expect(status).toContainText('Step 1 of 3. Welcome to Harbor.')
    await expect(button(page, 'Back')).toHaveCount(0)
    await expect(button(page, 'Next')).toBeFocused()

    await page.keyboard.press('Space')
    await page.keyboard.press('Space')
    await expect(button(page, 'Done')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(tour(page)).toHaveCount(0)
    await expect(
      preview.getByRole('button', { name: 'Take the tour again' }),
    ).toBeFocused()
  })

  test('keyboard: Tab stays in the dialog, and Escape skips the tour @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, target('b', 'top: 100px'))
    await setState(page, { value: 'b' })
    await start(page)
    await expect(button(page, 'Next')).toBeFocused()
    for (const name of ['Skip tour', 'Back', 'Next']) {
      await page.keyboard.press('Tab')
      await expect(button(page, name)).toBeFocused()
    }
    for (const name of ['Back', 'Skip tour', 'Next']) {
      await page.keyboard.press('Shift+Tab')
      await expect(button(page, name)).toBeFocused()
    }
    await page.keyboard.press('Escape')
    await expect(tour(page)).toHaveCount(0)
    expect(await page.evaluate(() => [...window.tourFixture.log])).toEqual([
      'dismiss b',
      'open false',
    ])
  })

  test('has a name and a description, and passes axe in both modes', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        FIRST_VISIT,
        { mode },
      )
      await preview.getByRole('button', { name: 'Take the tour' }).click()
      await expect(tour(page)).toHaveAccessibleName('Welcome to Harbor')
      await expect(tour(page)).toHaveAccessibleDescription(
        'A short look at where things are. It takes half a minute.',
      )
      await expectNoAxeViolations(page)
      await button(page, 'Next').click()
      await expect(tour(page)).toHaveAccessibleName('Search')
      await measure(page, '#harbor-search')
      await expectNoAxeViolations(page)
      await button(page, 'Skip tour').click()
      await page.evaluate(() => {
        localStorage.clear()
      })
    }
  })

  for (const [where, style] of [
    ['the top left corner', 'left: 0; top: 0; width: 60px; height: 30px'],
    ['the top right corner', 'right: 0; top: 0; width: 60px; height: 30px'],
    ['the bottom edge', 'left: 40%; top: 560px; width: 60px; height: 40px'],
    ['below the fold', 'left: 40%; top: 1800px; width: 60px; height: 40px'],
    ['the end of the page', 'left: 0; top: 2900px; width: 60px; height: 40px'],
    ['outside on the right', 'left: 1500px; top: 1500px; width: 60px'],
  ] as const) {
    test(`stays in the viewport next to a target at ${where} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openFixture(page, playgroundUrl, target('a', style) + TALL_PAGE)
      await start(page)
      await expect(highlight(page)).toBeVisible()
      const boxes = await measure(page, '#a')
      expectInViewport(boxes)
      expect(boxes.highlight).toEqual(boxes.target)
      expect(overlaps(boxes)).toBe(false)
      expect(boxes.target?.top).toBeGreaterThanOrEqual(0)
      expect(boxes.target?.bottom).toBeLessThanOrEqual(boxes.viewport.height)
      await expect(button(page, 'Next')).toBeFocused()
    })
  }

  test('covers the end of a target that is larger than the viewport @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(
      page,
      playgroundUrl,
      target('a', 'top: 900px; left: 0; width: 100%; height: 1500px') +
        TALL_PAGE,
    )
    await start(page)
    await expect(highlight(page)).toBeVisible()
    const boxes = await measure(page, '#a')
    expectInViewport(boxes)
    expect(boxes.target?.top).toBe(0)
    expect(boxes.dialog?.bottom).toBe(boxes.viewport.height - EDGE)
  })

  test('uses the preferred side, and another one without room', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(
      page,
      playgroundUrl,
      target('a', 'left: 420px; top: 280px; width: 60px; height: 40px'),
    )
    for (const [placement, style, expected] of [
      ['top', '', 'top'],
      ['bottom', '', 'bottom'],
      ['left', 'left: 600px', 'left'],
      ['right', 'left: 200px', 'right'],
      ['left', 'left: 100px', 'right'],
      ['bottom', 'top: 540px', 'top'],
    ] as const) {
      await setState(page, {
        open: true,
        steps: [
          {
            value: 'a',
            title: 'First',
            description: 'About A.',
            target: '#a',
            placement,
          },
        ],
      })
      await page.locator('#a').evaluate((element, declarations) => {
        element.setAttribute(
          'style',
          `position: absolute; left: 420px; top: 280px; width: 60px; height: 40px; ${declarations}`,
        )
      }, style)
      await expect(tour(page)).toHaveAttribute('data-placement', expected)
      const boxes = await measure(page, '#a')
      expectInViewport(boxes)
      expect(overlaps(boxes)).toBe(false)
      await setState(page, { open: false })
      await expect(tour(page)).toHaveCount(0)
    }
  })

  test('is in the middle without a target, and stays the same dialog when one goes away @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(
      page,
      playgroundUrl,
      target('b', 'left: 100px; top: 1200px; width: 60px; height: 40px') +
        TALL_PAGE,
    )
    await start(page)
    await expect(tour(page)).toBeVisible()
    expectInTheMiddle(await measure(page, '#b'))
    await expect(highlight(page)).toHaveCount(0)

    await button(page, 'Next').click()
    await expect(tour(page)).toHaveAttribute('data-anchored', '')
    const surface = await tour(page).elementHandle()
    await measure(page, '#b')
    for (const removal of ['hidden', 'removed']) {
      await page.locator('#b').evaluate((element: HTMLElement, how) => {
        if (how === 'removed') element.remove()
        else element.hidden = true
      }, removal)
      await expect(highlight(page)).toHaveCount(0)
      expectInTheMiddle(await measure(page, '#b'))
      await expect(button(page, 'Next')).toBeFocused()
      await expect(tour(page).getByRole('heading')).toHaveText('Second')
      if (removal === 'hidden') {
        await page.locator('#b').evaluate((element: HTMLElement) => {
          element.hidden = false
        })
        await expect(highlight(page)).toBeVisible()
      }
    }
    expect(
      await tour(page).evaluate((element, old) => element === old, surface),
    ).toBe(true)
  })

  test('finds a target that appears late, and only that of the current step @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(
      page,
      playgroundUrl,
      `<div hidden>${target('b', 'left: 300px; top: 200px; width: 60px; height: 40px')}</div>
       <img id="c" alt="" style="position: absolute; left: 500px; top: 300px">`,
    )
    await start(page)
    await button(page, 'Next').click()
    await expect(tour(page).getByRole('heading')).toHaveText('Second')

    // The target of the first step comes after the user left that step.
    await page.locator('#stage').evaluate((stage) => {
      const late = document.createElement('div')
      late.id = 'a'
      late.style.cssText =
        'position: absolute; left: 0; top: 500px; width: 60px; height: 40px'
      stage.append(late)
    })
    expectInTheMiddle(await measure(page, '#a'))
    await expect(highlight(page)).toHaveCount(0)

    // Shown, as with `v-show`.
    await page
      .locator('#stage > div')
      .first()
      .evaluate((element: HTMLElement) => {
        element.hidden = false
      })
    await expect(highlight(page)).toBeVisible()
    let boxes = await measure(page, '#b')
    expect(boxes.highlight).toEqual(boxes.target)

    // An image has a size once it has loaded.
    await button(page, 'Next').click()
    await expect(highlight(page)).toHaveCount(0)
    await page.locator('#c').evaluate((image: HTMLImageElement) => {
      image.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"/>')}`
    })
    await expect(highlight(page)).toBeVisible()
    boxes = await measure(page, '#c')
    expect(boxes.highlight).toEqual(boxes.target)
    expectInViewport(boxes)

    await button(page, 'Back').click()
    await button(page, 'Back').click()
    await expect(highlight(page)).toBeVisible()
    boxes = await measure(page, '#a')
    expect(boxes.highlight).toEqual(boxes.target)
  })

  test('follows the app to another page @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, TWO_PAGES)
    await preview.getByRole('button', { name: 'Show me around' }).click()
    await expect(highlight(page)).toBeVisible()
    await button(page, 'Next').click()
    await expect(highlight(page)).toHaveCount(0)
    await expect(button(page, 'Done')).toBeFocused()
    await expect(highlight(page)).toBeVisible()
    const boxes = await measure(page, '#tour-plan')
    expect(boxes.highlight).toEqual(boxes.target)
    await expect(button(page, 'Done')).toBeFocused()

    await button(page, 'Back').click()
    await expect(highlight(page)).toBeVisible()
    await measure(page, '#tour-invite')
    await expect(button(page, 'Next')).toBeFocused()
  })

  test('scrolls to the last step asked for when steps change during a scroll @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(
      page,
      playgroundUrl,
      target('a', 'left: 100px; top: 200px; width: 60px; height: 40px') +
        target('b', 'left: 100px; top: 2500px; width: 60px; height: 40px') +
        target('c', 'left: 300px; top: 220px; width: 60px; height: 40px') +
        TALL_PAGE,
    )
    await start(page)
    await expect(highlight(page)).toBeVisible()
    await button(page, 'Next').press('Enter')
    await page.waitForTimeout(80)
    await button(page, 'Next').press('Enter')
    await expect(button(page, 'Done')).toBeFocused()
    const boxes = await measure(page, '#c')
    expect(boxes.target?.top).toBeGreaterThanOrEqual(0)
    expect(boxes.target?.bottom).toBeLessThanOrEqual(boxes.viewport.height)
    expect(boxes.highlight).toEqual(boxes.target)
  })

  test('keeps to its target when the page changes around it', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(
      page,
      playgroundUrl,
      `<div id="spacer"></div><div id="a" style="width: 60px; height: 40px; margin-inline-start: auto"></div>`,
    )
    await start(page)
    await expect(highlight(page)).toBeVisible()
    await page.locator('#spacer').evaluate((element) => {
      element.style.height = '150px'
    })
    let boxes = await measure(page, '#a')
    expect(boxes.highlight).toEqual(boxes.target)
    await page.setViewportSize({ width: 500, height: 500 })
    boxes = await measure(page, '#a')
    expect(boxes.highlight).toEqual(boxes.target)
    expectInViewport(boxes)
  })

  test('leaves the page usable after every way to end @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(
      page,
      playgroundUrl,
      target('c', 'top: 200px') + TALL_PAGE,
    )
    for (const end of ['done', 'skip', 'escape', 'app', 'unmount']) {
      await setState(page, { mounted: true, value: 'c', log: [] })
      await page.evaluate(() => {
        window.scrollTo(0, 0)
      })
      await start(page)
      await expect(button(page, 'Done')).toBeFocused()

      // The page neither scrolls nor takes a press, and neither ends the tour.
      await page.mouse.move(700, 500)
      await page.mouse.wheel(0, 400)
      await page.mouse.click(700, 500)
      await expect(button(page, 'Done')).toBeFocused()
      expect(await page.evaluate(() => window.scrollY)).toBe(0)

      if (end === 'done') await button(page, 'Done').click()
      if (end === 'skip') await button(page, 'Skip tour').click()
      if (end === 'escape') await page.keyboard.press('Escape')
      if (end === 'app') await setState(page, { open: false })
      if (end === 'unmount') await setState(page, { mounted: false })
      await expect(tour(page)).toHaveCount(0)
      await expect(page.locator('#opener')).toBeFocused()
      await expect(page.locator('[inert]')).toHaveCount(0)
      await page.mouse.wheel(0, 400)
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(0)
      await setState(page, { open: false })
    }
  })

  test('ends with focus on something usable @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    // Nothing had focus before a tour that opens with the page.
    await openFixture(
      page,
      playgroundUrl,
      target('a', 'top: 200px') + '<button id="other">Other</button>',
      '?open',
    )
    await expect(highlight(page)).toBeVisible()
    await expect(button(page, 'Next')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('#a')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('#a')).not.toHaveAttribute('tabindex')

    await page.locator('#opener').focus()
    await page.keyboard.press('Enter')
    await expect(button(page, 'Next')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('#opener')).toBeFocused()

    await setState(page, { returnTo: '#other' })
    await page.keyboard.press('Enter')
    await expect(button(page, 'Next')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('#other')).toBeFocused()
  })

  test('points into a dialog, a popover and a scroll container @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const step = (id: string) => ({
      value: id,
      title: id,
      description: `About ${id}.`,
      target: `#${id}`,
    })
    await openFixture(
      page,
      playgroundUrl,
      `<div id="scroller" style="height: 200px; width: 300px; overflow: auto">
         <div style="height: 900px"></div>
         <div id="deep" style="width: 60px; height: 40px"></div>
         <div style="height: 900px"></div>
       </div>`,
    )
    await setState(page, { steps: [step('in-dialog')], dialog: true })
    await page.locator('#in-dialog').click()
    let boxes = await measure(page, '#in-dialog')
    expect(boxes.highlight).toEqual(boxes.target)
    await expect(button(page, 'Done')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(tour(page)).toHaveCount(0)
    await expect(page.locator('#in-dialog')).toBeFocused()
    await setState(page, { dialog: false })
    await expect(page.locator('#in-dialog')).toHaveCount(0)

    await setState(page, { steps: [step('in-popover')], popover: true })
    await expect(page.locator('#in-popover')).toBeVisible()
    await setState(page, { open: true })
    await expect(button(page, 'Done')).toBeFocused()
    boxes = await measure(page, '#in-popover')
    expect(boxes.highlight).not.toBeNull()
    expect(boxes.highlight).toEqual(boxes.target)
    // Pressing a button of the tour is not a press outside the popover.
    await button(page, 'Done').click()
    await expect(tour(page)).toHaveCount(0)
    await expect(page.locator('#in-popover')).toBeVisible()
    await setState(page, { popover: false })

    await setState(page, { steps: [step('deep')], open: true })
    await expect(highlight(page)).toBeVisible()
    boxes = await measure(page, '#deep')
    const scroller = await page.locator('#scroller').boundingBox()
    expect(boxes.highlight).toEqual(boxes.target)
    expect(boxes.target?.top).toBeGreaterThanOrEqual(scroller?.y ?? 0)
    expect(boxes.target?.bottom).toBeLessThanOrEqual((scroller?.y ?? 0) + 200)
  })

  test('works from right to left', async ({ page, playgroundUrl }) => {
    await openFixture(
      page,
      playgroundUrl,
      target('a', 'left: 60px; top: 200px; width: 60px; height: 40px'),
    )
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    await start(page)
    await expect(highlight(page)).toBeVisible()
    const boxes = await measure(page, '#a')
    expectInViewport(boxes)
    expect(boxes.highlight).toEqual(boxes.target)
    const skip = await button(page, 'Skip tour').boundingBox()
    const next = await button(page, 'Next').boundingBox()
    expect(skip?.x).toBeGreaterThan(next?.x ?? Infinity)
  })

  test('takes the width of a narrow viewport, and scrolls inside when it is too tall @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(
      page,
      playgroundUrl,
      target('a', 'top: 150px') + TALL_PAGE,
    )
    await page.setViewportSize({ width: 320, height: 256 })
    await setState(page, {
      steps: [
        {
          value: 'a',
          title: 'First',
          description: 'A description with many words. '.repeat(20),
          target: '#a',
        },
      ],
    })
    await start(page)
    const boxes = await measure(page, '#a')
    expectInViewport(boxes)
    expect(boxes.dialog?.left).toBe(EDGE)
    expect(boxes.dialog?.right).toBe(320 - EDGE)
    const scrolls = await tour(page).evaluate(
      (element) =>
        element.scrollHeight > element.clientHeight &&
        element.scrollWidth <= element.clientWidth,
    )
    expect(scrolls).toBe(true)
  })

  test('moves at once with reduced motion', async ({ page, playgroundUrl }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openFixture(
      page,
      playgroundUrl,
      target('b', 'left: 40%; top: 2000px; width: 60px; height: 40px') +
        TALL_PAGE,
    )
    await start(page)
    await expect(button(page, 'Next')).toBeFocused()
    const settled = await page.evaluate(async () => {
      document
        .querySelector<HTMLElement>('.ghost-tour-content [data-part="next"]')
        ?.click()
      const frame = () =>
        new Promise((resolve) => {
          requestAnimationFrame(resolve)
        })
      await frame()
      await frame()
      const read = () => {
        const box = document
          .querySelector('.ghost-tour-content')
          ?.getBoundingClientRect()
        return [window.scrollY, box?.x, box?.y]
      }
      const early = read()
      await new Promise((resolve) => setTimeout(resolve, 500))
      return { early, late: read() }
    })
    expect(settled.early[0]).toBeGreaterThan(1000)
    expect(settled.early).toEqual(settled.late)
  })

  test('keeps the ring visible in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await openFixture(page, playgroundUrl, target('a', 'top: 200px'))
    await start(page)
    await expect(highlight(page)).toBeVisible()
    const outline = await highlight(page).evaluate((element) => {
      const { outlineStyle, outlineWidth } = getComputedStyle(
        element,
        '::before',
      )
      return [outlineStyle, Number.parseFloat(outlineWidth) > 0]
    })
    expect(outline).toEqual(['solid', true])
  })

  test('works without styles, with content in a step @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADLESS)
    await preview.getByRole('button', { name: 'Show the tour' }).click()
    await expect(
      tour(page).getByRole('img', { name: 'Three cards in a row' }),
    ).toBeVisible()
    expectInTheMiddle(await measure(page, '#headless-tour-add'))
    await button(page, 'Next').click()
    await expect(highlight(page)).toBeVisible()
    const boxes = await measure(page, '#headless-tour-add')
    expectInViewport(boxes)
    expect(boxes.highlight).toEqual(boxes.target)
  })
})
