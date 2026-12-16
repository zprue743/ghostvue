import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

function expectNoDiagnostics(page: Page): void {
  expect(diagnostics.get(page) ?? []).toEqual([])
}

/*
 * GhostDataTableViewport row virtualization
 * (docs/components/data-table-virtualization-spec.md) on the two registered
 * examples: `data-table/virtual-ledger` (10,000 rows, a selection checkbox in
 * every row) and `data-table/virtual-audit-log` (5,000 rows, a Retry button
 * only in every 40th row, with and without the `rowHasTabbable` hint).
 *
 * Focus assertions use `toBeFocused()` on the real control, and positions are
 * read from the DOM (`aria-rowindex`, `data-virtual-index`), never from
 * component state.
 */

/** Development diagnostics the page logged (`[ghostvue GHOST…]`). */
const diagnostics = new WeakMap<Page, string[]>()

async function openExample(page: Page, playgroundUrl: string, id: string) {
  const logged: string[] = []
  diagnostics.set(page, logged)
  page.on('console', (message) => {
    if (message.text().includes('[ghostvue GHOST')) logged.push(message.text())
  })
  await page.goto(
    `${playgroundUrl}/examples.html?id=${encodeURIComponent(`data-table/${id}`)}`,
  )
  const viewport = page.locator('[data-part="viewport"]')
  await expect(viewport).toBeVisible()
  // The first real window replaces the initial rows after mount.
  await expect(
    viewport.locator('tr[data-virtual-spacer]').first(),
  ).toBeAttached()
  return viewport
}

/** Data rows currently in the DOM (spacers and detail rows excluded). */
function dataRows(viewport: Locator): Locator {
  return viewport.locator('tbody tr[data-virtual-index]:not([data-detail-row])')
}

async function mountedIndices(viewport: Locator): Promise<number[]> {
  return dataRows(viewport).evaluateAll((rows) =>
    rows.map((row) => Number(row.getAttribute('data-virtual-index'))),
  )
}

/** Waits two animation frames in the viewport's page. */
async function scrollViewportFrames(viewport: Locator): Promise<void> {
  await viewport.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      }),
  )
}

async function scrollViewport(viewport: Locator, top: number): Promise<void> {
  await viewport.evaluate((element, offset) => {
    element.scrollTop = offset
  }, top)
  // One animation frame coalesces the scroll; wait for the window to follow.
  await scrollViewportFrames(viewport)
}

