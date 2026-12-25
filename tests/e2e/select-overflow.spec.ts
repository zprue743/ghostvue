import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * A select list longer than the room beside its trigger (select spec, "List
 * size and position amendment", acceptance cases 1-8). The fixture page is
 * apps/playground/select-overflow.html; the query picks the variant.
 */

test.use({ viewport: { width: 1000, height: 700 } })

async function openPage(
  page: Page,
  playgroundUrl: string,
  query: string,
): Promise<void> {
  await page.goto(new URL(`/select-overflow.html?${query}`, playgroundUrl).href)
  await expect(page.getByTestId('overflow-trigger')).toBeVisible()
}

function parts(page: Page) {
  const content = page.getByTestId('overflow-content')
  return {
    trigger: page.getByTestId('overflow-trigger'),
    content,
    option: (name: string) =>
      content.getByRole('option', { name, exact: true }),
  }
}

/** Boxes in window pixels, after the enter transition has ended. */
async function geometry(page: Page, optionName?: string) {
  const { trigger, content, option } = parts(page)
  await content.evaluate((node) =>
    Promise.all(node.getAnimations().map((animation) => animation.finished)),
  )
  const list = await content.boundingBox()
  const anchor = await trigger.boundingBox()
  const item = optionName ? await option(optionName).boundingBox() : null
  if (!list || !anchor) throw new Error('The select is not laid out')
  return {
    list: { ...list, bottom: list.y + list.height, right: list.x + list.width },
    trigger: {
      ...anchor,
      bottom: anchor.y + anchor.height,
      right: anchor.x + anchor.width,
    },
    item: item && { ...item, bottom: item.y + item.height },
  }
}

/** The whole list is inside the window, clear of the trigger, and scrolls. */
async function expectListInWindow(page: Page, side: 'above' | 'below') {
  await expect(async () => {
    const { list, trigger } = await geometry(page)
    const height = page.viewportSize()?.height ?? 0
    expect(list.y).toBeGreaterThanOrEqual(-0.5)
    expect(list.bottom).toBeLessThanOrEqual(height + 0.5)
    expect(list.height).toBeGreaterThan(100)
    if (side === 'below') {
      expect(list.y).toBeGreaterThanOrEqual(trigger.bottom - 0.5)
    } else {
      expect(list.bottom).toBeLessThanOrEqual(trigger.y + 0.5)
    }
  }).toPass({ timeout: 5000 })
}

async function expectOptionInList(page: Page, name: string) {
  await expect(async () => {
    const { list, item } = await geometry(page, name)
    // Scroll positions snap to pixels, so allow a fraction of one.
    expect(item?.y).toBeGreaterThan(list.y - 1)
    expect(item?.bottom).toBeLessThan(list.bottom + 1)
  }).toPass({ timeout: 5000 })
}

const scrollY = (page: Page) => page.evaluate(() => window.scrollY)

test.describe('GhostSelect long lists', () => {
  for (const [name, top, side] of [
    ['near the top', 60, 'below'],
    ['near the bottom', 600, 'above'],
  ] as const) {
    test(`a trigger ${name} opens a list that fits, on the selected option @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `top=${String(top)}`)
      const { trigger, option } = parts(page)
      await trigger.click()

      await expect(option('Option 40')).toBeFocused()
      await expectListInWindow(page, side)
      await expectOptionInList(page, 'Option 40')
      expect(await scrollY(page)).toBe(0)
    })
  }

  test('the selected option is in view in a list of 1,000', async ({
    page,
    playgroundUrl,
  }) => {
    // The enter transition scales the list while it scrolls, and the error
    // that would cause grows with the distance to the option.
    await openPage(page, playgroundUrl, 'count=1000&selected=900')
    const { trigger, option } = parts(page)
    await trigger.click()
    await expect(option('Option 900')).toBeFocused()
    await expectOptionInList(page, 'Option 900')
  })

  test('the list still fits after the window shrinks and grows while open', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'top=150')
    const { trigger, option } = parts(page)
    await trigger.click()
    await expect(option('Option 40')).toBeFocused()
    await expectListInWindow(page, 'below')

    await page.setViewportSize({ width: 1000, height: 420 })
    await expectListInWindow(page, 'below')
    await expectOptionInList(page, 'Option 40')
    await expect(option('Option 40')).toBeFocused()

    await page.setViewportSize({ width: 1000, height: 700 })
    await expectListInWindow(page, 'below')
    await expect
      .poll(async () => (await geometry(page)).list.height)
      .toBeGreaterThan(450)
    await expectOptionInList(page, 'Option 40')
  })

  test('the list moves back to the side where all of it fits', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'top=1200&count=14&selected=2')
    const { trigger, content, option } = parts(page)
    // The page scrolls in the same event that grows the window. In two steps
    // the list would first fit below, and flip from its full height.
    const pageTop = (await trigger.boundingBox())?.y ?? 0
    await page.evaluate((top) => {
      window.addEventListener('resize', () => {
        window.scrollTo(0, top - window.innerHeight * 0.7)
      })
    }, pageTop)
    // Capped above its trigger, then given room for the whole of it there. At
    // its capped height it would also fit below.
    await page.setViewportSize({ width: 1000, height: 300 })
    await expect
      .poll(async () => (await trigger.boundingBox())?.y)
      .toBeCloseTo(210, 0)
    await trigger.click()
    await expect(option('Option 2')).toBeFocused()
    await expectListInWindow(page, 'above')

    await page.setViewportSize({ width: 1000, height: 1000 })
    await expect(async () => {
      const { list, trigger: anchor } = await geometry(page)
      expect(anchor.y).toBeCloseTo(700, 0)
      expect(list.bottom).toBeLessThanOrEqual(anchor.y + 0.5)
      expect(
        await content.evaluate((node) => node.scrollHeight - node.clientHeight),
      ).toBe(0)
    }).toPass({ timeout: 3000 })
  })

  test('a resize leaves a list the user scrolled away where it is', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'top=150')
    const { trigger, content, option } = parts(page)
    await trigger.click()
    await expect(option('Option 40')).toBeFocused()
    await content.evaluate((node) => {
      node.scrollTop = 0
    })
    await page.setViewportSize({ width: 1000, height: 420 })
    await expectListInWindow(page, 'below')
    expect(await content.evaluate((node) => node.scrollTop)).toBe(0)
  })

  test('a resize keeps the place in a scroller inside the list', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'headless&nested&top=150')
    const { trigger, content, option } = parts(page)
    await trigger.click()
    await expect(option('Option 40')).toBeFocused()
    await expectOptionInList(page, 'Option 40')
    // Away from the focused option, which would otherwise be revealed again.
    const scroller = content.locator('.app-scroller')
    await scroller.evaluate((node) => {
      node.scrollTop = 60
    })
    const heightBefore = await scroller.evaluate((node) => node.clientHeight)
    await page.setViewportSize({ width: 1000, height: 420 })
    await expect
      .poll(() => scroller.evaluate((node) => node.clientHeight))
      .toBeLessThan(heightBefore)
    expect(await scroller.evaluate((node) => node.scrollTop)).toBe(60)
  })

  test('a multiple select opens on its first selected option and stays put on toggle', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'multiple&selected=38,45')
    const { trigger, content, option } = parts(page)
    await trigger.click()
    await expect(option('Option 38')).toBeFocused()
    await expectListInWindow(page, 'below')
    await expectOptionInList(page, 'Option 38')

    const before = await content.evaluate((node) => node.scrollTop)
    await option('Option 39').click()
    await expect(option('Option 39')).toHaveAttribute('aria-selected', 'true')
    expect(await content.evaluate((node) => node.scrollTop)).toBe(before)
    expect(await scrollY(page)).toBe(0)
  })

  test('arrow keys, Home, End and typeahead keep the focused option in view @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'selected=1')
    const { trigger, content, option } = parts(page)
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(option('Option 1')).toBeFocused()

    for (let index = 2; index <= 25; index++) {
      await page.keyboard.press('ArrowDown')
    }
    await expect(option('Option 25')).toBeFocused()
    await expectOptionInList(page, 'Option 25')

    await page.keyboard.press('End')
    await expect(option('Option 50')).toBeFocused()
    await expectOptionInList(page, 'Option 50')

    // End again after scrolling away: focus does not move, the list does.
    await content.evaluate((node) => {
      node.scrollTop = 0
    })
    await page.keyboard.press('End')
    await expectOptionInList(page, 'Option 50')

    await page.keyboard.press('Home')
    await expect(option('Option 1')).toBeFocused()
    await expectOptionInList(page, 'Option 1')

    await page.keyboard.type('33')
    await expect(option('Option 33')).toBeFocused()
    await expectOptionInList(page, 'Option 33')
    expect(await scrollY(page)).toBe(0)
  })

  test('a press on a half-clipped option selects that option', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'selected=1')
    const { trigger, content, option } = parts(page)
    await trigger.click()
    await expect(option('Option 1')).toBeFocused()
    await geometry(page)
    // Clip the upper half of option 5, then press on what still shows.
    const point = await content.evaluate((node) => {
      const target = node.querySelectorAll<HTMLElement>('[role="option"]')[4]
      if (!target) throw new Error('Missing option 5')
      const box = target.getBoundingClientRect()
      const list = node.getBoundingClientRect()
      node.scrollTop += box.top - list.top + box.height / 2
      return { x: list.left + list.width / 2, y: list.top + box.height / 4 }
    })
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await page.mouse.up()
    await expect(content).toBeHidden()
    await expect(trigger).toHaveText('5')
  })

  test('a list open at mount shows the selected option without taking focus', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'open')
    await expectListInWindow(page, 'below')
    await expectOptionInList(page, 'Option 40')
    await expect(page.locator('body')).toBeFocused()
  })

  test('the list lines up with the trigger start and is at least as wide', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'width=360&count=5&selected=2')
    await parts(page).trigger.click()
    await expect(parts(page).content).toHaveAttribute(
      'data-placement',
      'bottom-start',
    )
    let boxes = await geometry(page)
    expect(boxes.list.x).toBeCloseTo(boxes.trigger.x, 0)
    expect(boxes.list.width).toBeCloseTo(360, 0)

    // A trigger narrower than the options does not squeeze them.
    await openPage(page, playgroundUrl, 'width=60&count=5&selected=2')
    await parts(page).trigger.click()
    boxes = await geometry(page)
    expect(boxes.list.x).toBeCloseTo(boxes.trigger.x, 0)
    expect(boxes.list.width).toBeGreaterThan(boxes.trigger.width)
  })

  test('the start is the right edge in RTL', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'dir=rtl&width=60')
    const { trigger, option } = parts(page)
    await trigger.click()
    await expect(option('Option 40')).toBeFocused()
    const { list, trigger: anchor } = await geometry(page)
    expect(list.right).toBeCloseTo(anchor.right, 0)
    expect(list.width).toBeGreaterThan(anchor.width)
    await expectListInWindow(page, 'below')
    await expectOptionInList(page, 'Option 40')
  })

  test('an explicit placement wins over the themed default', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'placement=bottom&width=60&count=5')
    await parts(page).trigger.click()
    const { list, trigger } = await geometry(page)
    expect(list.x + list.width / 2).toBeCloseTo(
      trigger.x + trigger.width / 2,
      0,
    )
  })

  test('the size properties work in app CSS without a theme and go away on close', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, 'headless&width=240')
    const { trigger, content, option } = parts(page)
    const properties = () =>
      content.evaluate((node) =>
        ['--ghost-select-available-height', '--ghost-select-trigger-width'].map(
          (name) => node.style.getPropertyValue(name),
        ),
      )
    expect(await properties()).toEqual(['', ''])

    await trigger.click()
    await expect(option('Option 40')).toBeFocused()
    // 700px window, less the trigger and the space above it.
    const { list, trigger: anchor } = await geometry(page)
    const [height, width] = await properties()
    expect(parseFloat(height ?? '')).toBeCloseTo(700 - anchor.bottom, 0)
    expect(parseFloat(width ?? '')).toBeCloseTo(240, 0)
    expect(list.width).toBeCloseTo(240, 0)
    expect(list.height).toBeCloseTo(320, 0)
    await expectOptionInList(page, 'Option 40')

    await page.keyboard.press('Escape')
    await expect(content).toBeHidden()
    expect(await properties()).toEqual(['', ''])
  })
})
