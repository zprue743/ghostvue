import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import {
  expect,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * Drawn arrows, fills and motion follow the `dir` attribute in a built app. The
 * playground build is the point: Vite's CSS minifier turns `:dir(rtl)` into a
 * list of right-to-left languages, and these pages stay `lang="en"`.
 */

type Dir = 'ltr' | 'rtl'

/** Sets the page direction, and optionally another one around the example. */
async function setDir(page: Page, dir: Dir, around?: Dir): Promise<void> {
  await page.evaluate((value) => {
    document.documentElement.dir = value
  }, dir)
  const preview = page.getByTestId('ghost-example-preview')
  if (around)
    await preview.evaluate((element: HTMLElement, value) => {
      element.dir = value
    }, around)
  else
    await preview.evaluate((element) => {
      element.removeAttribute('dir')
    })
}

async function read(
  target: Locator,
  property: 'rotate' | 'scale' | 'backgroundImage' | 'transformOrigin',
  pseudo?: '::before' | '::after',
): Promise<string> {
  return target.evaluate(
    (element, [name, part]) => getComputedStyle(element, part)[name],
    [property, pseudo] as const,
  )
}

interface Mark {
  name: string
  id: GhostExampleId
  read: (preview: Locator) => Promise<string>
  ltr: string | RegExp
  rtl: string | RegExp
  /** An example's own style, which looks for any `dir="rtl"` around it. */
  isExampleStyle?: boolean
}

const MARKS: Mark[] = [
  {
    name: 'calendar next',
    id: 'calendar/themed',
    read: (preview) =>
      read(
        preview.locator('.ghost-calendar-next > [data-part="icon"]').first(),
        'rotate',
      ),
    ltr: '135deg',
    rtl: '-45deg',
  },
  {
    name: 'calendar previous',
    id: 'calendar/themed',
    read: (preview) =>
      read(
        preview.locator('.ghost-calendar-prev > [data-part="icon"]').first(),
        'rotate',
      ),
    ltr: '-45deg',
    rtl: '135deg',
  },
  {
    name: 'carousel next',
    id: 'carousel/photos',
    read: (preview) =>
      read(
        preview.locator('.ghost-carousel-next > .ghost-carousel-icon'),
        'rotate',
      ),
    ltr: '135deg',
    rtl: '-45deg',
  },
  {
    name: 'carousel previous',
    id: 'carousel/photos',
    read: (preview) =>
      read(
        preview.locator('.ghost-carousel-previous > .ghost-carousel-icon'),
        'rotate',
      ),
    ltr: '-45deg',
    rtl: '135deg',
  },
  {
    name: 'closed reasoning',
    id: 'reasoning/expand-all',
    read: (preview) =>
      read(
        preview
          .locator(
            '.ghost-reasoning > [data-part="trigger"]:not([data-state="open"])',
          )
          .first(),
        'rotate',
        '::after',
      ),
    ltr: '-90deg',
    rtl: '90deg',
  },
  {
    name: 'rating fill',
    id: 'rating/average',
    read: (preview) =>
      read(
        preview.locator('.ghost-rating [data-part="indicator"]').first(),
        'backgroundImage',
        '::after',
      ),
    ltr: /^linear-gradient\(90deg/,
    rtl: /^linear-gradient\((270|-90)deg/,
  },
  {
    name: 'transfer buttons side by side',
    id: 'transfer/team-members',
    read: (preview) =>
      read(
        preview.locator('.ghost-transfer [data-part="add"]').first(),
        'scale',
        '::before',
      ),
    ltr: /^1( 1)?$/,
    rtl: '-1 1',
  },
  {
    name: 'input level',
    id: 'slider/input-level-meter',
    read: async (preview) => {
      const fill = preview.locator('.level-check__fill')
      const origin = parseFloat(await read(fill, 'transformOrigin'))
      return origin === 0 ? 'left' : 'right'
    },
    ltr: 'left',
    rtl: 'right',
    isExampleStyle: true,
  },
]

test.describe('drawn direction in a built page', () => {
  for (const mark of MARKS) {
    test(`${mark.name} follows dir, not the language @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      const preview = await waitForExamplePreview(page, playgroundUrl, mark.id)
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      const expectMark = async (expected: string | RegExp) => {
        await expect
          .poll(() => mark.read(preview))
          .toEqual(
            typeof expected === 'string'
              ? expected
              : expect.stringMatching(expected),
          )
      }

      await expectMark(mark.ltr)
      await setDir(page, 'rtl')
      await expectMark(mark.rtl)
      if (!mark.isExampleStyle) {
        // The nearest `dir` wins over the page's.
        await setDir(page, 'rtl', 'ltr')
        await expectMark(mark.ltr)
      }
      // An Arabic page can read left to right.
      await setDir(page, 'ltr')
      await page.evaluate(() => {
        document.documentElement.lang = 'ar'
      })
      await expectMark(mark.ltr)
    })
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`a navigation menu panel slides in from the ${dir === 'ltr' ? 'left' : 'right'} in ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'navigation-menu/site-header',
      )
      await setDir(page, dir)
      const from = await preview
        .locator('.ghost-navigation-menu [data-part="trigger"]')
        .first()
        .evaluate(
          (trigger: HTMLElement) =>
            new Promise<string>((resolve) => {
              document.addEventListener('transitionrun', (event) => {
                if (event.propertyName !== 'translate') return
                const [animation] = (event.target as Element)
                  .getAnimations()
                  .filter(
                    (item) =>
                      item instanceof CSSTransition &&
                      item.transitionProperty === 'translate',
                  )
                const effect = animation?.effect as KeyframeEffect
                resolve(String(effect.getKeyframes()[0]?.['translate']))
              })
              trigger.click()
            }),
        )
      expect(parseFloat(from)).toBe(dir === 'ltr' ? -8 : 8)
    })
  }

  test('roadmap marks sit on their day in both directions', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'tree/roadmap-milestones',
    )
    const mark = preview.locator('.roadmap-timeline__target').first()
    /** From the inline start of the track to the middle of the mark, and to its day. */
    const places = () =>
      mark.evaluate((element: HTMLElement) => {
        const track = element.offsetParent?.getBoundingClientRect()
        if (!track) throw new Error('Expected a positioned track')
        const box = element.getBoundingClientRect()
        const middle = box.left + box.width / 2
        const isRtl = getComputedStyle(element).direction === 'rtl'
        return {
          middle: isRtl ? track.right - middle : middle - track.left,
          day: parseFloat(getComputedStyle(element).insetInlineStart),
        }
      })
    for (const dir of ['ltr', 'rtl'] as const) {
      await setDir(page, dir)
      const { middle, day } = await places()
      expect(Math.abs(middle - day)).toBeLessThan(0.5)
    }
  })
})