test.describe('GhostDataTableViewport @component:GhostDataTable', () => {
  test('mounts a bounded window of a 10,000-row ledger with native table semantics', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openExample(page, playgroundUrl, 'virtual-ledger')
    await expect(viewport).toHaveAttribute('role', 'region')
    await expect(viewport).toHaveAttribute('tabindex', '0')
    await expect(viewport).toHaveAttribute('aria-label', 'Ledger entries')

    const table = viewport.locator('table')
    await expect(table).toHaveAttribute('aria-rowcount', '10001')
    await expect(table.locator('thead tr')).toHaveAttribute(
      'aria-rowindex',
      '1',
    )
    await expect(
      page.getByRole('table', { name: 'Ledger entries' }),
    ).toBeVisible()

    const top = await mountedIndices(viewport)
    expect(top[0]).toBe(0)
    // 20rem viewport / 40px rows + overscan 5: far below 10,000.
    expect(top.length).toBeLessThanOrEqual(22)
    await expect(dataRows(viewport).first()).toHaveAttribute(
      'aria-rowindex',
      '2',
    )

    const scrollHeight = await viewport.evaluate(
      (element) => element.scrollHeight,
    )
    const clientHeight = await viewport.evaluate(
      (element) => element.clientHeight,
    )
    // The spacers carry the full height: header + 10,000 rows × 40px.
    expect(scrollHeight).toBeGreaterThanOrEqual(10_000 * 40)

    await scrollViewport(viewport, 200_000)
    const middle = await mountedIndices(viewport)
    expect(middle.length).toBeLessThanOrEqual(22)
    expect(middle[0]).toBeGreaterThan(4_900)
    expect(middle[middle.length - 1]).toBeLessThan(5_020)
    for (const index of middle) {
      await expect(
        viewport.locator(`tr[data-virtual-index="${String(index)}"]`),
      ).toHaveAttribute('aria-rowindex', String(index + 2))
    }
    await expect(page.getByTestId('ledger-range')).toContainText('of 10,000')

    // The true end is reachable: the last row mounts at the bottom.
    await scrollViewport(viewport, scrollHeight)
    const bottom = await mountedIndices(viewport)
    expect(bottom[bottom.length - 1]).toBe(9_999)
    expect(bottom.length).toBeLessThanOrEqual(22)
    expect(clientHeight).toBeGreaterThan(0)

    // Scroll-to-paint over 40 steps of 400px (informational, not a gate).
    const frameTimes = await viewport.evaluate(async (element) => {
      const times: number[] = []
      for (let step = 0; step < 40; step += 1) {
        const started = performance.now()
        element.scrollTop += 400
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              resolve()
            })
          })
        })
        times.push(performance.now() - started)
      }
      return times.sort((a, b) => a - b)
    })
    const p95 = frameTimes[Math.floor(frameTimes.length * 0.95)] ?? 0
    expect((await mountedIndices(viewport)).length).toBeLessThanOrEqual(22)

    // Recorded with the run: dataset size, mounted rows, scroll range.
    test.info().annotations.push({
      type: 'virtualization',
      description: `10,000 rows; mounted data rows at top/middle/bottom: ${String(top.length)}/${String(middle.length)}/${String(bottom.length)}; scrollHeight ${String(scrollHeight)}px; viewport ${String(clientHeight)}px; two-frame scroll step p95 ${p95.toFixed(1)}ms`,
    })

    // Spacers are hidden rows without positions.
    const spacer = viewport.locator('tr[data-virtual-spacer]').first()
    await expect(spacer).toHaveAttribute('aria-hidden', 'true')
    await expect(spacer).not.toHaveAttribute('aria-rowindex', /.*/)
    await expectNoAxeViolations(page)
    expectNoDiagnostics(page)
  })
})

function checkbox(page: Page, rowNumber: number): Locator {
  return page.getByRole('checkbox', {
    name: `Select entry-${String(rowNumber)}`,
    exact: true,
  })
}

function retry(page: Page, eventNumber: number): Locator {
  return page.getByRole('button', {
    name: `Retry event-${String(eventNumber)}`,
    exact: true,
  })
}

/** `aria-rowindex` of the row that holds the focused element. */
async function focusedRowIndex(page: Page): Promise<string | null> {
  return page.evaluate(
    () =>
      document.activeElement
        ?.closest('tr[aria-rowindex]')
        ?.getAttribute('aria-rowindex') ?? null,
  )
}

