import { describe, expect, it } from 'vitest'

import {
  XRAY_LABEL_HEIGHT_PX,
  labelRect,
  partLabel,
  partScope,
  placeLabels,
} from '../../apps/docs/.vitepress/theme/demo-xray'

function element(html: string): Element {
  const host = document.createElement('div')
  host.innerHTML = html
  const first = host.firstElementChild
  if (!first) throw new Error('fixture has no element')
  return first
}

describe('X-ray part labels', () => {
  it('prefers the empty component marker over valued state attributes', () => {
    const trigger = element(
      '<button data-ghost-tabs-value="a" data-part="trigger" data-ghost-tabs=""></button>',
    )
    expect(partScope(trigger)).toBe('tabs')
    expect(partLabel(trigger)).toBe('tabs · trigger')
  })

  it('falls back to the recipe class, dropping a trailing part suffix', () => {
    expect(
      partLabel(element('<button class="ghost-button" data-part="root">')),
    ).toBe('button · root')
    expect(
      partLabel(
        element(
          '<div class="ghost-data-table-header extra" data-part="header"></div>',
        ),
      ),
    ).toBe('data-table · header')
    // BEM elements and shared scope classes name no component.
    expect(
      partLabel(
        element(
          '<ul class="ghost-pagination__list ghost-themed-scope" data-part="list"></ul>',
        ),
      ),
    ).toBe('list')
  })

  it('keeps a class whose whole name is the part', () => {
    expect(
      partLabel(
        element('<div class="ghost-toolbar" data-part="toolbar"></div>'),
      ),
    ).toBe('toolbar · toolbar')
  })

  it('shows the bare part name in headless markup', () => {
    expect(partLabel(element('<div data-part="content"></div>'))).toBe(
      'content',
    )
  })
})

describe('X-ray label placement', () => {
  const box = (x: number, y: number, label: string) => ({
    x,
    y,
    width: 200,
    height: 40,
    label,
    focused: false,
  })

  it('sizes the predicted label from its text', () => {
    const short = labelRect(box(0, 0, 'a'), 'a')
    const long = labelRect(box(0, 0, 'a'), 'tabs · trigger')
    expect(short.height).toBe(XRAY_LABEL_HEIGHT_PX)
    expect(long.width).toBeGreaterThan(short.width)
  })

  it('keeps the first label at a shared corner and drops later overlaps', () => {
    const placed = placeLabels([
      box(0, 0, 'data-table · root'),
      box(0, 0, 'table · root'),
      box(0, 60, 'table · row'),
      box(4, 62, 'table · cell'),
    ])
    expect(placed.map((part) => part.showLabel)).toEqual([
      true,
      false,
      true,
      false,
    ])
    // Dropped labels still keep their outline geometry.
    expect(placed[1]).toMatchObject({ x: 0, y: 0, width: 200, height: 40 })
  })

  it('labels side-by-side parts that do not collide', () => {
    const placed = placeLabels([box(0, 0, 'cell'), box(120, 0, 'cell')])
    expect(placed.every((part) => part.showLabel)).toBe(true)
  })
})
