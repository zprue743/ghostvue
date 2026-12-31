import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * One row in a narrow container. See docs/components/pagination-spec.md,
 * "Quieter pages and one phone row".
 */
const examples = [
  'pagination/themed',
  'pagination/controlled',
  'pagination/ellipsis',
  'pagination/page-size',
  'data-table/themed-invoices',
  'data-table/csv-export',
] as const

const five = [
  'First page',
  'Previous page',
  'Page 15',
  'Next page',
  'Last page',
]

function controls(pager: Locator): Locator {
  return pager.locator('a, button').filter({ visible: true })
}

async function names(pager: Locator): Promise<(string | null)[]> {
  return controls(pager).evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('aria-label')),
  )
}

/** The number of rows, and the smallest side of the controls. */
async function rows(
  pager: Locator,
): Promise<{ rows: number; smallest: number }> {
  return controls(pager).evaluateAll((nodes) => {
    const boxes = nodes.map((node) => node.getBoundingClientRect())
    return {
      rows: new Set(boxes.map((box) => Math.round(box.top))).size,
      smallest: Math.min(...boxes.flatMap((box) => [box.width, box.height])),
    }
  })
}

async function gotoRow(page: Page, url: string, width: number): Promise<void> {
  await page.goto(`${url}/pagination-row.html`)
  await setWidth(page, width)
}

async function setWidth(page: Page, width: number): Promise<void> {
  await page.getByTestId('box').evaluate((box, value) => {
    box.style.width = `${String(value)}px`
  }, width)
}

