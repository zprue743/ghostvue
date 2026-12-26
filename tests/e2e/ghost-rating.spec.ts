import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { axeScan, expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { addFocusSentinels } from '../support/keyboard'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostRating evidence (docs/components/rating-spec.md, "Test plan"). The
 * radios are native, and engines differ in which keys click a checked radio and
 * in the order of click and change, so the keys are pressed on a real page.
 */

const EXAMPLES = [
  'rating/feedback',
  'rating/clearable',
  'rating/average',
  'rating/custom-mark',
  'rating/headless',
] as const satisfies readonly GhostExampleId[]

const step = (group: Locator, value: number, max = 5): Locator =>
  group.getByRole('radio', {
    name: `${String(value)} out of ${String(max)}`,
    exact: true,
  })

const filled = (group: Locator): Promise<number> =>
  group
    .locator('[data-part="item"]')
    .evaluateAll((items) =>
      items.reduce(
        (sum, item) =>
          sum +
          Number(
            (item as HTMLElement).style.getPropertyValue('--ghost-rating-fill'),
          ),
        0,
      ),
    )

const submitted = (page: Page): Promise<string | null> =>
  page
    .locator('form')
    .evaluate((form) =>
      new URLSearchParams(
        new FormData(form as HTMLFormElement) as unknown as Record<
          string,
          string
        >,
      ).toString(),
    )

/** Focus, checked radio, marks and form data all hold the same score. */
async function expectScore(
  page: Page,
  group: Locator,
  value: number,
): Promise<void> {
  await expect(step(group, value)).toBeFocused()
  await expect(step(group, value)).toBeChecked()
  await expect(group.locator(':checked')).toHaveCount(1)
  expect(await filled(group)).toBe(value)
  expect(await submitted(page)).toBe(`score=${String(value)}`)
}

async function openFeedback(
  page: Page,
  playgroundUrl: string,
): Promise<Locator> {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'rating/feedback',
  )
  return preview.getByRole('radiogroup', { name: 'How was our support?' })
}

