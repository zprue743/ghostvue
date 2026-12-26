import type { Locator, Page } from '@playwright/test'

import { expect } from './playground'

/*
 * Label checks shared by the line and bar chart specs ("Text size" in
 * docs/components/line-chart-spec.md and bar-chart-spec.md).
 */

/** Doubles the root font size from the first paint, as a 200% browser text size does. */
export async function doubleTextSize(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const style = document.createElement('style')
    style.textContent = 'html { font-size: 200% !important }'
    const root = document.querySelector('html')
    if (root) root.append(style)
    else {
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.append(style)
      })
    }
  })
}

/**
 * Lists what does not fit in a chart: labels that overlap, axis labels and
 * titles that leave the plot, and a readout that covers something: it has its
 * band and the empty space between the plot and the part before it. A reference label
 * can be wider than a narrow plot, so only its overlaps count. Boxes may touch by a quarter
 * of the label size, which is line-box padding and not glyphs.
 */
async function textProblems(root: Locator): Promise<string[]> {
  return root.evaluate((element) => {
    const part = (name: string) => [
      ...element.querySelectorAll<SVGElement | HTMLElement>(
        `[data-part="${name}"]`,
      ),
    ]
    const labels = [
      ...part('tick'),
      ...part('axis-title'),
      ...part('value-label'),
      ...part('reference-label'),
      ...part('reference-band-label'),
      ...part('reference-point-label'),
    ].map((label) => ({
      isReference: label.dataset['part']?.startsWith('reference'),
      text: label.textContent.trim(),
      box: label.getBoundingClientRect(),
    }))
    const [tick] = part('tick')
    const [plot] = part('plot')
    if (!tick || !plot) return ['No labels']
    const slack = parseFloat(getComputedStyle(tick).fontSize) / 4
    const plotBox = plot.getBoundingClientRect()
    const outside = (box: DOMRect, area: DOMRect, room: number) =>
      box.left < area.left - room ||
      box.right > area.right + room ||
      box.top < area.top - room ||
      box.bottom > area.bottom + room
    const problems: string[] = []
    labels.forEach(({ text, box, isReference }, i) => {
      if (!isReference && outside(box, plotBox, slack))
        problems.push(`${text} leaves the plot`)
      for (const other of labels.slice(i + 1)) {
        if (
          Math.min(box.right, other.box.right) -
            Math.max(box.left, other.box.left) >
            slack &&
          Math.min(box.bottom, other.box.bottom) -
            Math.max(box.top, other.box.top) >
            slack
        ) {
          problems.push(`${text} overlaps ${other.text}`)
        }
      }
    })
    const [readout] = part('readout')
    const [band] = part('readout-band')
    if (!readout || !band) problems.push('No readout')
    else {
      const { left, right, top, bottom } = band.getBoundingClientRect()
      const above =
        plot.previousElementSibling?.getBoundingClientRect().bottom ?? top
      const free = Math.min(top, above)
      const room = new DOMRect(left, free, right - left, bottom - free)
      if (outside(readout.getBoundingClientRect(), room, 0.5))
        problems.push(`Readout "${readout.textContent.trim()}" leaves its band`)
    }
    return problems
  })
}

/** Checks the labels, and the readout of each point, of one chart. */
export async function expectChartTextFits(
  page: Page,
  root: Locator,
): Promise<void> {
  const grid = root.getByRole('grid')
  const points = await grid
    .getByRole('row')
    .first()
    .getByRole('gridcell')
    .count()
  await grid.locator('[tabindex="0"]').focus()
  const next =
    (await root.getAttribute('data-orientation')) === 'horizontal'
      ? 'ArrowDown'
      : 'ArrowRight'
  await page.keyboard.press('Control+Home')
  for (let point = 0; point < points; point++) {
    await expect.poll(() => textProblems(root)).toEqual([])
    await page.keyboard.press(next)
  }
}

/**
 * Compares a chart that has no recipe of its own inside the `empty` part of a
 * themed chart with the same chart outside it. The recipe must not reach it.
 */
export async function nestedChartStyleChanges(
  root: Locator,
): Promise<string[]> {
  return root.evaluate((element) => {
    const properties = [
      'color',
      'fill',
      'stroke',
      'opacity',
      'display',
      'position',
      'border-top',
      'border-top-left-radius',
      'background-color',
      'outline',
      'box-shadow',
      'cursor',
      'padding-top',
      'font-size',
      'font-weight',
      'text-decoration-line',
      'white-space',
    ]
    const copy = element.cloneNode(true)
    if (!(copy instanceof HTMLElement)) return ['No chart']
    for (const name of copy.getAttributeNames())
      if (name.startsWith('data-ghost-')) copy.removeAttribute(name)
    const read = (parent: Element) => {
      // Inherited values are the same in both places.
      const host = document.createElement('div')
      host.style.cssText =
        'all: initial; display: block; color: rgb(1, 2, 3); font-size: 16px'
      host.append(copy)
      parent.append(host)
      const styles = [...copy.querySelectorAll('[data-part]')].map((part) => {
        const style = getComputedStyle(part)
        return `${part.getAttribute('data-part') ?? ''}: ${properties
          .map((property) => `${property} ${style.getPropertyValue(property)}`)
          .join('; ')}`
      })
      host.remove()
      return styles
    }
    const empty = document.createElement('div')
    empty.dataset['part'] = 'empty'
    element.append(empty)
    const nested = read(empty)
    empty.remove()
    const outside = read(document.body)
    if (outside.length === 0) return ['No parts']
    return nested.filter((style, index) => style !== outside[index])
  })
}
