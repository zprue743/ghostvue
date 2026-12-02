import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref, type Component } from 'vue'

import { GhostScrollArea } from '../../packages/themes/src/ghost-scroll-area'
import GhostUnstyledScrollArea from '../../packages/vue/src/GhostScrollArea.vue'
import type { GhostScrollAreaExposed } from '../../packages/vue/src/ghost-scroll-area'

function stubLayout(el: HTMLElement): void {
  let top = 0
  Object.defineProperties(el, {
    scrollHeight: { configurable: true, get: () => 600 },
    clientHeight: { configurable: true, get: () => 100 },
    scrollTop: {
      configurable: true,
      get: () => top,
      set: (value: number) => {
        top = Math.min(Math.max(0, value), 500)
      },
    },
    scrollTo: {
      configurable: true,
      value: (options: ScrollToOptions) => {
        el.scrollTop = options.top ?? 0
      },
    },
  })
}

describe('themed GhostScrollArea', () => {
  it('attaches data-themed without an extra layout wrapper', () => {
    const wrapper = mount(GhostScrollArea, {
      props: { label: 'List' },
      slots: { default: () => 'Item' },
    })

    const root = wrapper.get('div')
    expect(root.attributes('data-themed')).toBe('')
    expect(root.classes()).toContain('ghost-scroll-area')
    expect(root.attributes('data-part')).toBe('root')
    expect(root.attributes('data-stuck')).toBeUndefined()
  })

  for (const [name, component] of [
    ['headless', GhostUnstyledScrollArea],
    ['themed', GhostScrollArea],
  ] as const) {
    it(`round-trips v-model:stuck and exposes scrollToBottom and element (${name})`, async () => {
      const following = ref(true)
      const area = ref<GhostScrollAreaExposed | null>(null)
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(
              component as Component,
              {
                ref: area,
                stickToBottom: true,
                stuck: following.value,
                'onUpdate:stuck': (value: boolean) => {
                  following.value = value
                },
                label: 'Log',
              },
              { default: () => h('ol', [h('li', 'Line')]) },
            ),
        }),
        { attachTo: document.body },
      )
      const root = wrapper.get('[data-part="root"]').element as HTMLElement
      expect(area.value?.element).toBe(root)
      stubLayout(root)
      expect(root.getAttribute('data-stuck')).toBe('true')

      root.scrollTop = 200
      root.dispatchEvent(new Event('scroll'))
      root.scrollTop = 100
      root.dispatchEvent(new Event('scroll'))
      expect(following.value).toBe(false)
      await nextTick()
      expect(root.getAttribute('data-stuck')).toBe('false')

      area.value?.scrollToBottom()
      expect(following.value).toBe(true)
      expect(root.scrollTop).toBe(500)
      await nextTick()
      expect(root.getAttribute('data-stuck')).toBe('true')

      following.value = false
      await nextTick()
      root.scrollTop = 0
      following.value = true
      await nextTick()
      await nextTick()
      expect(root.scrollTop).toBe(500)
      wrapper.unmount()
    })
  }
})
