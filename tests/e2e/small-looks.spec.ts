import type { Locator } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Looks that only show in a layout or state the examples do not have: a PIN
 * field outside `GhostField`, menu rows inside a group, the start of a slider,
 * the breadcrumb's menu and the pointer over data table buttons.
 */

interface CellBox {
  width: number
  height: number
  /** The character is wider than the inside of its box. */
  spills: boolean
}

/** Moves the themed PIN field of an example into `html`, at its `[slot]`. */
async function placePin(preview: Locator, html: string): Promise<CellBox[]> {
  return preview
    .locator('.ghost-pin-input')
    .first()
    .evaluate((field, markup) => {
      const host = document.createElement('div')
      host.innerHTML = markup
      field.closest('[data-testid="ghost-example-preview"]')?.append(host)
      // The wrapper carries the theme scope, so it moves with the field.
      host.querySelector('[slot]')?.append(field.parentElement ?? field)
      return [...field.querySelectorAll('[data-part="cell"]')].map((cell) => {
        const range = document.createRange()
        range.selectNodeContents(cell)
        const box = cell.getBoundingClientRect()
        const text = range.getBoundingClientRect()
        return {
          width: box.width,
          height: box.height,
          spills: text.left < box.left || text.right > box.right,
        }
      })
    }, html)
}

const ROOMY = {
  'a block': '<div style="width: 400px" slot></div>',
  'a table cell': '<table><tbody><tr><td slot></td></tr></tbody></table>',
  'an inline flex row':
    '<div style="display: inline-flex"><span>Code</span><div slot></div></div>',
  'a grid': '<div style="display: grid; justify-content: start" slot></div>',
}

for (const [name, markup] of Object.entries(ROOMY)) {
  test(`PIN boxes are square in ${name}`, async ({ page, playgroundUrl }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'pin-input/sign-in-code',
    )
    const cells = await placePin(preview, markup)
    expect(cells).toHaveLength(6)
    for (const { width, height } of cells) {
      expect(height).toBeGreaterThan(30)
      expect(width).toBeCloseTo(height, 0)
    }
  })
}

test('PIN boxes shrink together and hold their digits', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/sign-in-code',
  )
  const input = preview.getByRole('textbox', { name: /^Sign-in code/ })
  await input.fill('888888')
  const cells = await placePin(preview, '<div style="width: 200px" slot></div>')
  expect(new Set(cells.map(({ width }) => Math.round(width))).size).toBe(1)
  expect(cells[0]?.height).toBeGreaterThan(30)
  expect(cells[0]?.width).toBeGreaterThan(20)
  expect(cells[0]?.width).toBeLessThan(cells[0]?.height ?? 0)
  expect(cells.filter(({ spills }) => spills)).toEqual([])
  const field = await preview.locator('.ghost-pin-input').boundingBox()
  expect(field?.width).toBeLessThanOrEqual(200)
})

test('twelve PIN boxes fit a phone', async ({ page, playgroundUrl }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/sign-in-code',
  )
  const field = preview.locator('.ghost-pin-input')
  await field.evaluate((element) => {
    const cell = element.querySelector('[data-part="cell"]')
    for (let index = 6; index < 12; index += 1) {
      if (cell) element.append(cell.cloneNode(true))
    }
  })
  await expect(field.locator('[data-part="cell"]')).toHaveCount(12)
  const fits = await field.evaluate((element) => {
    const last = element.lastElementChild?.getBoundingClientRect().right ?? 0
    return {
      inside: last <= element.getBoundingClientRect().right + 0.5,
      scrolls: document.documentElement.scrollWidth > window.innerWidth,
    }
  })
  expect(fits).toEqual({ inside: true, scrolls: false })
})

const NARROW = {
  'a table cell': '<table><tbody><tr><td slot></td></tr></tbody></table>',
  'a grid column':
    '<div style="display: grid; grid-template-columns: 1fr" slot></div>',
  'a flex row': '<div style="display: flex"><div slot></div></div>',
}

for (const [name, markup] of Object.entries(NARROW)) {
  test(`twelve PIN boxes do not widen ${name} on a phone`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'pin-input/sign-in-code',
    )
    await preview.locator('.ghost-pin-input').evaluate((element) => {
      const cell = element.querySelector('[data-part="cell"]')
      for (let index = 6; index < 12; index += 1) {
        if (cell) element.append(cell.cloneNode(true))
      }
    })
    const cells = await placePin(preview, markup)
    expect(cells).toHaveLength(12)
    expect(cells[0]?.height).toBeGreaterThan(30)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0)
  })
}

const MENUS = ['dropdown', 'context', 'menubar'] as const

