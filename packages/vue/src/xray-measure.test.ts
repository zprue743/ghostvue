import { describe, expect, it } from 'vitest'

import {
  XRAY_LABEL_HEIGHT_PX,
  clipToAncestors,
  labelRect,
  partComponents,
  partLabel,
  partScope,
  placeLabels,
} from './xray-measure'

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

describe('X-ray part owners', () => {
  it('stops at a parent that has no vnode tree', () => {
    // A Vapor component in Vue 3.6 has none, and the instance type of Vue 3.5
    // doesn't know that. Vue sets the field on elements in development.
    const part = element('<span data-part="root"></span>')
    const inner = {
      uid: 2,
      parent: { uid: 1, parent: null },
      subTree: { el: part },
    }
    Object.assign(part, { __vueParentComponent: inner })
    expect([...partComponents(part)]).toEqual([inner])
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

describe('X-ray clipping', () => {
  const rect = (x: number, y: number, width: number, height: number) => ({
    x,
    y,
    width,
    height,
  })

  /**
   * jsdom has no layout, so each fixture element gets a fixed box, padding
   * box and computed style.
   */
  function layout(
    element: HTMLElement,
    box: { x: number; y: number; width: number; height: number },
    style: Partial<
      Pick<CSSStyleDeclaration, 'position' | 'overflowX' | 'overflowY'>
    >,
    styles: Map<Element, CSSStyleDeclaration>,
  ): void {
    element.getBoundingClientRect = () => DOMRect.fromRect({ ...box })
    Object.defineProperty(element, 'clientWidth', { value: box.width })
    Object.defineProperty(element, 'clientHeight', { value: box.height })
    styles.set(element, {
      position: 'static',
      overflowX: 'visible',
      overflowY: 'visible',
      ...style,
    } as CSSStyleDeclaration)
  }

  function fixture(partPosition = 'static', scrollerPosition = 'static') {
    const stage = document.createElement('div')
    const scroller = document.createElement('div')
    const part = document.createElement('div')
    scroller.append(part)
    stage.append(scroller)
    const styles = new Map<Element, CSSStyleDeclaration>()
    layout(stage, rect(0, 0, 400, 400), { position: 'relative' }, styles)
    layout(
      scroller,
      rect(0, 100, 400, 100),
      { position: scrollerPosition, overflowX: 'auto', overflowY: 'auto' },
      styles,
    )
    layout(part, rect(0, 0, 100, 50), { position: partPosition }, styles)
    const styleOf = (element: Element) => {
      const style = styles.get(element)
      if (!style) throw new Error('unstyled fixture element')
      return style
    }
    return { stage, part, styleOf }
  }

  it('drops a part scrolled fully out of its scroll container', () => {
    const { stage, part, styleOf } = fixture()
    expect(
      clipToAncestors(part, rect(0, 20, 100, 50), stage, styleOf),
    ).toBeUndefined()
  })

  it('cuts a partly scrolled part to the visible area', () => {
    const { stage, part, styleOf } = fixture()
    expect(clipToAncestors(part, rect(0, 80, 100, 50), stage, styleOf)).toEqual(
      rect(0, 100, 100, 30),
    )
  })

  it('lets an absolutely positioned part escape a static scroll container', () => {
    const { stage, part, styleOf } = fixture('absolute')
    expect(clipToAncestors(part, rect(0, 20, 100, 50), stage, styleOf)).toEqual(
      rect(0, 20, 100, 50),
    )
  })

  it('clips an absolutely positioned part by a positioned scroll container', () => {
    const { stage, part, styleOf } = fixture('absolute', 'relative')
    expect(
      clipToAncestors(part, rect(0, 20, 100, 50), stage, styleOf),
    ).toBeUndefined()
  })
})
