import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * `virtualization` on the themed preset (DataTable spec "Row virtualization in
 * the themed preset"). The fixture is apps/playground/src/DataTableVirtual.vue:
 * 500 rows, 48px each in the fixed mode, with a sticky header, a selection
 * column, an expansion column and a button in every row.
 */

interface TableFixture {
  sortDescending: () => void
  filterStatus: (value: string) => void
  moveRow: (rowId: string, to: number) => Promise<void>
  scrollToRow: (
    rowId: string,
    options: { align: string; behavior: 'auto' | 'smooth' },
  ) => boolean
}

async function openTable(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<{ table: Locator; viewport: Locator; header: Locator }> {
  await page.goto(`${playgroundUrl}/data-table-virtual.html?${query}`)
  const table = page.getByRole('table', { name: 'Invoices' })
  await expect(table.getByRole('row').nth(3)).toBeVisible()
  return {
    table,
    viewport: page.getByRole('region', { name: 'Invoices' }),
    header: table.locator('thead tr'),
  }
}

async function top(locator: Locator): Promise<number> {
  return locator.evaluate((element) => element.getBoundingClientRect().top)
}

async function bottom(locator: Locator): Promise<number> {
  return locator.evaluate((element) => element.getBoundingClientRect().bottom)
}

function rowOf(control: Locator): Locator {
  return control.locator('xpath=ancestor::tr')
}

async function scrollPadding(viewport: Locator): Promise<number> {
  return viewport.evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).scrollPaddingBlockStart),
  )
}

async function height(locator: Locator): Promise<number> {
  return locator.evaluate((element) => element.getBoundingClientRect().height)
}

