import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, type FunctionalComponent } from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostIcon from './GhostIcon.vue'

// Many icon libraries publish functional components like this one, which hide
// their own svg and receive only class, style and listeners from a parent.
const LibraryIcon: FunctionalComponent = () =>
  h('svg', { width: 24, height: 24, 'aria-hidden': 'true' })

describe('GhostIcon', () => {
  it('draws path data as a decorative line icon', () => {
    const wrapper = mount(GhostIcon, { props: { path: 'M4 12h16' } })

    expect((wrapper.element as Element).tagName).toBe('svg')
    expect(wrapper.attributes()).toEqual({
      class: 'ghost-icon',
      'data-part': 'icon',
      'aria-hidden': 'true',
      focusable: 'false',
      viewBox: '0 0 24 24',
      width: '1em',
      height: '1em',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    })
    expect(wrapper.findAll('path').map((path) => path.attributes('d'))).toEqual(
      ['M4 12h16'],
    )
  })

  it('draws one path element per entry, in order, without changing the array', () => {
    const path = Object.freeze(['M4 12h16', 'm4 4 2 2'])
    const wrapper = mount(GhostIcon, { props: { path } })

    expect(wrapper.findAll('path').map((item) => item.attributes('d'))).toEqual(
      ['M4 12h16', 'm4 4 2 2'],
    )
  })

  it('follows a changed path and viewBox', async () => {
    const wrapper = mount(GhostIcon, { props: { path: ['M0 0h1', 'M1 1h1'] } })

    await wrapper.setProps({ path: 'M2 2h1', viewBox: '0 0 16 16' })

    expect(wrapper.findAll('path')).toHaveLength(1)
    expect(wrapper.get('path').attributes('d')).toBe('M2 2h1')
    expect(wrapper.attributes('viewBox')).toBe('0 0 16 16')
  })

  it('fills the shape and draws no stroke when filled', () => {
    const wrapper = mount(GhostIcon, {
      props: { path: 'M4 4h16v16z', filled: true },
    })

    expect(wrapper.attributes('fill')).toBe('currentColor')
    expect(wrapper.attributes('stroke')).toBeUndefined()
    expect(wrapper.attributes('stroke-width')).toBeUndefined()
  })

  it('lets native attributes win and merges class', () => {
    const wrapper = mount(GhostIcon, {
      props: { path: 'M4 12h16' },
      attrs: { class: 'rail-icon', 'stroke-width': '1.5', width: '20' },
    })

    expect(wrapper.classes()).toEqual(['ghost-icon', 'rail-icon'])
    expect(wrapper.attributes('stroke-width')).toBe('1.5')
    expect(wrapper.attributes('width')).toBe('20')
  })

  it.each(['aria-label', 'aria-labelledby'])(
    'is exposed as an image while it has %s',
    async (attribute) => {
      const wrapper = mount(GhostIcon, {
        props: { path: 'M4 12h16' },
        attrs: { [attribute]: 'passed' },
      })
      expect(wrapper.attributes('role')).toBe('img')
      expect(wrapper.attributes('aria-hidden')).toBeUndefined()
      expect(wrapper.attributes(attribute)).toBe('passed')

      await wrapper.setProps({ [attribute]: undefined })
      expect(wrapper.attributes('role')).toBeUndefined()
      expect(wrapper.attributes('aria-hidden')).toBe('true')
    },
  )

  it('is named by aria-labelledby when aria-label is empty', () => {
    const wrapper = mount(GhostIcon, {
      props: { path: 'M4 12h16' },
      attrs: { 'aria-label': '', 'aria-labelledby': 'status' },
    })

    expect(wrapper.attributes('role')).toBe('img')
  })

  it('stays decorative when the name is empty', () => {
    const wrapper = mount(GhostIcon, {
      props: { path: 'M4 12h16' },
      attrs: { 'aria-label': '' },
    })

    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.attributes('role')).toBeUndefined()
  })

  it('wraps slot content in a span and leaves path out', () => {
    const wrapper = mount(GhostIcon, {
      props: { path: 'M4 12h16' },
      slots: { default: () => h(LibraryIcon) },
    })

    expect((wrapper.element as Element).tagName).toBe('SPAN')
    expect(wrapper.attributes()).toEqual({
      class: 'ghost-icon',
      'data-part': 'icon',
      'aria-hidden': 'true',
    })
    expect(wrapper.findAll('svg')).toHaveLength(1)
    expect(wrapper.find('path').exists()).toBe(false)
  })

  it('names an icon component that hides its own svg', () => {
    const wrapper = mount(GhostIcon, {
      attrs: { 'aria-label': 'Passed' },
      slots: { default: () => h(LibraryIcon) },
    })

    expect(wrapper.attributes('role')).toBe('img')
    expect(wrapper.attributes('aria-label')).toBe('Passed')
    expect(wrapper.attributes('aria-hidden')).toBeUndefined()
  })

  it('keeps an empty, hidden svg when it has no artwork yet', () => {
    const wrapper = mount(GhostIcon)

    expect((wrapper.element as Element).tagName).toBe('svg')
    expect(wrapper.attributes('width')).toBe('1em')
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect((wrapper.element as Element).children).toHaveLength(0)
  })

  it('hydrates server markup without a mismatch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const render = () => [
      h(GhostIcon, { path: ['M4 12h16', 'M12 4v16'], 'aria-label': 'Add' }),
      h(GhostIcon, null, () => h(LibraryIcon)),
    ]
    const host = document.createElement('div')
    host.innerHTML = await renderToString(createSSRApp({ render }))

    const server = host.querySelector('svg.ghost-icon')
    expect(server?.getAttribute('role')).toBe('img')
    expect(server?.querySelectorAll('path')).toHaveLength(2)

    const app = createSSRApp({ render })
    app.mount(host)

    expect(host.querySelector('svg.ghost-icon')).toBe(server)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
    vi.restoreAllMocks()
  })
})
