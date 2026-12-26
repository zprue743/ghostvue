import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostColorSwatch from './GhostColorSwatch.vue'

const PROPERTY = '--ghost-color-swatch-color'
const colorOf = (wrapper: { element: Element }) =>
  (wrapper.element as HTMLElement).style.getPropertyValue(PROPERTY)

describe('GhostColorSwatch', () => {
  const warn = vi.fn<(message: string) => void>()
  beforeEach(() => {
    warn.mockClear()
    vi.spyOn(console, 'warn').mockImplementation(warn)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    document.body.innerHTML = ''
  })

  it('is decorative without a name, also when the name is blank', () => {
    for (const attrs of [
      {},
      { 'aria-label': ' ' },
      { 'aria-labelledby': '' },
    ]) {
      const wrapper = mount(GhostColorSwatch, {
        props: { color: '#1d4ed8' },
        attrs,
      })
      expect(wrapper.html()).toMatch(/^<span /)
      expect(wrapper.attributes('aria-hidden')).toBe('true')
      for (const name of ['role', 'aria-label', 'aria-labelledby'])
        expect(wrapper.attributes(name)).toBeUndefined()
    }
  })

  it('keeps the role, name and hidden state together while the name changes', async () => {
    const wrapper = mount(GhostColorSwatch, { props: { color: '#1d4ed8' } })
    const state = () => [
      wrapper.attributes('role'),
      wrapper.attributes('aria-label') ?? wrapper.attributes('aria-labelledby'),
      wrapper.attributes('aria-hidden'),
    ]
    const set = (attrs: Record<string, unknown>) =>
      (wrapper as { setProps(props: object): Promise<void> }).setProps(attrs)

    await set({ 'aria-label': 'Primary action' })
    expect(state()).toEqual(['img', 'Primary action', undefined])
    await set({ 'aria-label': 'Danger action' })
    expect(state()).toEqual(['img', 'Danger action', undefined])
    await set({ 'aria-label': undefined, 'aria-labelledby': 'heading' })
    expect(state()).toEqual(['img', 'heading', undefined])
    // A name always wins over a hidden state from the caller.
    await set({ 'aria-hidden': 'true' })
    expect(state()).toEqual(['img', 'heading', undefined])
    await set({ 'aria-labelledby': undefined })
    expect(state()).toEqual([undefined, undefined, 'true'])
  })

  it.each([
    ['#1d4ed8', '#1d4ed8'],
    ['  tomato ', 'tomato'],
    ['oklch(0.55 0.2 260 / 50%)', 'oklch(0.55 0.2 260 / 50%)'],
    ['rgb(from red r g calc(b * -1))', 'rgb(from red r g calc(b * -1))'],
    ['var(--brand)', 'var(--brand)'],
    ['var(--brand, #ccc)', 'var(--brand, #ccc)'],
    ['--brand', 'var(--brand)'],
  ])('applies %j', (color, expected) => {
    expect(colorOf(mount(GhostColorSwatch, { props: { color } }))).toBe(
      expected,
    )
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    '',
    '   ',
    'red; background-image: none',
    'red}',
    '"red"',
    "'red'",
    'red !important',
    'red /* note',
    'rgb(1 2 3',
    'rgb(1 2 3))',
    ')red(',
    'url(//example.com/a.png)',
    'URL(a.png)',
    'image(red)',
    'image-set(a.png 1x)',
    'red\nblue',
    'r\\65 d',
    'a:b',
    '--br\u00e4nd',
  ])('rejects %j and warns', (color) => {
    const wrapper = mount(GhostColorSwatch, { props: { color } })
    expect(colorOf(wrapper)).toBe('')
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0]?.[0]).toContain('GHOST191')
    expect(warn.mock.calls[0]?.[0]).toContain(JSON.stringify(color))
  })

  it('warns once per value, not on other updates, and never in production', async () => {
    const wrapper = mount(GhostColorSwatch, { props: { color: 'a;' } })
    await wrapper.setProps({ title: 'Brand' })
    expect(warn).toHaveBeenCalledOnce()
    await wrapper.setProps({ color: 'red' })
    expect(colorOf(wrapper)).toBe('red')
    await wrapper.setProps({ color: 'b;' })
    expect(colorOf(wrapper)).toBe('')
    expect(warn).toHaveBeenCalledTimes(2)

    vi.stubEnv('NODE_ENV', 'production')
    expect(colorOf(mount(GhostColorSwatch, { props: { color: 'c;' } }))).toBe(
      '',
    )
    expect(warn).toHaveBeenCalledTimes(2)
  })

  it('merges class and style, and keeps its own color property', () => {
    const wrapper = mount(GhostColorSwatch, {
      props: { color: 'red' },
      attrs: {
        id: 'brand',
        class: 'mine',
        style: { margin: '1px', [PROPERTY]: 'blue' },
      },
    })
    expect(wrapper.attributes()).toMatchObject({
      id: 'brand',
      class: 'mine ghost-color-swatch',
      'data-part': 'root',
    })
    expect((wrapper.element as HTMLElement).style.margin).toBe('1px')
    expect(colorOf(wrapper)).toBe('red')
  })

  it('renders the same markup on the server and hydrates', async () => {
    const App = () =>
      h('p', [
        h(GhostColorSwatch, { color: '--brand' }),
        h(GhostColorSwatch, { color: 'red', 'aria-label': 'Red' }),
        h(GhostColorSwatch, { color: 'red;background:url(//x)' }),
      ])
    const html = await renderToString(createSSRApp(App))
    expect(html).toContain(`style="${PROPERTY}:var(--brand);"`)
    expect(html).not.toContain('url(')
    warn.mockClear()

    const container = document.createElement('div')
    container.innerHTML = html
    const before = container.innerHTML
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    createSSRApp(App).mount(container)
    expect(container.innerHTML).toBe(before)
    expect(error).not.toHaveBeenCalled()
    // Only the rejected color, no hydration mismatch.
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0]?.[0]).toContain('GHOST191')
  })
})