test.describe('themed virtual rows @component:GhostDataTablePreset', () => {
  test.use({ viewport: { width: 900, height: 700 } })

  for (const rows of ['fixed', 'measured']) {
    test(`returns to an offscreen row in ${rows} mode, below the sticky header`, async ({
      page,
      playgroundUrl,
    }) => {
      const { header } = await openTable(page, playgroundUrl, `rows=${rows}`)
      const control = page.getByRole('button', { name: 'Open INV-300' })
      await expect(control).toHaveCount(0)

      await page.getByRole('button', { name: 'Go to INV-300' }).click()
      await expect(control).toBeFocused()
      await expect(rowOf(control)).toBeInViewport()
      expect(await top(rowOf(control))).toBeGreaterThanOrEqual(
        (await bottom(header.locator('th').first())) - 1,
      )
    })
  }

  for (const align of ['start', 'center', 'end', 'nearest']) {
    test(`scrolls to a row between rows of very different heights (${align}) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const { header, viewport } = await openTable(
        page,
        playgroundUrl,
        'rows=measured&uneven',
      )
      const row = rowOf(page.getByRole('button', { name: 'Open INV-300' }))
      for (const behavior of ['auto', 'smooth'] as const) {
        await viewport.evaluate((element) => {
          element.scrollTop = 0
        })
        await expect(row).toHaveCount(0)
        await page.evaluate(
          (options) =>
            (
              window as unknown as { tableFixture: TableFixture }
            ).tableFixture.scrollToRow('INV-300', options),
          { align, behavior },
        )
        await expect(async () => {
          const above =
            (await top(row)) - (await bottom(header.locator('th').first()))
          const below = (await bottom(viewport)) - (await bottom(row))
          expect(above).toBeGreaterThanOrEqual(-1)
          expect(below).toBeGreaterThanOrEqual(-1)
          if (align === 'start') expect(above).toBeLessThanOrEqual(1)
          if (align === 'end') expect(below).toBeLessThanOrEqual(2)
          if (align === 'center') {
            expect(Math.abs(above - below)).toBeLessThanOrEqual(3)
          }
        }).toPass({ timeout: 5000 })
      }
    })
  }

  test('leaves the table where the user stops a smooth scroll', async ({
    page,
    playgroundUrl,
  }) => {
    const { viewport } = await openTable(
      page,
      playgroundUrl,
      'rows=measured&uneven',
    )
    await page.evaluate(() =>
      (
        window as unknown as { tableFixture: TableFixture }
      ).tableFixture.scrollToRow('INV-300', {
        align: 'start',
        behavior: 'smooth',
      }),
    )
    const stopped = await viewport.evaluate(async (element) => {
      element.scrollTop = 0
      await new Promise((resolve) => setTimeout(resolve, 500))
      return element.scrollTop
    })
    expect(stopped).toBe(0)
  })

  for (const rows of ['fixed', 'off']) {
    test(`keeps focus on a control whose row changes place (rows=${rows}) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const { viewport } = await openTable(page, playgroundUrl, `rows=${rows}`)
      const control = page.getByRole('button', { name: 'Open INV-005' })
      await control.focus()
      const move = (to: number) =>
        page.evaluate(
          (index) =>
            (
              window as unknown as { tableFixture: TableFixture }
            ).tableFixture.moveRow('INV-005', index),
          to,
        )
      for (const to of [1, 9, 0]) {
        await move(to)
        await expect(control).toBeFocused()
      }
      if (rows === 'off') return

      // Far outside the window, and passed by the window in both directions.
      await move(250)
      await expect(control).toBeFocused()
      for (const scrollTop of [24000, 0, 24000]) {
        await viewport.evaluate((element, value) => {
          element.scrollTop = value
        }, scrollTop)
        await expect(
          page.getByRole('button', {
            name: scrollTop ? 'Open INV-500' : 'Open INV-001',
          }),
        ).toBeVisible()
        await expect(control).toBeFocused()
      }
    })
  }

  test('without virtualization every row renders and scrollToRow reports false', async ({
    page,
    playgroundUrl,
  }) => {
    const { table } = await openTable(page, playgroundUrl, 'rows=off')
    await expect(table.locator('tbody tr')).toHaveCount(12)
    await expect(page.locator('[data-part="viewport"]')).toHaveCount(0)
    await page.getByRole('button', { name: 'Go to INV-300' }).click()
    await expect(page.getByRole('status')).toHaveText('false')
    await expect(table).toHaveCSS('table-layout', 'auto')
  })

  for (const size of ['md', 'sm']) {
    test(`makes every fixed row 48px tall in the ${size} size`, async ({
      page,
      playgroundUrl,
    }) => {
      const { table, header } = await openTable(
        page,
        playgroundUrl,
        `size=${size}`,
      )
      await table
        .getByRole('button', { name: 'Show details for INV-002' })
        .click()
      const heights = await table
        .locator('tbody tr[data-virtual-index]:not([data-detail-row])')
        .evaluateAll((found) =>
          found.map((row) => row.getBoundingClientRect().height),
        )
      expect(heights.length).toBeGreaterThan(5)
      expect(new Set(heights)).toEqual(new Set([48]))
      expect(await height(header)).toBe(48)
      // The detail row keeps its own height and wraps its text.
      const detail = table.locator('tbody tr[data-detail-row]')
      expect(await height(detail)).toBeGreaterThan(48)
      await expect(detail.locator('td')).toHaveCSS('white-space', 'normal')
    })
  }

  test('looks like the same table without virtualization', async ({
    page,
    playgroundUrl,
  }) => {
    const looks = async (query: string) => {
      const { table } = await openTable(page, playgroundUrl, query)
      const styles = (locator: Locator, names: readonly string[]) =>
        locator.evaluate((element, properties) => {
          const computed = getComputedStyle(element)
          return properties.map((name) => computed.getPropertyValue(name))
        }, names)
      const cell = [
        'background-color',
        'border-block-end',
        'color',
        'font',
        'padding-inline',
        'text-align',
      ]
      const invoice = table.locator('th[data-column-id="id"]')
      const selected = table.locator('tr[data-selected="true"] td').first()
      const plain = table.locator('tbody tr').nth(3).locator('td').nth(3)
      const result = {
        header: await styles(invoice, [...cell, 'position', 'box-shadow']),
        sort: await styles(invoice.getByRole('button'), [
          'appearance',
          'background-color',
          'border-radius',
          'color',
        ]),
        mark: await invoice
          .getByRole('button')
          .evaluate((button) => getComputedStyle(button, '::after').clipPath),
        selected: await styles(selected, [...cell, 'border-inline-start']),
        cell: await styles(plain, cell),
        expand: await styles(
          table.getByRole('button', { name: 'Show details for INV-003' }),
          ['appearance', 'block-size', 'border', 'inline-size'],
        ),
      }
      await plain.hover()
      return { ...result, hovered: await styles(plain, ['background-color']) }
    }
    for (const look of ['', '&size=sm&variant=card', '&disabled']) {
      expect(await looks(`rows=fixed${look}`)).toEqual(
        await looks(`rows=off${look}`),
      )
    }
  })

  test('keeps the sticky header in place and pads the scroll by its height', async ({
    page,
    playgroundUrl,
  }) => {
    const { header, viewport } = await openTable(
      page,
      playgroundUrl,
      'rows=measured&long',
    )
    // The long label wraps, so the header is taller than `rowHeight`.
    const headerHeight = await height(header)
    expect(headerHeight).toBeGreaterThan(48)
    expect(await scrollPadding(viewport)).toBeCloseTo(headerHeight, 1)

    const before = await top(header.locator('th').first())
    await viewport.evaluate((element) => {
      element.scrollTop = 2000
    })
    await expect(
      page.getByRole('button', { name: 'Open INV-001' }),
    ).toHaveCount(0)
    expect(await top(header.locator('th').first())).toBeCloseTo(before, 0)

    // A wider table unwraps the label, and the padding follows.
    await page.locator('.fixture').evaluate((element) => {
      element.style.inlineSize = '80rem'
    })
    await expect.poll(() => height(header)).toBeLessThan(headerHeight)
    const next = await height(header)
    await expect.poll(() => scrollPadding(viewport)).toBeCloseTo(next, 1)
  })

  test('cuts a long header label and keeps its sort mark visible', async ({
    page,
    playgroundUrl,
  }) => {
    const { table, header } = await openTable(page, playgroundUrl, 'long')
    const heading = table.locator('th[data-column-id="customer"]')
    const fits = await heading.evaluate((cell) => {
      const button = cell.querySelector('button')
      if (!button) throw new Error('No sort button')
      const label = document.createRange()
      label.selectNodeContents(button)
      // The mark follows the label. With the label's lines no wider than the
      // button less the mark, the mark has its whole width inside.
      const mark = Number.parseFloat(getComputedStyle(button, '::after').width)
      const lines = [...label.getClientRects()]
      return {
        lines: lines.length,
        mark,
        room:
          button.getBoundingClientRect().right -
          Math.max(...lines.map((line) => line.right)),
      }
    })
    expect(fits.lines).toBeGreaterThan(1)
    expect(fits.mark).toBeGreaterThan(8)
    expect(fits.room).toBeGreaterThanOrEqual(fits.mark)
    expect(await height(header)).toBe(48)
  })

  test('shows the whole focus ring of a control in a cell', async ({
    page,
    playgroundUrl,
  }) => {
    const { table, viewport } = await openTable(page, playgroundUrl)
    const control = table.getByRole('button', { name: 'Open INV-002' })
    const cell = control.locator('xpath=ancestor::td')
    await expect(cell).toHaveCSS('overflow', 'hidden')
    await table
      .getByRole('button', { name: 'Show details for INV-002' })
      .focus()
    await page.keyboard.press('Tab')
    await expect(control).toBeFocused()
    await expect(cell).toHaveCSS('overflow', 'visible')

    // The scroll region is a Tab stop too, with a ring inside its edge.
    await page.getByRole('searchbox', { name: 'Search' }).focus()
    await page.keyboard.press('Tab')
    await expect(viewport).toBeFocused()
    await expect(viewport).toHaveCSS('outline-style', 'solid')
    await expectNoAxeViolations(page)
  })

  test('keeps focus on the same row after a sort and a filter, or moves it to the region', async ({
    page,
    playgroundUrl,
  }) => {
    const { viewport } = await openTable(page, playgroundUrl)
    const call = (name: string, value?: string) =>
      page.evaluate(
        ([member, argument]) => {
          const { tableFixture } = window as unknown as {
            tableFixture: TableFixture
          }
          if (member === 'sortDescending') tableFixture.sortDescending()
          else tableFixture.filterStatus(argument ?? '')
        },
        [name, value] as const,
      )
    await page.getByRole('button', { name: 'Go to INV-300' }).click()
    const control = page.getByRole('button', { name: 'Open INV-300' })
    await expect(control).toBeFocused()

    await call('sortDescending')
    await expect(page.locator('th[data-column-id="id"]')).toHaveAttribute(
      'aria-sort',
      'descending',
    )
    await expect(control).toBeFocused()
    await call('filterStatus', 'Paid')
    await expect(control).toBeFocused()
    await call('filterStatus', 'Open')
    await expect(control).toHaveCount(0)
    await expect(viewport).toBeFocused()
  })

  test('a width set by data-column-id stays with its column', async ({
    page,
    playgroundUrl,
  }) => {
    const { table } = await openTable(page, playgroundUrl)
    const amount = table.locator('th[data-column-id="amount"]')
    const width = await amount.evaluate((cell) => cell.clientWidth)
    await page.getByRole('button', { name: 'Move columns' }).click()
    await expect(table.locator('th[data-column-id="customer"]')).toHaveCount(0)
    const order = await table
      .locator('th[data-column-id]')
      .evaluateAll((cells) =>
        cells.map((cell) => cell.getAttribute('data-column-id')),
      )
    expect(order).toEqual(['actions', 'amount', 'status', 'id'])
    expect(await amount.evaluate((cell) => cell.clientWidth)).toBe(width)
  })

  test('captures fixed rows with a focused control in forced colors @visual', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const { table } = await openTable(page, playgroundUrl, 'variant=card')
    const root = page.locator('.ghost-data-table[data-themed]')
    await table
      .getByRole('button', { name: 'Show details for INV-003' })
      .focus()
    await page.keyboard.press('Tab')
    await expect(
      table.getByRole('button', { name: 'Open INV-003' }),
    ).toBeFocused()
    await expect(root).toHaveScreenshot('data-table-virtual-focus.png')
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(root).toHaveScreenshot('data-table-virtual-forced-colors.png')
  })
})