test.describe('GhostRating @component:GhostRating', () => {
  test('Tab enters the checked step once and leaves the group @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'rating/clearable',
    )
    const group = preview.getByRole('radiogroup')
    const { before, after } = await addFocusSentinels(page)
    await before.focus()
    await page.keyboard.press('Tab')
    await expect(step(group, 3)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(after).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(step(group, 3)).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(before).toBeFocused()
  })

  test('arrow keys, the spoken score and the submitted score agree @cross-browser', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    // The arrows of native radios stop at the ends in WebKit.
    const wraps = browserName !== 'webkit'
    const group = await openFeedback(page, playgroundUrl)
    expect(await submitted(page)).toBe('')
    await step(group, 1).focus()
    await page.keyboard.press('Space')
    await expectScore(page, group, 1)
    for (const [key, value] of [
      ['ArrowRight', 2],
      ['ArrowDown', 3],
      ['ArrowLeft', 2],
      ['ArrowUp', 1],
      ['ArrowUp', wraps ? 5 : 1],
      ['ArrowDown', wraps ? 1 : 2],
    ] as const) {
      await page.keyboard.press(key)
      await expectScore(page, group, value)
    }
  })

  test('arrow keys in a right-to-left page keep focus and score together @cross-browser', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    const group = await openFeedback(page, playgroundUrl)
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    await step(group, 3).focus()
    await page.keyboard.press('Space')
    // WebKit does not mirror the arrows of native radios.
    const mirrored = browserName !== 'webkit'
    await page.keyboard.press('ArrowLeft')
    await expectScore(page, group, mirrored ? 4 : 2)
    await page.keyboard.press('ArrowRight')
    await expectScore(page, group, 3)
    await page.keyboard.press('ArrowDown')
    await expectScore(page, group, 4)

    const first = await step(group, 1).boundingBox()
    const second = await step(group, 2).boundingBox()
    expect(first && second && first.x > second.x).toBe(true)
  })

  test('Space, Delete and Backspace clear once with clearable, and focus stays @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'rating/clearable',
    )
    const group = preview.getByRole('radiogroup')
    const hotels = preview.getByRole('list', { name: 'Hotels' })
    const third = step(group, 3)
    await third.focus()
    for (const key of ['Space', 'Delete', 'Backspace']) {
      await expect(third).toBeChecked()
      await expect(hotels.getByRole('listitem')).toHaveCount(3)
      await page.keyboard.press(key)
      await expect(group.locator(':checked')).toHaveCount(0)
      await expect(hotels.getByRole('listitem')).toHaveCount(4)
      expect(await filled(group)).toBe(0)
      await expect(third).toBeFocused()
      // The next press chooses again, so nothing was cleared twice.
      await page.keyboard.press('Space')
    }
    await expect(third).toBeChecked()

    // Holding the key is still one press.
    await page.keyboard.down('Space')
    await page.keyboard.down('Space')
    await page.keyboard.up('Space')
    await expect(group.locator(':checked')).toHaveCount(0)
  })

  test('Space, Delete and Backspace never clear a rating without clearable @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const group = await openFeedback(page, playgroundUrl)
    await step(group, 2).click()
    await expectScore(page, group, 2)
    await step(group, 2).click()
    for (const key of ['Space', 'Delete', 'Backspace'])
      await page.keyboard.press(key)
    await expectScore(page, group, 2)
  })

  test('hovering previews without a commit, and a click on the chosen step clears @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'rating/clearable',
    )
    const group = preview.getByRole('radiogroup')
    await step(group, 5).hover()
    await expect(group).toHaveAttribute('data-preview', '')
    expect(await filled(group)).toBe(5)
    await expect(step(group, 3)).toBeChecked()
    await page.mouse.move(0, 0)
    await expect(group).not.toHaveAttribute('data-preview')
    expect(await filled(group)).toBe(3)

    await step(group, 3).click()
    await expect(group.locator(':checked')).toHaveCount(0)
    // The pointer is still there, and the marks already show the empty score.
    expect(await filled(group)).toBe(0)
    await step(group, 3).click()
    await expect(step(group, 3)).toBeChecked()
  })

  test('required blocks an empty form, and a reset empties the score @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const group = await openFeedback(page, playgroundUrl)
    const status = page.getByRole('status')
    await page.getByRole('button', { name: 'Send feedback' }).click()
    expect(
      await page
        .locator('form')
        .evaluate((form) => (form as HTMLFormElement).checkValidity()),
    ).toBe(false)
    await expect(status).toBeEmpty()

    await step(group, 4).click()
    await page.getByRole('button', { name: 'Send feedback' }).click()
    await expect(status).toHaveText('Sent: 4 out of 5.')
    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(group.locator(':checked')).toHaveCount(0)
    await expect.poll(() => filled(group)).toBe(0)
    expect(await submitted(page)).toBe('')
  })

  test('a read-only rating is one image, and focus survives the switch @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'rating/average',
    )
    const average = preview.getByRole('img', {
      name: 'Average rating, 3.5 out of 5',
    })
    await expect(average).toBeVisible()
    expect(await filled(average)).toBeCloseTo(128 / 37, 2)

    // The average is not a Tab stop.
    const { before, after } = await addFocusSentinels(page)
    await before.focus()
    await page.keyboard.press('Tab')
    const vote = preview.getByRole('radiogroup', { name: 'Your rating' })
    await expect(step(vote, 1)).toBeFocused()

    await page.keyboard.press('ArrowDown')
    const voted = preview.getByRole('img', { name: 'Your rating 2 out of 5' })
    await expect(voted).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(voted).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(after).toBeFocused()
  })

  test('forced colors keep filled and empty marks apart', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'rating/clearable',
    )
    const paint = (index: number) =>
      preview
        .locator('[data-part="indicator"]')
        .nth(index)
        .evaluate((mark) => ({
          outline: getComputedStyle(mark, '::before').backgroundColor,
          fill: getComputedStyle(mark, '::after').backgroundImage,
          canvas: getComputedStyle(document.body).backgroundColor,
        }))
    const [on, off] = [await paint(0), await paint(4)]
    expect(off.outline).not.toBe(off.canvas)
    expect(on.fill).not.toBe(off.fill)
  })

  test('every example passes axe in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES)
      for (const mode of ['light', 'dark'] as const)
        await axeScan(page, playgroundUrl, id, { mode })

    // Read-only after a vote, with a name made of two ids.
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'rating/average',
    )
    await step(preview.getByRole('radiogroup'), 4).click()
    await expect(preview.getByRole('radiogroup')).toHaveCount(0)
    await expectNoAxeViolations(page)
  })
})

test.describe('GhostRating on a phone @component:GhostRating', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })

  test('390px: every step has a 44px target, and a tap chooses without a preview', async ({
    page,
    playgroundUrl,
  }) => {
    const group = await openFeedback(page, playgroundUrl)
    for (const radio of await group.getByRole('radio').all()) {
      const box = await radio.boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(44)
      expect(box?.height).toBeGreaterThanOrEqual(44)
    }
    await step(group, 4).tap()
    await expect(step(group, 4)).toBeChecked()
    await expect(group).not.toHaveAttribute('data-preview')
    expect(await filled(group)).toBe(4)
  })
})
