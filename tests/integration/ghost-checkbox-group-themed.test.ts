import { mount } from '@vue/test-utils'
import { defineComponent, h, ref, shallowRef } from 'vue'
import { describe, expect, it } from 'vitest'

import {
  GhostCheckbox,
  GhostCheckboxGroup,
  type GhostCheckboxGroupExposed,
} from '../../packages/themes/src/index'

describe('themed GhostCheckboxGroup', () => {
  it('wraps the group in .ghost-themed-scope, forwards model/emits, and forwards the exposed ref', async () => {
    const groupRef = shallowRef<GhostCheckboxGroupExposed | null>(null)
    const model = ref<('mentions' | 'digest')[]>(['mentions'])

    const Host = defineComponent({
      setup() {
        return () =>
          h(
            // h() erases the value type to `string` unless instantiated.
            GhostCheckboxGroup<'mentions' | 'digest'>,
            {
              ref: groupRef,
              modelValue: model.value,
              name: 'notifications',
              'onUpdate:modelValue': (next: ('mentions' | 'digest')[]) => {
                model.value = next
              },
            },
            {
              default: () => [
                h('legend', 'Project activity'),
                h(GhostCheckbox, { value: 'mentions', id: 'th-mentions' }),
                h(GhostCheckbox, { value: 'digest', id: 'th-digest' }),
              ],
            },
          )
      },
    })

    const wrapper = mount(Host, { attachTo: document.body })
    const scope = wrapper.get('span')
    expect(scope.classes()).toContain('ghost-themed-scope')

    const fieldset = wrapper.get('fieldset.ghost-checkbox-group')
    const exposed = groupRef.value
    expect(exposed?.element).toBe(fieldset.element)
    expect(exposed?.element).not.toBe(wrapper.element)

    await wrapper.get('#th-digest').setValue(true)
    expect(model.value).toEqual(['mentions', 'digest'])

    exposed?.focus()
    expect(document.activeElement).toBe(wrapper.get('#th-mentions').element)

    exposed?.blur()
    expect(document.activeElement).toBe(document.body)

    wrapper.unmount()
    expect(exposed?.element).toBeNull()
  })
})
