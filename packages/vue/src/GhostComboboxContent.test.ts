import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'

import GhostCombobox from './GhostCombobox.vue'
import GhostComboboxContent from './GhostComboboxContent.vue'
import GhostComboboxInput from './GhostComboboxInput.vue'
import GhostComboboxOption from './GhostComboboxOption.vue'

const HEIGHT = '--ghost-combobox-available-height'
const WIDTH = '--ghost-combobox-input-width'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  while (attached.length > 0) attached.pop()?.unmount()
  document.body.innerHTML = ''
})

/*
 * Geometry needs a browser (tests/e2e/combobox-width.spec.ts). This covers
 * the lifetime of the public size properties.
 */
describe('GhostComboboxContent size properties', () => {
  it('are set while the list is open, beside consumer styles, and removed on close', async () => {
    const wrapper = mount(
      () =>
        h(GhostCombobox, null, () => [
          h(GhostComboboxInput, { 'aria-label': 'Fruit' }),
          h(
            GhostComboboxContent,
            { portal: false, style: { color: 'red' } },
            () => h(GhostComboboxOption, { value: 'a' }, () => 'Apple'),
          ),
        ]),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    const input = wrapper.get('[data-part="input"]')
    const { style } = wrapper.get<HTMLElement>('[data-part="content"]').element
    expect(style.getPropertyValue(HEIGHT)).toBe('')
    expect(style.getPropertyValue(WIDTH)).toBe('')

    for (let round = 0; round < 2; round++) {
      await input.trigger('keydown', { key: 'ArrowDown' })
      await flushPromises()
      expect(style.getPropertyValue(HEIGHT)).toMatch(/^\d+(\.\d+)?px$/)
      expect(style.getPropertyValue(WIDTH)).toMatch(/^\d+(\.\d+)?px$/)
      expect(style.color).toBe('red')

      await input.trigger('keydown', { key: 'Escape' })
      await nextTick()
      expect(style.getPropertyValue(HEIGHT)).toBe('')
      expect(style.getPropertyValue(WIDTH)).toBe('')
      expect(style.color).toBe('red')
    }
  })
})

describe('GhostComboboxContent list semantics', () => {
  async function openList(multiple: boolean, options: readonly string[]) {
    const wrapper = mount(
      () =>
        h(GhostCombobox, { multiple }, () => [
          h(GhostComboboxInput, { 'aria-label': 'Fruit' }),
          h(GhostComboboxContent, { portal: false }, () =>
            options.map((value) =>
              h(GhostComboboxOption, { key: value, value }, () => value),
            ),
          ),
        ]),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()
    await wrapper
      .get('[data-part="input"]')
      .trigger('keydown', { key: 'ArrowDown' })
    await flushPromises()
    return wrapper.get('[data-part="listbox"]')
  }

  it('says that several options can be chosen, with multiple only', async () => {
    const several = await openList(true, ['Apple'])
    expect(several.attributes('aria-multiselectable')).toBe('true')
    const one = await openList(false, ['Apple'])
    expect(one.attributes('aria-multiselectable')).toBeUndefined()
  })

  it('leaves it out while there is no option, as the element is no listbox then', async () => {
    const empty = await openList(true, [])
    expect(empty.attributes('role')).toBeUndefined()
    expect(empty.attributes('aria-multiselectable')).toBeUndefined()
  })
})
