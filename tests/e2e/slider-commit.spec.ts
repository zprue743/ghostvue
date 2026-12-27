import type { Page } from '@playwright/test'

import { AxeBuilder, waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Finished changes, the arrow keys of both axes, and the slot's marks, with real
 * pointer and key input.
 */

async function gotoFixture(page: Page, playgroundUrl: string) {
  await page.goto(new URL('/slider-pointer.html', playgroundUrl).href)
  await expect(
    page.getByRole('heading', { name: 'Slider pointer input' }),
  ).toBeVisible()
}

async function track(page: Page, testId: string) {
  const locator = page.getByTestId(testId).locator('[data-part="track"]')
  await locator.scrollIntoViewIfNeeded()
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected a rendered track')
  return {
    x: (percent: number) => box.x + (box.width * percent) / 100,
    y: box.y + box.height / 2,
  }
}

test('GhostSlider sends one commit after a drag, a track press and a stacked pair @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const commits = page.getByTestId('commits-controlled-single')

  const single = await track(page, 'slider-controlled-single')
  await page.mouse.move(single.x(5), single.y)
  await page.mouse.down()
  await page.mouse.move(single.x(45), single.y, { steps: 20 })
  await expect(page.getByRole('slider', { name: 'Amount' })).toHaveAttribute(
    'aria-valuenow',
    '45',
  )
  await expect(commits).toHaveText('[]')
  await page.mouse.up()
  await expect(commits).toHaveText('[45]')

  await page.mouse.click(single.x(80), single.y)
  await expect(commits).toHaveText('[45,80]')
  // A click where the thumb already is changes nothing.
  await page.mouse.click(single.x(80), single.y)
  await expect(commits).toHaveText('[45,80]')

  const stacked = await track(page, 'slider-stacked')
  await page.mouse.move(stacked.x(50), stacked.y)
  await page.mouse.down()
  await page.mouse.move(stacked.x(70), stacked.y, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByTestId('commits-stacked')).toHaveText('[[50,70]]')

  const declined = await track(page, 'slider-declined')
  await page.mouse.click(declined.x(60), declined.y)
  await expect(page.getByTestId('updates-declined')).toHaveText('[60]')
  await expect(page.getByTestId('commits-declined')).toHaveText('[]')
})

