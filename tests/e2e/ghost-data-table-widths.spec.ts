import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Column widths, pins and their handle (DataTable spec "Column widths and
 * pins", evidence table) on apps/playground/data-table-widths.html.
 */

interface WidthsFixture {
  log: string[]
  layout: () => { widths?: Record<string, number> }
  sorting: () => unknown[]
  pin: (id: string, side?: 'start' | 'end') => Promise<void>
  move: (id: string, index: number) => Promise<void>
  show: (id: string, visible: boolean) => Promise<void>
  disable: (value: boolean) => Promise<void>
}

declare global {
  interface Window {
    widthsFixture: WidthsFixture
  }
}

type Widths = Record<string, number>

async function open(page: Page, url: string, query = ''): Promise<void> {
  await page.goto(`${url}/data-table-widths.html?${query}`)
  await expect(page.getByRole('table', { name: 'Accounts' })).toBeVisible()
}

const handleOf = (page: Page, label: string): Locator =>
  page.getByRole('separator', { name: `Width of ${label}` })

/** The drawn width of every column, by column id. */
const readWidths = (page: Page): Promise<Widths> =>
  page
    .locator('thead th[data-column-id]')
    .evaluateAll((headers) =>
      Object.fromEntries(
        headers.map((header) => [
          header.getAttribute('data-column-id') ?? '',
          header.getBoundingClientRect().width,
        ]),
      ),
    )

const readLog = (page: Page, kind: 'widths' | 'end'): Promise<unknown[]> =>
  page.evaluate(
    (prefix) =>
      window.widthsFixture.log
        .filter((entry) => entry.startsWith(prefix))
        .map((entry): unknown => JSON.parse(entry.slice(prefix.length))),
    `${kind} `,
  )

const pin = (page: Page, id: string, side?: 'start' | 'end'): Promise<void> =>
  page.evaluate(([column, edge]) => window.widthsFixture.pin(column, edge), [
    id,
    side,
  ] as const)

/** Fails unless every column but `except` kept its width. */
function expectSameWidths(before: Widths, after: Widths, except: string): void {
  for (const [id, width] of Object.entries(before)) {
    if (id === except) continue
    expect(Math.abs((after[id] ?? 0) - width), id).toBeLessThan(0.6)
  }
}

/** Presses the handle and moves the pointer, without letting go. */
async function startDrag(
  page: Page,
  handle: Locator,
  distance: number,
): Promise<void> {
  await handle.scrollIntoViewIfNeeded()
  const box = await handle.boundingBox()
  if (!box) throw new Error('The handle is not drawn')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + distance / 2, y)
  await page.mouse.move(x + distance, y)
}

async function drag(
  page: Page,
  handle: Locator,
  distance: number,
): Promise<void> {
  await startDrag(page, handle, distance)
  await page.mouse.up()
}

