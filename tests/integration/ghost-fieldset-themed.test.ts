import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import {
  GhostFieldset,
  type GhostFieldsetExposed,
} from '../../packages/themes/src/index'
import type { StandardSchemaV1 } from '../../packages/vue/src/ghost-form'
import GhostForm from '../../packages/vue/src/GhostForm.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

const TOGETHER = 'Check the city and postal code together.'

const schema: StandardSchemaV1 = {
  '~standard': { version: 1, vendor: 'test', validate: (value) => ({ value }) },
}

const billing = defineComponent({
  render: () =>
    h(
      GhostForm,
      {
        schema,
        values: { billing: { city: 'Madison' } },
        initialIssues: [{ path: ['billing'], message: TOGETHER }],
      },
      () =>
        h(
          GhostFieldset,
          { id: 'billing', name: 'billing', 'aria-describedby': 'note' },
          {
            legend: () => 'Billing address',
            description: () => 'Use the address on your invoice.',
            default: () => h('input', { 'aria-label': 'City' }),
          },
        ),
    ),
})

describe('themed GhostFieldset', () => {
  it('puts attributes on the fieldset and passes props and slots on', () => {
    const wrapper = mount(GhostFieldset, {
      props: { id: 'group', disabled: true, invalid: true },
      attrs: { class: 'mine', 'data-kind': 'address' },
      slots: {
        legend: () => 'Address',
        error: () => 'Fill in one of the two.',
        default: ({ invalid }: { invalid: boolean }) => String(invalid),
      },
    })

    const group = wrapper.get('fieldset')
    expect(group.classes()).toEqual(['ghost-fieldset', 'mine'])
    expect(group.attributes()).toMatchObject({
      id: 'group',
      disabled: '',
      'aria-invalid': 'true',
      'aria-describedby': 'group-error',
      'data-kind': 'address',
      'data-state': 'invalid',
    })
    expect(wrapper.get('[data-part="error"]').text()).toBe(
      'Fill in one of the two.',
    )
    expect(group.text()).toContain('true')
    wrapper.unmount()
  })

  it('exposes the fieldset', () => {
    const exposed = ref<GhostFieldsetExposed | null>(null)
    const wrapper = mount(() =>
      h(GhostFieldset, { ref: exposed }, { legend: () => 'Address' }),
    )
    const component = exposed.value
    expect(component?.element).toBe(wrapper.get('fieldset').element)
    wrapper.unmount()
    expect(component?.element).toBeNull()
  })

  it('names, describes and marks the group in the server markup', async () => {
    await expectSsrHydration(billing, {
      assertServerHtml(html) {
        const root = new DOMParser().parseFromString(html, 'text/html')
        const group = root.querySelector('fieldset')
        expect(group?.firstElementChild?.textContent).toBe('Billing address')
        expect(group?.getAttribute('aria-invalid')).toBe('true')
        expect(group?.getAttribute('aria-describedby')).toBe(
          'note billing-description billing-error',
        )
        expect(root.getElementById('billing-error')?.textContent).toBe(TOGETHER)
      },
    })
  })
})
