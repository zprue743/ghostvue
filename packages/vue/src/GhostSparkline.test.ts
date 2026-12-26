import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { GhostSparklineProps } from './ghost-sparkline'
import GhostConfigProvider from './GhostConfigProvider.vue'
import GhostSparkline from './GhostSparkline.vue'

afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.removeAttribute('dir')
})

const mountTrend = (props: Partial<GhostSparklineProps> = {}) =>
  mount(GhostSparkline, {
    props: { label: 'Closures', values: [4, 5, null, 6], ...props },
    attachTo: document.body,
  })

function warnings(): string[] {
  const warn = vi.mocked(console.warn)
  return warn.mock.calls.map((call) => String(call[0]))
}

describe('GhostSparkline', () => {
  it('is one image named by the summary, with a hidden drawing', () => {
    const wrapper = mountTrend()
    expect(wrapper.attributes()).toMatchObject({
      role: 'img',
      'aria-label':
        'Closures: from 4 to 6, lowest 4, highest 6, 1 of 4 values missing.',
      'data-part': 'root',
    })
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('[tabindex]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('draws a gap as a gap and a lone value as a dot', () => {
    const wrapper = mountTrend()
    expect(wrapper.findAll('[data-part="line"]')).toHaveLength(1)
    expect(wrapper.findAll('[data-part="point"]')).toHaveLength(1)
    expect(wrapper.attributes('data-empty')).toBeUndefined()
    wrapper.unmount()
  })

  it('draws a hole in the list as a gap', () => {
    const values: number[] = [4, 5]
    values[3] = 6
    const wrapper = mountTrend({ values })
    expect(wrapper.findAll('[data-part="line"]')).toHaveLength(1)
    expect(wrapper.findAll('[data-part="point"]')).toHaveLength(1)
    wrapper.unmount()
  })

  it.each([[[]], [[null, undefined]]])(
    'names an image without data and draws no line for %j',
    (values) => {
      const wrapper = mountTrend({ values })
      expect(wrapper.attributes('aria-label')).toBe('Closures: No data.')
      expect(wrapper.attributes('data-empty')).toBe('')
      expect(wrapper.findAll('path')).toHaveLength(0)
      wrapper.unmount()
    },
  )

  it('follows new values, a new label and a new domain', async () => {
    const wrapper = mountTrend({ values: [5, 10] })
    const before = wrapper.get('path').attributes('d')
    await wrapper.setProps({ valueDomain: [0, 100] })
    expect(wrapper.get('path').attributes('d')).not.toBe(before)
    await wrapper.setProps({ label: 'Opened', values: [2, 1] })
    expect(wrapper.attributes('aria-label')).toBe(
      'Opened: from 2 to 1, lowest 1, highest 2.',
    )
    wrapper.unmount()
  })

  it('formats values with the locale, then with formatValue', async () => {
    const wrapper = mountTrend({ values: [1234.5], locale: 'de-DE' })
    expect(wrapper.attributes('aria-label')).toBe('Closures: 1.234,5.')
    await wrapper.setProps({ formatValue: (value) => `$${String(value)}` })
    expect(wrapper.attributes('aria-label')).toBe('Closures: $1234.5.')
    wrapper.unmount()
  })

  it('lets messages.summary replace the sentence', () => {
    const summary = vi.fn(() => 'Going well')
    const wrapper = mountTrend({ messages: { summary } })
    expect(wrapper.attributes('aria-label')).toBe('Going well')
    expect(summary).toHaveBeenCalledWith({
      label: 'Closures',
      count: 4,
      missing: 1,
      first: '4',
      last: '6',
      lowest: '4',
      highest: '6',
      endsMissing: false,
    })
    wrapper.unmount()
  })

  it('passes native attributes to the root', () => {
    const wrapper = mount(GhostSparkline, {
      props: { label: 'Closures', values: [1, 2] },
      attrs: { id: 'trend', class: 'trend', 'aria-hidden': 'true' },
    })
    expect(wrapper.attributes()).toMatchObject({
      id: 'trend',
      class: 'ghost-sparkline trend',
      'aria-hidden': 'true',
    })
  })

  it('creates no observer', () => {
    const observer = vi.fn()
    vi.stubGlobal('ResizeObserver', observer)
    mountTrend().unmount()
    expect(observer).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  describe('direction', () => {
    const startsRight = (d: string | undefined) => d?.startsWith('M 96 ')

    it('reads the page direction after mount, and dir wins over it', async () => {
      document.documentElement.dir = 'rtl'
      const wrapper = mountTrend({ values: [1, 2] })
      await nextTick()
      expect(startsRight(wrapper.get('path').attributes('d'))).toBe(true)
      await wrapper.setProps({ dir: 'ltr' })
      expect(startsRight(wrapper.get('path').attributes('d'))).toBe(false)
      wrapper.unmount()
    })

    it('follows a config provider on the server, and the page once mounted', async () => {
      const app = () =>
        createSSRApp({
          render: () =>
            h(GhostConfigProvider, { dir: 'rtl' }, () =>
              h(GhostSparkline, { label: 'Closures', values: [1, null, 2] }),
            ),
        })
      const html = await renderToString(app())
      expect(html.indexOf('M 96 ') < html.indexOf('M 0 ')).toBe(true)
      const container = document.createElement('div')
      container.innerHTML = html
      document.body.append(container)
      const instance = app()
      instance.mount(container)
      await nextTick()
      const mounted = container.innerHTML
      expect(mounted.indexOf('M 0 ') < mounted.indexOf('M 96 ')).toBe(true)
      instance.unmount()
      container.remove()
    })

    it.each([undefined, 'ltr', 'rtl'] as const)(
      'hydrates server markup with dir %s',
      async (dir) => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const error = vi
          .spyOn(console, 'error')
          .mockImplementation(() => undefined)
        const app = () =>
          createSSRApp({
            render: () =>
              h(GhostSparkline, {
                label: 'Closures',
                values: [1, null, 2],
                dir,
              }),
          })
        const html = await renderToString(app())
        expect(html.includes('M 96 ')).toBe(true)
        expect(html.indexOf('M 96 ') < html.indexOf('M 0 ')).toBe(dir === 'rtl')
        const container = document.createElement('div')
        container.innerHTML = html
        document.body.append(container)
        const markup = container.innerHTML
        const instance = app()
        instance.mount(container)
        await nextTick()
        expect(warnings()).toEqual([])
        expect(error).not.toHaveBeenCalled()
        expect(container.innerHTML).toBe(markup)
        instance.unmount()
        container.remove()
      },
    )
  })

  describe('development warnings', () => {
    it('reports the first value that is not finite and treats it as missing', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountTrend({ values: [1, null, NaN, Infinity] })
      expect(warnings()).toHaveLength(1)
      expect(warnings()[0]).toContain('GHOST230')
      expect(warnings()[0]).toContain('values[2] is NaN')
      expect(wrapper.attributes('aria-label')).toBe(
        'Closures: 1, 3 of 4 values missing, including the latest.',
      )
      await wrapper.setProps({ values: [1, null, 3] })
      expect(warnings()).toHaveLength(1)
      wrapper.unmount()
    })

    it('reports a domain it ignores, and nothing for a valid one', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountTrend({ valueDomain: [0, 10] })
      expect(warnings()).toEqual([])
      await wrapper.setProps({ valueDomain: [10, 0] })
      expect(warnings()).toHaveLength(1)
      expect(warnings()[0]).toContain('GHOST231')
      expect(warnings()[0]).toContain('[10, 0]')
      wrapper.unmount()
    })
  })
})