test.describe('DataTable column widths @component:GhostDataTableColumnResizer', () => {
  for (const [name, query] of [
    ['themed preset', 'controls&filter'],
    ['themed table', 'table'],
    ['headless preset', 'headless&controls'],
    ['virtualized preset', 'virtual&sticky'],
  ] as const) {
    test(`a first drag on the ${name} moves no other column @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      const before = await readWidths(page)

      await drag(page, handleOf(page, 'Customer'), 40)

      const after = await readWidths(page)
      expectSameWidths(before, after, 'customer')
      expect(after['customer']).toBeCloseTo(
        (before['customer'] ?? 0) + 40,
        -0.5,
      )

      // One saved result, which holds the width of every column.
      const [end, ...more] = await readLog(page, 'end')
      expect(more).toEqual([])
      expect(end).toEqual({
        columnId: 'customer',
        width: Math.round(after['customer'] ?? 0),
      })
      const records = await readLog(page, 'widths')
      expect(Object.keys(records.at(-1) ?? {}).sort()).toEqual(
        Object.keys(before).sort(),
      )

      // Neither the drag nor its click sorts or selects text.
      expect(
        await page.evaluate(() => [
          window.widthsFixture.sorting().length,
          window.getSelection()?.toString(),
        ]),
      ).toEqual([0, ''])
    })
  }

  test('Enter and Space on a handle do nothing, and the sort button beside it still sorts @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'filter')
    const customer = page.getByRole('columnheader', { name: 'Customer' })
    await customer
      .getByRole('button', { name: 'Customer', exact: true })
      .focus()

    await page.keyboard.press('Tab')
    await expect(
      customer.getByRole('button', { name: 'Filter Customer' }),
    ).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(handleOf(page, 'Customer')).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await handleOf(page, 'Customer').click()
    await expect(customer).not.toHaveAttribute('aria-sort', /.+/)
    expect(await readLog(page, 'widths')).toEqual([])

    await customer
      .getByRole('button', { name: 'Customer', exact: true })
      .click()
    await expect(customer).toHaveAttribute('aria-sort', 'ascending')
  })

  for (const direction of ['ltr', 'rtl'] as const) {
    for (const side of [undefined, 'start', 'end'] as const) {
      test(`pointer and keys follow the handle in ${direction}, ${side ? `pinned to the ${side}` : 'not pinned'} @cross-browser`, async ({
        page,
        playgroundUrl,
      }) => {
        // So wide that the widest column can still be pinned.
        await page.setViewportSize({ width: 2400, height: 600 })
        await open(page, playgroundUrl, `wide&${direction}`)
        if (side) await pin(page, 'owner', side)
        const handle = handleOf(page, 'Owner')
        const width = async (): Promise<number> =>
          (await readWidths(page))['owner'] ?? 0
        // 1 when moving right makes the column wider.
        const sign = (direction === 'rtl') === (side === 'end') ? 1 : -1
        const wider = sign === 1 ? 'ArrowRight' : 'ArrowLeft'
        const narrower = sign === 1 ? 'ArrowLeft' : 'ArrowRight'

        // Widths from here on are whole pixels.
        await handle.focus()
        await page.keyboard.press(wider)
        const start = await width()

        await page.keyboard.press(wider)
        expect(await width()).toBeCloseTo(start + 16, 0)
        await page.keyboard.press(narrower)
        expect(await width()).toBeCloseTo(start, 0)

        await drag(page, handle, 30 * sign)
        expect(await width()).toBeCloseTo(start + 30, 0)
        await drag(page, handle, -30 * sign)
        expect(await width()).toBeCloseTo(start, 0)

        // The same narrowest width for the pointer and the keys.
        await drag(page, handle, (40 - start) * sign)
        expect(await width()).toBeCloseTo(48, 0)
        await page.keyboard.press(narrower)
        expect(await width()).toBeCloseTo(48, 0)
        await expect(handle).toHaveAttribute('aria-valuenow', '48')

        await page.keyboard.press('End')
        await expect(handle).toHaveAttribute('aria-valuenow', '1000')
        await expect(handle).toHaveAttribute('aria-valuetext', '1000 pixels')
        await page.keyboard.press(wider)
        expect(await width()).toBeCloseTo(1000, 0)
        await page.keyboard.press('Home')
        expect(await width()).toBeCloseTo(48, 0)
      })
    }
  }

  for (const query of ['', 'uncontrolled']) {
    test(`Escape during a drag leaves no trace${query ? ' without a widths prop' : ''} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      const handle = handleOf(page, 'Customer')
      const now = await handle.getAttribute('aria-valuenow')
      const before = await readWidths(page)

      await startDrag(page, handle, 60)
      await expect(handle).toHaveAttribute('data-dragging', '')
      await expect(handle).not.toHaveAttribute('aria-valuenow', now ?? '')
      await page.keyboard.press('Escape')

      await expect(handle).not.toHaveAttribute('data-dragging', /.*/)
      await expect(handle).toHaveAttribute('aria-valuenow', now ?? '')
      await page.mouse.move(400, 300)
      await page.mouse.up()
      expect(await readWidths(page)).toEqual(before)
      expect(await readLog(page, 'end')).toEqual([])
      expect((await readLog(page, 'widths')).at(-1)).toEqual({})
      expect(
        await page.evaluate(() => window.widthsFixture.layout().widths),
      ).toBeUndefined()
    })
  }

  for (const query of ['controls&filter', 'virtual&sticky', 'headless']) {
    test(`has no axe violations with widths and pins on ?${query}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 900, height: 600 })
      await open(page, playgroundUrl, query)
      await handleOf(page, 'Customer').focus()
      await page.keyboard.press('ArrowRight')
      await pin(page, 'balance', 'end')
      await expectNoAxeViolations(page)
    })
  }

  test('a disabled handle has no Tab stop and does not react', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await page.evaluate(() => window.widthsFixture.disable(true))
    const handle = handleOf(page, 'Customer')
    await expect(handle).toHaveAttribute('aria-disabled', 'true')
    await expect(handle).not.toHaveAttribute('tabindex', /.*/)
    await drag(page, handle, 40)
    expect(await readLog(page, 'widths')).toEqual([])
  })
})

/** Fails unless each pinned body cell lies exactly below its header. */
async function expectPinnedCellsAligned(page: Page): Promise<string[]> {
  const cells = await page.locator('thead th').evaluateAll((headers) =>
    headers.flatMap((header, index) => {
      const row = header
        .closest('table')
        ?.querySelector('tbody tr:not([aria-hidden])')
      const cell = row?.children[index]
      if (!(header instanceof HTMLElement) || !cell) return []
      const head = header.getBoundingClientRect()
      const body = cell.getBoundingClientRect()
      return [
        {
          id: header.dataset['columnId'] ?? 'control',
          pinned: header.dataset['pinned'],
          bodyPinned: cell.getAttribute('data-pinned') ?? undefined,
          left: head.left,
          right: head.right,
          shift: Math.max(
            Math.abs(head.left - body.left),
            Math.abs(head.right - body.right),
          ),
        },
      ]
    }),
  )
  for (const cell of cells) {
    expect(cell.shift, cell.id).toBeLessThan(0.6)
    expect(cell.bodyPinned, cell.id).toBe(cell.pinned)
  }
  // Neighbors at one edge touch: no gap and no overlap.
  for (const side of ['start', 'end']) {
    const group = cells
      .filter(({ pinned }) => pinned === side)
      .sort((a, b) => a.left - b.left)
    group.slice(1).forEach((cell, index) => {
      expect(
        Math.abs(cell.left - (group[index]?.right ?? 0)),
        cell.id,
      ).toBeLessThan(0.6)
    })
  }
  return cells.flatMap(({ id, pinned }) => (pinned ? [`${id} ${pinned}`] : []))
}

const scrollBox = '[data-part=scroll-container], [data-part=viewport]'

/** Scrolls the table sideways, away from the start of the text. */
const scrollSideways = (page: Page, distance: number): Promise<void> =>
  page
    .locator(scrollBox)
    .first()
    .evaluate((element, by) => {
      const isRtl = getComputedStyle(element).direction === 'rtl'
      element.scrollLeft = isRtl ? -by : by
    }, distance)

test.describe('DataTable pinned columns @component:GhostDataTablePreset', () => {
  test.use({ viewport: { width: 900, height: 600 } })

  for (const query of ['controls', 'controls&headless', 'virtual', 'rtl']) {
    test(`widths and pins stay with their column on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      const controls = query.startsWith('controls')
        ? ['control start', 'control start']
        : []
      await handleOf(page, 'Balance').focus()
      await page.keyboard.press(query === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
      const widths = await readWidths(page)

      await pin(page, 'id', 'start')
      await pin(page, 'region', 'start')
      await scrollSideways(page, 60)
      await expect
        .poll(() => expectPinnedCellsAligned(page))
        .toEqual([...controls, 'id start', 'region start'])

      await pin(page, 'region')
      await expect
        .poll(() => expectPinnedCellsAligned(page))
        .toEqual([...controls, 'id start'])
      await pin(page, 'region', 'end')
      await expect
        .poll(() => expectPinnedCellsAligned(page))
        .toEqual([...controls, 'id start', 'region end'])

      await page.evaluate(async () => {
        await window.widthsFixture.move('owner', 4)
        await window.widthsFixture.show('customer', false)
      })
      await expect
        .poll(() => expectPinnedCellsAligned(page))
        .toEqual([...controls, 'id start', 'region end'])
      const rest = { ...widths }
      delete rest['customer']
      expectSameWidths(rest, await readWidths(page), '')
    })
  }

  for (const query of ['', 'virtual', 'rtl', 'headless']) {
    test(`Tab and Shift+Tab never stop below a pinned column${query && ` on ?${query}`} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      // So wide that controls get partly covered. Chromium leaves those where
      // they are, even with scroll padding.
      await handleOf(page, 'Owner').focus()
      for (let index = 0; index < 10; index += 1) {
        await page.keyboard.press(query === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
      }
      await pin(page, 'customer', 'start')
      await pin(page, 'balance', 'end')
      await expect(page.locator('thead [data-pinned]')).toHaveCount(2)

      /** Pixels of the focused control below a pinned cell. */
      const covered = (): Promise<number> =>
        page.evaluate(() => {
          const target = document.activeElement
          const cell = target?.closest('td, th')
          if (!target || !cell || cell.hasAttribute('data-pinned')) return 0
          const box = target.getBoundingClientRect()
          const pins = cell.parentElement?.querySelectorAll('[data-pinned]')
          return Math.max(
            0,
            ...[...(pins ?? [])].map((pinned) => {
              const edge = pinned.getBoundingClientRect()
              return (
                Math.min(box.right, edge.right) - Math.max(box.left, edge.left)
              )
            }),
          )
        })

      for (const key of ['Tab', 'Shift+Tab']) {
        for (let index = 0; index < 14; index += 1) {
          await page.keyboard.press(key)
          // WebKit scrolls to the focused element after the key returns.
          await expect.poll(covered).toBeLessThan(1)
        }
      }
    })
  }

  test('pins switch off while they would cover more than half of the table @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await handleOf(page, 'Customer').focus()
    await page.keyboard.press('ArrowRight')
    await pin(page, 'customer', 'start')
    await pin(page, 'balance', 'end')
    const pinned = page.locator('thead [data-pinned]')
    await expect(pinned).toHaveCount(2)

    await page.setViewportSize({ width: 320, height: 600 })
    await expect(pinned).toHaveCount(0)

    // Every column can be scrolled fully into view.
    for (const header of await page.locator('thead th').all()) {
      await header.evaluate((element) => {
        element.scrollIntoView({ inline: 'nearest', block: 'nearest' })
      })
      await expect(header).toBeInViewport({ ratio: 0.99 })
    }

    await page.setViewportSize({ width: 900, height: 600 })
    await expect(pinned).toHaveCount(2)
  })
})
