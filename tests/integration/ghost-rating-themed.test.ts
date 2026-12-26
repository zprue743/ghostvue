import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import {
  GhostRating,
  type GhostRatingExposed,
} from '../../packages/themes/src/index'

describe('themed GhostRating', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('forwards the whole headless API and the inner ref', async () => {
    const wrapper = mount(GhostRating, {
      props: {
        defaultValue: 2,
        max: 3,
        clearable: true,
        required: true,
        invalid: true,
        name: 'score',
        form: 'external',
        messages: { valueLabel: (value: number) => `Step ${String(value)}` },
      },
      attrs: { id: 'service', 'aria-label': 'Service' },
      slots: {
        item: '<template #item="{ value }">mark {{ value }}</template>',
      },
      attachTo: document.body,
    })
    expect(wrapper.attributes()).toMatchObject({
      id: 'service',
      role: 'radiogroup',
      'data-themed': '',
      'data-state': 'invalid',
      'aria-required': 'true',
    })
    const radios = wrapper.findAll<HTMLInputElement>('input')
    expect(radios.map((radio) => radio.attributes())).toMatchObject(
      ['1', '2', '3'].map((value) => ({
        value,
        name: 'score',
        form: 'external',
        'aria-label': `Step ${value}`,
      })),
    )
    expect(wrapper.text()).toContain('mark 3')

    const exposed = wrapper.vm as unknown as GhostRatingExposed
    expect(exposed.element).toBe(wrapper.element)
    exposed.focus()
    expect(document.activeElement).toBe(radios[1]?.element)
    exposed.blur()
    expect(document.activeElement).toBe(document.body)

    radios[1]?.element.click()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]])
    await wrapper.setProps({ readonly: true, modelValue: 1.5 })
    expect(wrapper.attributes('role')).toBe('img')
    await wrapper.setProps({ disabled: true })
    expect(wrapper.attributes('data-state')).toBe('disabled')
  })

  it('writes data-size only for sizes other than md', async () => {
    const wrapper = mount(GhostRating)
    expect(wrapper.attributes('data-size')).toBeUndefined()
    await wrapper.setProps({ size: 'lg' })
    expect(wrapper.attributes('data-size')).toBe('lg')
  })
})
