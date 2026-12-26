import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  GhostTransfer,
  type GhostTransferExposed,
} from '../../packages/themes/src/index'

describe('themed GhostTransfer', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('sizes the nested controls and forwards props, slots and the ref', async () => {
    const transfer = ref<GhostTransferExposed | null>(null)
    const value = ref<readonly string[]>([])
    const size = ref<'sm' | 'md'>('md')
    const wrapper = mount(
      () =>
        h(
          GhostTransfer,
          {
            ref: transfer,
            class: 'mine',
            items: [{ value: 'a', label: 'A' }],
            modelValue: value.value,
            'onUpdate:modelValue': (next: string[]) => {
              value.value = next
            },
            sourceLabel: 'Available',
            targetLabel: 'Granted',
            'aria-label': 'Permissions',
            filterable: true,
            size: size.value,
          },
          { item: ({ side }: { side: string }) => side },
        ),
      { attachTo: document.body },
    )
    const root = wrapper.get('.ghost-themed-scope > .ghost-transfer')
    expect(root.classes()).toContain('mine')
    expect(transfer.value?.element).toBe(root.element)
    const sizes = () =>
      wrapper
        .findAll('.ghost-transfer, .ghost-input, .ghost-button')
        .map((element) => element.attributes('data-size'))
    expect(sizes()).toEqual(Array(5).fill(undefined))
    size.value = 'sm'
    await nextTick()
    expect(sizes()).toEqual(Array(5).fill('sm'))

    transfer.value?.focus()
    expect(document.activeElement?.textContent).toBe('source')
    await wrapper.get('[role="option"]').trigger('keydown', { key: 'Enter' })
    expect(value.value).toEqual(['a'])
    expect(wrapper.get('[role="option"]').text()).toBe('target')
  })
})