test.describe('themed virtual invoices example @component:GhostDataTablePreset', () => {
  test('restores the scroll position, the selection and focus after going back', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/themed-virtual-invoices',
    )
    const viewport = preview.getByRole('region', { name: 'All invoices' })
    await viewport.evaluate((element) => {
      element.scrollTop = 48 * 2000 + 20
    })
    const row = preview.getByRole('row', { name: /INV-2004/ })
    await row.getByRole('checkbox').check()
    const invoice = row.getByRole('button', { name: 'INV-2004' })
    await invoice.focus()
    const offset = await viewport.evaluate((element) => element.scrollTop)
    await page.keyboard.press('Enter')
    await expect(
      preview.getByRole('heading', { name: 'Invoice INV-2004' }),
    ).toBeFocused()

    await preview.getByRole('button', { name: 'Back to invoices' }).click()
    await expect(invoice).toBeFocused()
    await expect(row.getByRole('checkbox')).toBeChecked()
    expect(await viewport.evaluate((element) => element.scrollTop)).toBe(offset)
    await expectNoAxeViolations(page)
  })
})

test.describe('themed virtual rows with a coarse pointer @component:GhostDataTablePreset', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('pads the scroll by a header made taller for touch', async ({
    page,
    playgroundUrl,
  }) => {
    const { table, header, viewport } = await openTable(page, playgroundUrl)
    const headerHeight = await height(header)
    expect(await scrollPadding(viewport)).toBeCloseTo(headerHeight, 1)
    expect(
      await height(table.locator('th[data-column-id="id"] button')),
    ).toBeGreaterThanOrEqual(44)
    await page.getByRole('button', { name: 'Go to INV-300' }).click()
    const control = page.getByRole('button', { name: 'Open INV-300' })
    await expect(control).toBeFocused()
    expect(await top(rowOf(control))).toBeGreaterThanOrEqual(
      (await bottom(header.locator('th').first())) - 1,
    )
  })
})
