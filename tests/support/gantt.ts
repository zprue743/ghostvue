import { expect, type Locator } from '@playwright/test'

/*
 * A GhostGantt has two sides in one scrolling view: the treegrid, and the
 * timeline with a lane for each row. These find the rest of a chart from its
 * treegrid, which is what a test gets by role and name.
 */

/** The element of the whole chart. */
export const ganttRoot = (treegrid: Locator): Locator =>
  treegrid.locator('xpath=ancestor-or-self::*[@data-ghost-gantt][1]')

/** What scrolls: both sides of the chart. */
export const ganttView = (treegrid: Locator): Locator =>
  treegrid.locator('xpath=ancestor-or-self::*[@data-part="view"][1]')

/** The width of each day is a share of its width. */
export const ganttPlot = (treegrid: Locator): Locator =>
  ganttView(treegrid).locator('[data-part="plot"]')

export const ganttRow = (treegrid: Locator, title: string): Locator =>
  treegrid.getByRole('row').filter({
    has: treegrid.page().getByRole('rowheader', { name: title, exact: true }),
  })

/** The lane beside a row: there are as many lanes before it as rows before the row. */
export function ganttLane(treegrid: Locator, title: string): Locator {
  const view = 'ancestor::*[@data-part="view"][1]'
  const row = `${view}//*[@data-part="row"][.//*[@role="rowheader"][normalize-space(.)="${title}"]]`
  return ganttView(treegrid).locator(
    `xpath=.//*[@data-part="lane"][count(preceding::*[@data-part="lane"]) = count(${row}/preceding::*[@data-part="row"])]`,
  )
}

/** The bar of a row, or another part of its lane. */
export const ganttBar = (
  treegrid: Locator,
  title: string,
  part = 'bar',
): Locator => ganttLane(treegrid, title).locator(`[data-part="${part}"]`)

/**
 * Waits for the end of a zoom: a day is as wide as it will be, and the labels of the
 * old units are gone. Also after another time scale, which ends at a width from CSS.
 */
export async function ganttSettled(treegrid: Locator): Promise<void> {
  const header = ganttView(treegrid).locator('[data-part="header"]')
  await expect(async () => {
    const before = await ganttPlot(treegrid).boundingBox()
    await treegrid.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        }),
    )
    const after = await ganttPlot(treegrid).boundingBox()
    expect(after?.width).toBe(before?.width)
    await expect(header.locator('[data-gantt-fade]')).toHaveCount(0)
  }).toPass()
}
