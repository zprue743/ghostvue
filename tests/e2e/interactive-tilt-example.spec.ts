import {
  expect,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * The tilt example uses only public variables and the state attribute, so it
 * also guards their meaning. The card and its link must not move with the face.
 */
const id = 'interactive-surface/tilt'

test.describe('tilt example', () => {
  for (const { name, options, tilts } of [
    { name: 'a fine pointer', options: {}, tilts: true },
    {
      name: 'reduced motion',
      options: { reducedMotion: 'reduce' as const },
      tilts: false,
    },
    {
      name: 'a coarse pointer',
      options: { hasTouch: true, isMobile: true },
      tilts: false,
    },
  ]) {
    test(`${tilts ? 'tilts' : 'stays flat'} with ${name}`, async ({
      browser,
      playgroundUrl,
    }) => {
      const context = await browser.newContext(options)
      try {
        const page = await context.newPage()
        await waitForExamplePreview(page, playgroundUrl, id)
        const card = page.locator('.plan')
        const link = card.getByRole('link', { name: 'Choose Team' })
        const look = () =>
          card.evaluate((element) => {
            const face = element.querySelector('.plan-face')
            if (!face) throw new Error('Missing face')
            return {
              tilted: getComputedStyle(face).transform !== 'none',
              glow: getComputedStyle(element, '::after').opacity !== '0',
            }
          })
        await link.scrollIntoViewIfNeeded()
        const [box, linkBox] = [
          await card.boundingBox(),
          await link.boundingBox(),
        ]
        if (!box) throw new Error('Missing card')
        expect(await look()).toEqual({ tilted: false, glow: false })

        await page.mouse.move(box.x + 4, box.y + 4)
        await page.mouse.move(box.x + 8, box.y + 8)
        await expect.poll(look).toEqual({ tilted: tilts, glow: tilts })
        expect(await card.boundingBox()).toEqual(box)
        expect(await link.boundingBox()).toEqual(linkBox)

        // The very edge of the card is still the card, and the link is where
        // it is drawn.
        for (const [x, y] of [
          [box.x + 1, box.y + box.height / 2],
          [box.x + box.width - 1, box.y + box.height / 2],
        ] as const) {
          await page.mouse.move(x, y)
          expect(
            await card.evaluate(
              (element, at) =>
                element.contains(document.elementFromPoint(at.x, at.y)),
              { x, y },
            ),
          ).toBe(true)
        }
        await link.click()
        expect(page.url()).toContain('#choose-team')

        await page.mouse.move(box.x + box.width + 40, box.y)
        await expect.poll(look).toEqual({ tilted: false, glow: false })
      } finally {
        await context.close()
      }
    })
  }
})