for (const kind of MENUS) {
  test(`rows of a ${kind} menu are alike in a group and outside`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${playgroundUrl}/menu-marks.html?kind=${kind}`)
    const trigger = page.getByTestId('trigger')
    if (kind === 'context') await trigger.click({ button: 'right' })
    else {
      await trigger.focus()
      await page.keyboard.press('Enter')
    }
    const menu = page.getByTestId('menu')
    await expect(menu).toBeVisible()

    // A submenu trigger in a group, as in the context-menu example.
    await menu.evaluate((element) => {
      const group = element.querySelector(':scope > [role="group"]')
      const sub = element.querySelector(':scope > [data-part="sub-trigger"]')
      if (group && sub) group.append(sub.cloneNode(true))
    })

    const rows = await menu.evaluate((element) => {
      const boxes = [
        ...element.querySelectorAll(
          ':scope > [role^="menuitem"], :scope > [role="group"] > [role^="menuitem"]',
        ),
      ].map((row) => row.getBoundingClientRect())
      const gap = parseFloat(getComputedStyle(element).rowGap)
      const groupGaps = [
        ...element.querySelectorAll(':scope > [role="group"]'),
      ].flatMap((group) => {
        const children = [...group.children].map((child) =>
          child.getBoundingClientRect(),
        )
        return children
          .slice(1)
          .map((box, index) => box.top - (children[index]?.bottom ?? 0))
      })
      return { widths: boxes.map((box) => box.width), gap, groupGaps }
    })

    expect(rows.gap).toBeGreaterThan(0)
    expect(rows.groupGaps.length).toBeGreaterThan(0)
    for (const between of rows.groupGaps) {
      expect(between).toBeCloseTo(rows.gap, 0)
    }
    expect(new Set(rows.widths.map((width) => Math.round(width))).size).toBe(1)
  })
}

for (const example of [
  'slider/price-filter',
  'slider/vertical',
  'slider/value-bubble',
] as const) {
  test(`the filled part of ${example} is as round as its track`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, example)
    const radius = (element: Element) => getComputedStyle(element).borderRadius
    const track = preview.locator('.ghost-slider [data-part="track"]').first()
    const range = preview.locator('.ghost-slider [data-part="range"]').first()
    const round = await track.evaluate(radius)
    expect(parseFloat(round)).toBeGreaterThan(0)
    expect(await range.evaluate(radius)).toBe(round)
  })
}

for (const density of ['comfortable', 'compact', 'spacious'] as const) {
  test(`the breadcrumb menu has the rows of a dropdown menu (${density})`, async ({
    page,
    playgroundUrl,
  }) => {
    const host = { theme: 'default', density } as const
    // An entrance that scales would change the measured height.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const readRow = (row: Element) => ({
      height: row.getBoundingClientRect().height,
      size: getComputedStyle(row).fontSize,
    })

    let preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'breadcrumb/collapsed',
      host,
    )
    await preview.locator('.ghost-breadcrumb-ellipsis').click()
    const crumb = await page
      .locator('.ghost-breadcrumb-ellipsis-content > a')
      .first()
      .evaluate(readRow)

    preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'dropdown-menu/themed',
      host,
    )
    await preview.getByRole('button').first().click()
    const item = await page.getByRole('menuitem').first().evaluate(readRow)

    expect(crumb.size).toBe(item.size)
    expect(crumb.height).toBeCloseTo(item.height, 0)
  })
}

test('breadcrumb menu links keep their spaces and stay hidden', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'breadcrumb/collapsed',
  )
  await preview.locator('.ghost-breadcrumb-ellipsis').click()
  const links = page.locator('.ghost-breadcrumb-ellipsis-content > a')
  await links.first().evaluate((link) => {
    link.innerHTML = 'Release <code>v2</code> notes'
  })
  await expect(links.first()).toHaveText('Release v2 notes', {
    useInnerText: true,
  })
  await links.nth(1).evaluate((link) => {
    link.setAttribute('hidden', '')
  })
  await expect(links.nth(1)).toBeHidden()
})

test('data table sort and expand buttons show the hand', async ({
  page,
  playgroundUrl,
}) => {
  for (const [example, part] of [
    ['data-table/themed-invoices', 'sort-button'],
    ['data-table/themed-invoices', 'expand-button'],
  ] as const) {
    const preview = await waitForExamplePreview(page, playgroundUrl, example)
    const button = preview.locator(`[data-part="${part}"]`).first()
    await expect(button).toHaveCSS('cursor', 'pointer')
    await button.evaluate((element) => {
      element.setAttribute('disabled', '')
    })
    await expect(button).toHaveCSS('cursor', 'default')
  }
})
