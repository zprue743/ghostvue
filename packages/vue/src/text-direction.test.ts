import { afterEach, describe, expect, it } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'

import {
  resolveTextDirection,
  useTextDirection,
  type TextDirection,
} from './text-direction'

/** Attaches `html` and returns its `[data-root]` element. */
function render(html: string): HTMLElement {
  document.body.innerHTML = html
  const root = document.querySelector<HTMLElement>('[data-root]')
  if (!root) throw new Error('Missing [data-root]')
  return root
}

afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  document.documentElement.removeAttribute('dir')
})

describe('resolveTextDirection', () => {
  it('lets an explicit direction win over the element', () => {
    const rtl = render('<div dir="rtl"><p data-root></p></div>')
    expect(resolveTextDirection(rtl, 'ltr')).toBe('ltr')
    const ltr = render('<p data-root></p>')
    expect(resolveTextDirection(ltr, 'rtl')).toBe('rtl')
    expect(resolveTextDirection(null, 'rtl')).toBe('rtl')
  })

  it.each<[string, string, TextDirection]>([
    ['an ancestor dir', '<div dir="rtl"><p data-root></p></div>', 'rtl'],
    ['its own dir', '<p data-root dir="rtl"></p>', 'rtl'],
    [
      'CSS with no dir attribute',
      '<div style="direction: rtl"><p data-root></p></div>',
      'rtl',
    ],
    [
      'dir="auto" that resolves to RTL',
      '<div dir="auto">&#x200f;<p data-root></p></div>',
      'rtl',
    ],
    [
      'dir="auto" that resolves to LTR in an RTL region',
      '<div dir="rtl"><div dir="auto">a<p data-root></p></div></div>',
      'ltr',
    ],
    [
      'a nested LTR region',
      '<div dir="rtl"><div dir="ltr"><p data-root></p></div></div>',
      'ltr',
    ],
    [
      'CSS that disagrees with the nearest dir',
      '<div dir="rtl" style="direction: ltr"><p data-root></p></div>',
      'ltr',
    ],
    ['nothing', '<p data-root></p>', 'ltr'],
  ])('follows %s', (_source, html, expected) => {
    expect(resolveTextDirection(render(html))).toBe(expected)
  })

  it('resolves a nested LTR region inside an RTL document', () => {
    document.documentElement.setAttribute('dir', 'rtl')
    expect(
      resolveTextDirection(render('<div dir="ltr"><p data-root></p></div>')),
    ).toBe('ltr')
    expect(resolveTextDirection(render('<p data-root></p>'))).toBe('rtl')
  })

  it('is ltr without a root, whatever the document says', () => {
    document.documentElement.setAttribute('dir', 'rtl')
    expect(resolveTextDirection(null)).toBe('ltr')
    expect(resolveTextDirection(undefined)).toBe('ltr')
  })

  it('falls back to dir attributes for an element outside the document', () => {
    const outer = document.createElement('div')
    const inner = document.createElement('p')
    outer.append(inner)
    expect(resolveTextDirection(inner)).toBe('ltr')
    outer.setAttribute('dir', 'rtl')
    expect(resolveTextDirection(inner)).toBe('rtl')
  })
})

describe('useTextDirection', () => {
  async function settle(): Promise<void> {
    await nextTick()
    await nextTick()
  }

  it('is ltr until the root exists, then follows it and dir changes', async () => {
    const element = render('<div dir="rtl"><p data-root></p></div>')
    const root = shallowRef<HTMLElement | null>(null)
    const scope = effectScope()
    const direction = scope.run(() => useTextDirection(root))
    expect(direction?.dir.value).toBe('ltr')

    root.value = element
    await settle()
    expect(direction?.dir.value).toBe('rtl')

    element.parentElement?.setAttribute('dir', 'ltr')
    await settle()
    expect(direction?.dir.value).toBe('ltr')

    scope.stop()
    element.parentElement?.setAttribute('dir', 'rtl')
    await settle()
    expect(direction?.dir.value).toBe('ltr')
  })

  it('brings dir up to date on read() after a CSS-only change', async () => {
    const root = shallowRef(render('<p data-root></p>'))
    const scope = effectScope()
    const direction = scope.run(() => useTextDirection(root))
    await settle()
    document.body.style.direction = 'rtl'
    await settle()
    // No event reports a stylesheet change.
    expect(direction?.dir.value).toBe('ltr')
    expect(direction?.read()).toBe('rtl')
    expect(direction?.dir.value).toBe('rtl')
    scope.stop()
  })

  it('keeps an explicit direction and returns to the root when it is cleared', async () => {
    const root = shallowRef(render('<p data-root dir="rtl"></p>'))
    const explicit = shallowRef<TextDirection | undefined>('ltr')
    const scope = effectScope()
    const direction = scope.run(() => useTextDirection(root, explicit))
    await settle()
    expect(direction?.dir.value).toBe('ltr')
    expect(direction?.read()).toBe('ltr')
    explicit.value = undefined
    expect(direction?.dir.value).toBe('rtl')
    scope.stop()
  })
})