test.describe('GhostDataTableViewport keyboard @component:GhostDataTable', () => {
  test('Tab and Shift+Tab cross the window boundary in display order', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openExample(page, playgroundUrl, 'virtual-ledger')
    await checkbox(page, 1).focus()
    // Forward past the last mounted row: every press lands on the next row.
    for (let row = 2; row <= 40; row += 1) {
      await page.keyboard.press('Tab')
      await expect(checkbox(page, row)).toBeFocused()
      expect(await focusedRowIndex(page)).toBe(String(row + 1))
    }
    const afterForward = await mountedIndices(viewport)
    expect(afterForward).toContain(39)
    expect(afterForward.length).toBeLessThanOrEqual(23)
    // And back again.
    for (let row = 39; row >= 1; row -= 1) {
      await page.keyboard.press('Shift+Tab')
      await expect(checkbox(page, row)).toBeFocused()
    }
    // Before row 1 comes the last header control, then the viewport.
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByRole('button', { name: 'Amount' })).toBeFocused()
  })

  test('a focused row scrolled offscreen stays mounted, focused, and activatable', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openExample(page, playgroundUrl, 'virtual-ledger')
    await checkbox(page, 3).focus()
    await scrollViewport(viewport, 120_000)
    const mounted = await mountedIndices(viewport)
    expect(mounted).toContain(2)
    expect(mounted[1]).toBeGreaterThan(2_900)
    // The pinned row sits between spacers in display order.
    await expect(
      viewport.locator('tr[data-virtual-index="2"] + tr[data-virtual-spacer]'),
    ).toBeAttached()
    await expect(checkbox(page, 3)).toBeFocused()
    await page.keyboard.press('Space')
    await expect(checkbox(page, 3)).toBeChecked()
    await expect(page.getByTestId('ledger-range')).toContainText('1 selected')
    // The next stop is row 4, which was not mounted: Tab mounts and focuses it.
    await page.keyboard.press('Tab')
    await expect(checkbox(page, 4)).toBeFocused()
    await expect(checkbox(page, 4)).toBeInViewport()
    await page.keyboard.press('Shift+Tab')
    await expect(checkbox(page, 3)).toBeFocused()
  })

  test('forward and reverse entry follow display order at any scroll position', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openExample(page, playgroundUrl, 'virtual-ledger')
    await scrollViewport(viewport, 80_000)
    const search = page.getByRole('searchbox', {
      name: 'Search memo or account',
    })
    await search.focus()
    await page.keyboard.press('Tab')
    await expect(viewport).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('checkbox', { name: 'Select all matching entries' }),
    ).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Amount' })).toBeFocused()
    // Row 1 is far above the window: Tab mounts it and focuses its checkbox.
    await page.keyboard.press('Tab')
    await expect(checkbox(page, 1)).toBeFocused()
    await expect(checkbox(page, 1)).toBeInViewport()

    // Shift+Tab from the control after the table enters at the last row,
    // never a mounted row in the middle of the table.
    await scrollViewport(viewport, 40_000)
    const clear = page.getByRole('button', { name: 'Clear selection' })
    await clear.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(checkbox(page, 10_000)).toBeFocused()
    expect(await focusedRowIndex(page)).toBe('10001')
    await expect(
      viewport.locator('[data-part="focus-catcher"]'),
    ).toHaveAttribute('tabindex', '-1')
    // Tab out of the table skips the catcher and reaches the next control.
    await page.keyboard.press('Tab')
    await expect(clear).toBeFocused()
    await expect(
      viewport.locator('[data-part="focus-catcher"]'),
    ).toHaveAttribute('tabindex', '0')
  })

  test('a row revealed above the window lands below the sticky header', async ({
    page,
    playgroundUrl,
  }) => {
    // virtual-ledger uses the sticky-header recipe with
    // scroll-padding-block-start: 40px on the viewport.
    const viewport = await openExample(page, playgroundUrl, 'virtual-ledger')
    for (const offset of [200_000, 4_000]) {
      await scrollViewport(viewport, offset)
      await page.getByRole('button', { name: 'Amount' }).focus()
      await page.keyboard.press('Tab')
      await expect(checkbox(page, 1)).toBeFocused()
      const { rowTop, headerBottom, viewportBottom } = await viewport.evaluate(
        (element) => {
          const row = document.activeElement?.closest('tr')
          // The cells are sticky, not the <thead> box.
          const header = element.querySelector('thead th')
          return {
            rowTop: row?.getBoundingClientRect().top ?? Number.NaN,
            headerBottom: header?.getBoundingClientRect().bottom ?? Number.NaN,
            viewportBottom: element.getBoundingClientRect().bottom,
          }
        },
      )
      expect(rowTop).toBeGreaterThanOrEqual(headerBottom - 1)
      expect(rowTop).toBeLessThan(viewportBottom)
    }

    // Shift+Tab back to an unmounted row above also clears the header.
    await checkbox(page, 1).focus()
    for (let row = 2; row <= 30; row += 1) await page.keyboard.press('Tab')
    await expect(checkbox(page, 30)).toBeFocused()
    await scrollViewport(viewport, 300_000)
    await page.keyboard.press('Shift+Tab')
    await expect(checkbox(page, 29)).toBeFocused()
    const covered = await viewport.evaluate((element) => {
      const row = document.activeElement?.closest('tr')
      // The cells are sticky, not the <thead> box.
      const header = element.querySelector('thead th')
      if (!row || !header) return true
      return (
        row.getBoundingClientRect().top <
        header.getBoundingClientRect().bottom - 1
      )
    })
    expect(covered).toBe(false)
  })

  test('arrow, paging, Home, and End keys natively scroll the focused viewport, and End reaches the last row @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openExample(page, playgroundUrl, 'virtual-ledger')
    const top = () => viewport.evaluate((element) => element.scrollTop)
    const maxTop = await viewport.evaluate(
      (element) => element.scrollHeight - element.clientHeight,
    )
    await page
      .getByRole('searchbox', { name: 'Search memo or account' })
      .focus()
    await page.keyboard.press('Tab')
    await expect(viewport).toBeFocused()

    // None of these keys is intercepted: the browser scrolls the viewport
    // (possibly animated, so each step waits for the offset to settle) and
    // focus stays on it.
    const settled = async (): Promise<number> => {
      let previous = -1
      await expect
        .poll(async () => {
          await scrollViewportFrames(viewport)
          const current = await top()
          const stable = current === previous
          previous = current
          return stable
        })
        .toBe(true)
      return previous
    }
    for (const [key, direction] of [
      ['ArrowDown', 1],
      ['PageDown', 1],
      ['ArrowUp', -1],
      ['PageUp', -1],
    ] as const) {
      const before = await settled()
      await page.keyboard.press(key)
      if (direction > 0) await expect.poll(top, key).toBeGreaterThan(before)
      else await expect.poll(top, key).toBeLessThan(before)
      await expect(viewport, key).toBeFocused()
    }

    // End reaches the true end: the spacer holds the remaining height, and
    // the window follows to the last of the 10,000 rows. WebKit animates key
    // scrolls, and End pressed while PageUp is still animating stops short,
    // so wait for the offset to settle first.
    await settled()
    await page.keyboard.press('End')
    await expect.poll(top).toBeGreaterThanOrEqual(maxTop - 1)
    await expect(
      viewport.locator('tr[data-virtual-index="9999"]'),
    ).toBeVisible()
    await expect(
      viewport.locator('tr[data-virtual-index="9999"]'),
    ).toHaveAttribute('aria-rowindex', '10001')
    await expect(viewport).toBeFocused()

    await settled()
    await page.keyboard.press('Home')
    await expect.poll(top).toBe(0)
    await expect(viewport.locator('tr[data-virtual-index="0"]')).toBeVisible()
    await expect(viewport).toBeFocused()
    expectNoDiagnostics(page)
  })

  test('sorting and filtering reset the scroll offset without moving focus', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openExample(page, playgroundUrl, 'virtual-ledger')
    await scrollViewport(viewport, 100_000)
    const amount = page.getByRole('button', { name: 'Amount' })
    await amount.click()
    await expect(amount).toBeFocused()
    await expect
      .poll(() => viewport.evaluate((element) => element.scrollTop))
      .toBe(0)
    expect((await mountedIndices(viewport))[0]).toBe(0)

    await scrollViewport(viewport, 50_000)
    const search = page.getByRole('searchbox', {
      name: 'Search memo or account',
    })
    await search.fill('Payroll')
    await expect(search).toBeFocused()
    await expect
      .poll(() => viewport.evaluate((element) => element.scrollTop))
      .toBe(0)
    await expect(viewport.locator('table')).toHaveAttribute(
      'aria-rowcount',
      '2001',
    )
    await expect(page.getByTestId('ledger-range')).toContainText('of 2,000')
  })

  for (const hint of [true, false]) {
    test(`Tab reaches row actions across long unmounted runs (${hint ? 'with' : 'without'} rowHasTabbable)`, async ({
      page,
      playgroundUrl,
    }) => {
      const viewport = await openExample(
        page,
        playgroundUrl,
        'virtual-audit-log',
      )
      if (!hint) {
        await page
          .getByRole('checkbox', { name: 'Use the row action hint' })
          .uncheck()
      }
      // After the last header control, the next stop is event 40's action,
      // far below the mounted rows.
      const lastHeader = page.getByRole('button', { name: 'Action' })
      await lastHeader.focus()
      for (const event of [40, 80, 120, 160, 200]) {
        await page.keyboard.press('Tab')
        await expect(retry(page, event)).toBeFocused()
        await expect(retry(page, event)).toBeInViewport()
        expect(await focusedRowIndex(page)).toBe(String(event + 1))
      }
      expect((await mountedIndices(viewport)).length).toBeLessThanOrEqual(30)
      await page.keyboard.press('Enter')
      await expect(page.getByTestId('audit-retried')).toHaveText(
        'Retried event-200',
      )
      for (const event of [160, 120, 80, 40]) {
        await page.keyboard.press('Shift+Tab')
        await expect(retry(page, event)).toBeFocused()
      }
      // Before event 40 no row has an action: back to the header.
      await page.keyboard.press('Shift+Tab')
      await expect(lastHeader).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(retry(page, 40)).toBeFocused()
      await expectNoAxeViolations(page)
      expectNoDiagnostics(page)
    })
  }
})