test.describe('themed pagination in one row @component:GhostPagination', () => {
  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true, isMobile: true })

    for (const width of [320, 375]) {
      test(`the themed examples show one row at ${String(width)}px`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 800 })
        for (const id of examples) {
          const preview = await waitForExamplePreview(page, playgroundUrl, id, {
            theme: 'default',
          })
          // Without the canvas of this page, as in an app: it takes 100px.
          await preview.evaluate((canvas) => {
            for (const node of [canvas, ...canvas.querySelectorAll('div')]) {
              if (
                (node.getAttribute('class') ?? '').includes('examples-host')
              ) {
                node.setAttribute('style', 'padding: 0; border: 0')
              }
            }
          })
          const pager = preview.locator('.ghost-pagination')
          await expect(pager.locator('[aria-current]')).toBeVisible()
          await expect(async () => {
            const result = await rows(pager)
            expect(result.rows, id).toBe(1)
            expect(result.smallest, id).toBeGreaterThanOrEqual(44)
          }).toPass({ timeout: 5000 })
        }
      })
    }
  })

  test('the width of the container decides which pages show @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoRow(page, playgroundUrl, 600)
    const pager = page.getByRole('navigation', { name: 'md' })
    const all = [
      'First page',
      'Previous page',
      'Page 1',
      'Page 14',
      'Page 15',
      'Page 16',
      'Page 40',
      'Next page',
      'Last page',
    ]
    await expect.poll(() => names(pager)).toEqual(all)

    await setWidth(page, 230)
    for (const name of ['sm', 'md', 'lg', 'links', 'icons']) {
      const narrow = page.getByRole('navigation', { name })
      await expect.poll(() => names(narrow), name).toEqual(five)
      expect((await rows(narrow)).rows, name).toBe(1)
    }
    await expect
      .poll(() =>
        names(page.getByRole('navigation', { name: 'without edges' })),
      )
      .toEqual(['Previous page', 'Page 1', 'Page 15', 'Page 40', 'Next page'])
    await expect(pager.locator('[data-part="ellipsis"]').first()).toBeHidden()

    // They come back with the room.
    await setWidth(page, 600)
    await expect.poll(() => names(pager)).toEqual(all)
  })

  test('hidden pages are not in the Tab order or the accessibility tree', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoRow(page, playgroundUrl, 230)
    const pager = page.getByRole('navigation', { name: 'md' })
    await expect.poll(() => names(pager)).toEqual(five)

    await controls(pager).first().focus()
    for (const name of five.slice(1)) {
      await page.keyboard.press('Tab')
      await expect(pager.getByRole('button', { name })).toBeFocused()
    }
    await expect(pager).toMatchAriaSnapshot(`
      - navigation "md":
        - list:
          - /children: equal
          - listitem:
            - button "First page"
          - listitem:
            - button "Previous page"
          - listitem:
            - button "Page 15"
          - listitem:
            - button "Next page"
          - listitem:
            - button "Last page"
    `)
  })

  test('a focused page keeps focus when the container gets narrow @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoRow(page, playgroundUrl, 600)
    const pager = page.getByRole('navigation', { name: 'md' })
    const focused = pager.getByRole('button', { name: 'Page 16' })
    await focused.focus()
    await setWidth(page, 230)
    await expect(pager.getByRole('button', { name: 'Page 40' })).toBeHidden()
    await expect(focused).toBeFocused()
    await expect(focused).toBeVisible()

    // It makes room as soon as focus is somewhere else.
    await page.keyboard.press('Shift+Tab')
    await expect.poll(() => names(pager)).toEqual(five)
  })

  test('a page that makes room does not move the pressed control away', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoRow(page, playgroundUrl, 600)
    const pager = page.getByRole('navigation', { name: 'md' })
    await pager.getByRole('button', { name: 'Page 16' }).focus()
    await setWidth(page, 240)
    await expect(pager.getByRole('button', { name: 'Page 40' })).toBeHidden()
    // Not `click()`, which waits until the control stands still.
    const next = await pager
      .getByRole('button', { name: 'Next page' })
      .boundingBox()
    if (!next) throw new Error('missing control')
    await page.mouse.move(next.x + next.width / 2, next.y + next.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(100)
    await page.mouse.up()
    await expect
      .poll(() => names(pager))
      .toEqual(five.map((name) => name.replace('15', '16')))
  })

  test('the pages come back in a box that fits its content @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoRow(page, playgroundUrl, 600)
    const centered = page.getByRole('navigation', { name: 'centered' })
    const footer = page.getByRole('navigation', { name: 'footer' })
    await expect.poll(async () => (await names(centered)).length).toBe(9)
    await setWidth(page, 230)
    await expect.poll(() => names(centered)).toEqual(five)
    await setWidth(page, 600)
    await expect.poll(async () => (await names(centered)).length).toBe(9)

    // Other content in the row gives the room back.
    const beside = page.getByTestId('beside')
    await beside.evaluate((node) => {
      node.style.flex = '0 0 350px'
    })
    await expect.poll(() => names(footer)).toEqual(five)
    await beside.evaluate((node) => {
      node.style.flex = ''
    })
    await expect.poll(async () => (await names(footer)).length).toBe(9)
  })

  test('the pages beside other content in a flex row do not disappear', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoRow(page, playgroundUrl, 330)
    const pager = page.getByRole('navigation', { name: 'footer' })
    await expect.poll(() => names(pager)).toEqual(five)
    expect((await rows(pager)).rows).toBe(1)

    for (const id of [
      'data-table/themed-invoices',
      'data-table/csv-export',
    ] as const) {
      const preview = await waitForExamplePreview(page, playgroundUrl, id, {
        theme: 'default',
      })
      const footer = preview.locator('.ghost-pagination')
      for (const name of ['Page 1', 'Page 2']) {
        await expect(
          footer.getByRole('button', { name, exact: true }),
        ).toBeVisible()
      }
    }
  })

  test('only the current page is filled, until hover', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoRow(page, playgroundUrl, 600)
    const pager = page.getByRole('navigation', { name: 'md' })
    const other = pager.getByRole('button', { name: 'Page 16' })
    const clear = 'rgba(0, 0, 0, 0)'
    await expect(other).toHaveCSS('background-color', clear)
    await expect(other).toHaveCSS('border-top-color', clear)
    await expect(pager.getByRole('button', { name: 'Page 15' })).not.toHaveCSS(
      'background-color',
      clear,
    )
    await other.hover()
    await expect(other).not.toHaveCSS('background-color', clear)
  })

  test('marks point the right way and give way to slots', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoRow(page, playgroundUrl, 600)
    const pager = page.getByRole('navigation', { name: 'md' })
    const turn = (part: string) =>
      pager
        .locator(`[data-part="${part}"] > .ghost-pagination__mark`)
        .evaluate((mark) => getComputedStyle(mark).rotate)
    expect(await turn('previous')).toBe('90deg')
    expect(await turn('last')).toBe('-90deg')
    // The mark takes no room of its own.
    const width = (name: string) =>
      pager
        .getByRole('button', { name, exact: true })
        .evaluate((button) => button.getBoundingClientRect().width)
    expect(await width('Next page')).toBeCloseTo(await width('Page 1'), 0)

    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    expect(await turn('previous')).toBe('-90deg')
    expect(await turn('last')).toBe('90deg')

    const icons = page.getByRole('navigation', { name: 'icons' })
    await expect(icons.locator('.ghost-pagination__mark')).toHaveCount(0)
    await expect(icons.locator('[data-part="first"]')).toHaveText('A')
    await expect(icons.locator('[data-part="last"]')).toHaveText('D')
  })

  test('marks show in forced colors', async ({ page, playgroundUrl }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await gotoRow(page, playgroundUrl, 600)
    const colors = await page.evaluate(() => {
      const read = (selector: string): string => {
        const mark = document.querySelector(selector)
        return mark ? getComputedStyle(mark).backgroundColor : 'none'
      }
      const probe = document.createElement('i')
      document.body.append(probe)
      const system = (name: string): string => {
        probe.style.cssText = `forced-color-adjust:none;color:${name}`
        return getComputedStyle(probe).color
      }
      return {
        button: read('[aria-label="md"] .ghost-pagination__mark'),
        buttonText: system('ButtonText'),
        link: read('[aria-label="links"] .ghost-pagination__mark'),
        linkText: system('LinkText'),
      }
    })
    expect(colors.button).toBe(colors.buttonText)
    expect(colors.link).toBe(colors.linkText)
  })
})
