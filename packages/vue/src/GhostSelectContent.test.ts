import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'

const HEIGHT = '--ghost-select-available-height'
const WIDTH = '--ghost-select-trigger-width'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  while (attached.length > 0) attached.pop()?.unmount()
  document.body.innerHTML = ''
})

/*
 * Geometry needs a browser (tests/e2e/select-overflow.spec.ts). This covers
 * the lifetime of the public size properties.
 */
describe('GhostSelectContent size properties', () => {
  it('are set while the list is open, beside consumer styles, and removed on close', async () => {
    const wrapper = mount(
      () =>
        h(GhostSelect, null, () => [
          h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
            h(GhostSelectValue),
          ),
          h(
            GhostSelectContent,
            { portal: false, style: { color: 'red' } },
            () => h(GhostSelectOption, { value: 'a' }, () => 'Apple'),
          ),
        ]),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    const trigger = wrapper.get('[data-part="trigger"]')
    const { style } = wrapper.get<HTMLElement>('[data-part="content"]').element
    expect(style.getPropertyValue(HEIGHT)).toBe('')
    expect(style.getPropertyValue(WIDTH)).toBe('')

    for (let round = 0; round < 2; round++) {
      await trigger.trigger('click')
      await flushPromises()
      expect(style.getPropertyValue(HEIGHT)).toMatch(/^\d+(\.\d+)?px$/)
      expect(style.getPropertyValue(WIDTH)).toMatch(/^\d+(\.\d+)?px$/)
      expect(style.color).toBe('red')

      await trigger.trigger('click')
      await nextTick()
      expect(style.getPropertyValue(HEIGHT)).toBe('')
      expect(style.getPropertyValue(WIDTH)).toBe('')
      expect(style.color).toBe('red')
    }
  })
})

describe('GhostSelectContent attributes', () => {
  it('drops a tabindex from the app and leaves the one of a component host', async () => {
    const Surface = defineComponent({
      setup:
        (_props, { slots }) =>
        () =>
          h('section', { tabindex: '0' }, slots['default']?.()),
    })
    for (const [as, expected] of [
      [Surface, '0'],
      ['div', undefined],
    ] as const) {
      const wrapper = mount(
        () =>
          h(GhostSelect, null, () =>
            h(GhostSelectContent, {
              as,
              portal: false,
              tabindex: 2,
              title: 'Fruit',
            }),
          ),
        { attachTo: document.body },
      )
      attached.push(wrapper)
      await flushPromises()
      const content = wrapper.get('[data-part="content"]')
      expect(content.attributes('tabindex')).toBe(expected)
      expect(content.attributes('title')).toBe('Fruit')
    }
  })
})