/**
 * Block-start offsets of the mounted body rows and spacers inside the
 * scroll content, with their sizes, in DOM order.
 */
async function bodyLayout(
  viewport: Locator,
): Promise<{ top: number; height: number; spacer: boolean }[]> {
  return viewport.evaluate((element) => {
    const origin = element.getBoundingClientRect().top - element.scrollTop
    return [...element.querySelectorAll('tbody > tr')].map((row) => {
      const rect = row.getBoundingClientRect()
      return {
        top: rect.top - origin,
        height: rect.height,
        spacer: row.hasAttribute('data-virtual-spacer'),
      }
    })
  })
}

test.describe('GhostDataTableViewport measured rows @component:GhostDataTable', () => {
  test('measures wrapping rows, keeps rows contiguous, and anchors expansion', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openExample(
      page,
      playgroundUrl,
      'virtual-server-page',
    )
    const table = viewport.locator('table')
    await expect(table).toHaveAttribute('aria-rowcount', '1001')

    await scrollViewport(viewport, 20_000)
    await scrollViewport(viewport, 20_000)
    const layout = await bodyLayout(viewport)
    // Rows and spacers tile the body with no gaps or overlaps.
    for (let index = 1; index < layout.length; index += 1) {
      const previous = layout[index - 1]
      const current = layout[index]
      if (!previous || !current) continue
      expect(
        Math.abs(current.top - (previous.top + previous.height)),
      ).toBeLessThan(1)
    }
    const heights = new Set(
      layout.filter((row) => !row.spacer).map((row) => Math.round(row.height)),
    )
    // Notes wrap, so measured rows have more than one height.
    expect(heights.size).toBeGreaterThan(1)

    // Expanding a mounted row above the view keeps the first visible row
    // where it was (scroll anchoring); the detail row is measured on mount.
    const first = await viewport.evaluate((element) => {
      const top = element.getBoundingClientRect().top
      const row = [
        ...element.querySelectorAll('tbody tr[data-virtual-index]'),
      ].find((candidate) => candidate.getBoundingClientRect().bottom > top + 1)
      return row?.getAttribute('data-virtual-index') ?? ''
    })
    const firstRow = viewport.locator(
      `tr[data-virtual-index="${first}"]:not([data-detail-row])`,
    )
    const before = await firstRow.evaluate(
      (row) => row.getBoundingClientRect().top,
    )
    const above = Number(first) - 2
    const expand = viewport.locator(
      `tr[data-virtual-index="${String(above)}"] button`,
    )
    // A script click: focusing the button would scroll it into view.
    await expand.evaluate((button: HTMLElement) => {
      button.click()
    })
    await expect(
      viewport.locator(
        `tr[data-virtual-index="${String(above)}"][data-detail-row]`,
      ),
    ).toBeAttached()
    await expect(table).toHaveAttribute('aria-rowcount', '1002')
    await expect
      .poll(() => firstRow.evaluate((row) => row.getBoundingClientRect().top))
      .toBeCloseTo(before, 0)
    await expect(firstRow).toHaveAttribute(
      'aria-rowindex',
      String(Number(first) + 3),
    )

    // A new page starts at the top, positions stay relative to the page.
    await page.getByRole('button', { name: /page 2/i }).click()
    await expect
      .poll(() => viewport.evaluate((element) => element.scrollTop))
      .toBe(0)
    await expect(
      viewport.locator('tr[data-virtual-index="0"]').first(),
    ).toContainText('shp-1001')
    await expect(
      viewport.locator('tr[data-virtual-index="0"]').first(),
    ).toHaveAttribute('aria-rowindex', '2')
    await expectNoAxeViolations(page)
    expectNoDiagnostics(page)
  })
})