test('GhostSlider sends one commit for a held key, on release or when focus leaves @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await gotoFixture(page, playgroundUrl)
  const thumb = page.getByRole('slider', { name: 'Amount' })
  const commits = page.getByTestId('commits-controlled-single')
  await thumb.focus()

  // Pressing a key that is already down is what auto-repeat sends.
  for (let press = 0; press < 5; press += 1) {
    await page.keyboard.down('ArrowRight')
  }
  await expect(thumb).toHaveAttribute('aria-valuenow', '10')
  await expect(commits).toHaveText('[]')
  await page.keyboard.up('ArrowRight')
  await expect(commits).toHaveText('[10]')

  await page.keyboard.down('ArrowUp')
  await expect(thumb).toHaveAttribute('aria-valuenow', '11')
  await page.getByRole('slider', { name: 'Band minimum' }).focus()
  await expect(commits).toHaveText('[10,11]')
  await page.keyboard.up('ArrowUp')
  await expect(commits).toHaveText('[10,11]')
  await expect(page.getByTestId('updates-controlled-range')).toHaveText('[]')

  await thumb.focus()
  await page.keyboard.press('End')
  await page.keyboard.press('End')
  await expect(commits).toHaveText('[10,11,100]')
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`GhostSlider steps with all four arrow keys on both axes in ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await gotoFixture(page, playgroundUrl)
    await page.evaluate((value) => {
      document.documentElement.dir = value
    }, dir)
    const [more, less] =
      dir === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft']
    for (const [name, start] of [
      ['Themed single', 60],
      ['Level', 25],
    ] as const) {
      const thumb = page.getByRole('slider', { name })
      // WebKit scrolls a focused element into view after `focus()` returns, so
      // bring the thumb in first: the focus and the keys then move nothing.
      await thumb.scrollIntoViewIfNeeded()
      await expect(thumb).toBeInViewport({ ratio: 1 })
      const scrolled = await page.evaluate(() => window.scrollY)
      await thumb.focus()
      for (const [key, value] of [
        ['ArrowUp', start + 1],
        [more, start + 2],
        ['ArrowDown', start + 1],
        [less, start],
      ] as const) {
        await page.keyboard.press(key)
        await expect(thumb, `${name} ${key}`).toHaveAttribute(
          'aria-valuenow',
          String(value),
        )
        // After every key: a page that scrolls up and down again ends level.
        expect(
          await page.evaluate(() => window.scrollY),
          `${name} ${key}`,
        ).toBe(scrolled)
      }
    }
  })

  test(`marks and bubbles in the slot line up with the thumbs in ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const centers = (selector: string) =>
      page.locator(selector).evaluateAll((elements) =>
        elements.map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect()
          return { x: x + width / 2, y: y + height / 2 }
        }),
      )
    const setDir = () =>
      page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)

    const marks = await waitForExamplePreview(
      page,
      playgroundUrl,
      'slider/marks',
    )
    await setDir()
    const storage = marks.getByRole('slider', { name: 'Backup storage' })
    await expect(storage).toHaveAttribute('aria-valuetext', '250 GB')
    for (const [index, key] of [
      [0, 'Home'],
      [3, 'End'],
    ] as const) {
      await storage.press(key)
      const [thumb] = await centers('[role="slider"]')
      const mark = (await centers('.storage__mark'))[index]
      expect(Math.abs((mark?.x ?? 0) - (thumb?.x ?? 99))).toBeLessThan(1)
    }
    await expect(storage).toHaveAttribute('aria-valuetext', '1 TB')
    await expect(marks.getByRole('status')).toHaveText(
      '$22.00 a month for 1 TB',
    )
    // A press on the rail over a mark still moves the thumb.
    const target = (await centers('.storage__mark'))[1]
    const rail = await marks.locator('[data-part="rail"]').boundingBox()
    if (!target || !rail) throw new Error('Expected a mark and a rail')
    await page.mouse.click(target.x, rail.y + rail.height / 2)
    await expect(storage).toHaveAttribute('aria-valuenow', '250')
    await expect(marks.getByRole('status')).toHaveText(
      '$7.00 a month for 250 GB',
    )
    expect(
      (await new AxeBuilder({ page }).include('.storage').analyze()).violations,
    ).toEqual([])

    // The bubbles also show on hover, so take the mouse off the sliders.
    await page.mouse.move(0, 0)
    const hours = await waitForExamplePreview(
      page,
      playgroundUrl,
      'slider/value-bubble',
    )
    await setDir()
    const bubbles = hours.locator('.hours__bubble')
    const thumbs = hours.getByRole('slider')
    await expect(bubbles).toHaveCount(2)
    await expect(bubbles.first()).toHaveCSS('opacity', '0')
    await thumbs.first().focus()
    await page.keyboard.press('ArrowUp')
    await expect(bubbles.first()).toHaveCSS('opacity', '1')
    await expect(bubbles).toHaveText(['10 AM', '5 PM'])
    await expect(thumbs.first()).toHaveAttribute('aria-valuetext', '10 AM')
    await expect(thumbs.last()).toHaveAttribute('aria-valuetext', '5 PM')
    const [low, high] = await centers('.hours__text')
    const [lowThumb, highThumb] = await centers('[role="slider"]')
    expect(Math.abs((low?.x ?? 0) - (lowThumb?.x ?? 99))).toBeLessThan(1)
    expect(Math.abs((high?.x ?? 0) - (highThumb?.x ?? 99))).toBeLessThan(1)
    // The two thumbs stay the only Tab stops.
    await page.keyboard.press('Tab')
    await expect(thumbs.last()).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(hours.locator(':focus')).toHaveCount(0)
    expect(
      (await new AxeBuilder({ page }).include('.hours').analyze()).violations,
    ).toEqual([])

    await gotoFixture(page, playgroundUrl)
    await setDir()
    const level = page.getByRole('slider', { name: 'Level' })
    for (const [value, key] of [
      [0, 'Home'],
      [100, 'End'],
    ] as const) {
      await level.press(key)
      const [thumb] = await centers(
        '[data-testid="slider-vertical-marks"] [role="slider"]',
      )
      const [mark] = await centers(`[data-mark="${String(value)}"]`)
      expect(Math.abs((mark?.y ?? 0) - (thumb?.y ?? 99))).toBeLessThan(1)
    }
  })
}
