import { afterEach, describe, expect, it } from 'vitest'

import { isRevealedInContainer, revealInContainer } from './reveal-in-container'

const ROW = 20

afterEach(() => {
  document.body.innerHTML = ''
})

/**
 * jsdom has no layout, so the boxes are computed from `scrollTop` the way a
 * browser would paint them: a 100px tall scroller of 20px rows, `border` wide
 * edges, and the whole surface painted at `scale`. `fraction` is the part of a
 * pixel that `offsetHeight` and `clientHeight` round away.
 */
function list({ scale = 1, border = 0, fraction = 0 } = {}) {
  const page = document.createElement('div')
  const container = document.createElement('div')
  const listbox = document.createElement('div')
  page.append(container)
  container.append(listbox)
  document.body.append(page)

  const top = 200
  const define = (element: HTMLElement, values: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(values)) {
      Object.defineProperty(element, name, { configurable: true, value })
    }
  }
  define(container, {
    clientHeight: 100,
    clientTop: border,
    offsetHeight: 100 + 2 * border,
    scrollHeight: 50 * ROW,
    getBoundingClientRect: () =>
      new DOMRect(0, top, 100, (100 + 2 * border + fraction) * scale),
  })
  // Taller than the page's own box, so a careless walk would scroll the page.
  define(page, { clientHeight: 300, scrollHeight: 2000 })

  const rows = Array.from({ length: 50 }, (_, index) => {
    const row = document.createElement('div')
    define(row, {
      getBoundingClientRect: () =>
        new DOMRect(
          0,
          top + (border + index * ROW - container.scrollTop) * scale,
          100,
          ROW * scale,
        ),
    })
    listbox.append(row)
    return row
  })
  const row = (index: number): HTMLElement => {
    const element = rows[index]
    if (!element) throw new Error(`Missing row ${String(index)}`)
    return element
  }
  return { page, container, row }
}

describe('revealInContainer', () => {
  it('centers a clipped item and leaves the page alone', () => {
    const { page, container, row } = list()
    expect(isRevealedInContainer(row(30), container)).toBe(false)
    revealInContainer(row(30), container, 'center')
    expect(container.scrollTop).toBe(30 * ROW - (100 - ROW) / 2)
    expect(isRevealedInContainer(row(30), container)).toBe(true)
    expect(page.scrollTop).toBe(0)
  })

  it('does not move a list that already shows the item', () => {
    const { container, row } = list()
    container.scrollTop = 40
    revealInContainer(row(4), container, 'center')
    revealInContainer(row(4), container, 'nearest')
    expect(container.scrollTop).toBe(40)
  })

  it('moves the least it can with nearest, in both directions', () => {
    const { container, row } = list()
    revealInContainer(row(5), container, 'nearest')
    expect(container.scrollTop).toBe(6 * ROW - 100)
    revealInContainer(row(0), container, 'nearest')
    expect(container.scrollTop).toBe(0)
  })

  it('does not take a rounded height for a scale', () => {
    const { container, row } = list({ fraction: 0.4 })
    revealInContainer(row(49), container, 'nearest')
    expect(container.scrollTop).toBe(50 * ROW - 100)
  })

  it('treats a fraction of a pixel as shown and scrolls whole pixels past it', () => {
    const { container, row } = list()
    container.scrollTop = 0.5
    revealInContainer(row(0), container, 'nearest')
    expect(container.scrollTop).toBe(0.5)
    revealInContainer(row(5), container, 'nearest')
    expect(container.scrollTop).toBe(20.5)
    expect(isRevealedInContainer(row(5), container)).toBe(true)
  })

  it('counts the border and undoes an enter transition scale', () => {
    const { container, row } = list({ scale: 0.5, border: 4 })
    revealInContainer(row(40), container, 'center')
    expect(container.scrollTop).toBeCloseTo(40 * ROW - (100 - ROW) / 2)
  })

  it('undoes the last steps of a scale, which rounding would hide', () => {
    // Painted 99.9px tall: less than a pixel short of `offsetHeight`.
    const { container, row } = list({ scale: 0.995, fraction: 0.4 })
    container.style.boxSizing = 'border-box'
    container.style.height = '100.4px'
    revealInContainer(row(40), container, 'nearest')
    expect(container.scrollTop).toBe(41 * ROW - 100)
  })

  it('does not take the border of a content box for a scale', () => {
    // 99.4px of content and a 1px border: 100.4px painted, 100 rounded.
    const { container, row } = list({ fraction: 0.4 })
    container.style.boxSizing = 'content-box'
    container.style.height = '99.4px'
    revealInContainer(row(40), container, 'nearest')
    expect(container.scrollTop).toBe(41 * ROW - 100)
  })

  it('leaves a box without a height alone, as in the unit tests of an app', () => {
    // Plain jsdom: nothing has a layout.
    const container = document.createElement('div')
    const item = document.createElement('div')
    container.append(item)
    document.body.append(container)
    revealInContainer(item, container, 'nearest')
    revealInContainer(item, container, 'center')
    expect(container.scrollTop).toBe(0)
  })

  it('leaves the scroll padding of the list free around the item', () => {
    const { container, row } = list()
    container.style.setProperty('scroll-padding-block-start', '4px')
    revealInContainer(row(5), container, 'nearest')
    expect(container.scrollTop).toBe(6 * ROW - 100 + 4)
    revealInContainer(row(1), container, 'nearest')
    expect(container.scrollTop).toBe(ROW - 4)
  })
})