test.describe('GhostDataTablePreset virtualization @component:GhostDataTable', () => {
  test('restores the scroll offset through the preset ref after the list remounts', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openExample(
      page,
      playgroundUrl,
      'virtual-preset-invoices',
    )
    await expect(viewport).toHaveAttribute('aria-label', 'Invoices')
    await expect(viewport.locator('table')).toHaveAttribute(
      'aria-rowcount',
      '10001',
    )
    // Only the table scrolls: the search field stays outside the viewport.
    const search = page.getByRole('searchbox', { name: 'Search invoices' })
    await expect(search).toBeVisible()
    expect(
      await viewport.evaluate(
        (element, field) => element.contains(field),
        await search.elementHandle(),
      ),
    ).toBe(false)

    await scrollViewport(viewport, 5_000 * 40)
    const saved = await viewport.evaluate((element) => element.scrollTop)
    expect(saved).toBeGreaterThan(0)
    const firstMounted = (await mountedIndices(viewport))[0] ?? 0
    expect(firstMounted).toBeGreaterThan(4_900)

    const open = page.getByRole('button', { name: 'INV-05003' })
    await open.click()
    await expect(
      page.getByRole('heading', { name: 'Invoice INV-05003' }),
    ).toBeFocused()
    await expect(page.locator('[data-part="viewport"]')).toHaveCount(0)

    await page.getByRole('button', { name: 'Back to invoices' }).click()
    const restored = page.locator('[data-part="viewport"]')
    await expect
      .poll(() => restored.evaluate((element) => element.scrollTop))
      .toBe(saved)
    await expect(page.getByRole('button', { name: 'INV-05003' })).toBeFocused()
    // No row before the restored window is mounted.
    const indices = await mountedIndices(restored)
    expect(indices[0]).toBeGreaterThan(4_900)
    expect(indices.length).toBeLessThanOrEqual(22)
    await expect(
      restored.locator('tr[data-virtual-index="5002"]'),
    ).toHaveAttribute('aria-rowindex', '5004')

    // The search survives the round trip, so focus returns to the same row.
    await page
      .getByRole('searchbox', { name: 'Search invoices' })
      .fill('INV-07001')
    const filtered = page.getByRole('button', { name: 'INV-07001' })
    await expect(filtered).toBeVisible()
    await filtered.click()
    await page.getByRole('button', { name: 'Back to invoices' }).click()
    await expect(
      page.getByRole('searchbox', { name: 'Search invoices' }),
    ).toHaveValue('INV-07001')
    await expect(page.getByRole('button', { name: 'INV-07001' })).toBeFocused()

    await expectNoAxeViolations(page)
    expectNoDiagnostics(page)
  })
})
