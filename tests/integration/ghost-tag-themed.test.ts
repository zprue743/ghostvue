import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import {
  GhostTag,
  GhostTagGroup,
  type GhostTagExposed,
  type GhostTagGroupExposed,
} from '../../packages/themes/src/index'

describe('themed GhostTag', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('keeps the list markup, forwards the API and exposes the inner refs', async () => {
    const tag = ref<GhostTagExposed | null>(null)
    const group = ref<GhostTagGroupExposed | null>(null)
    let removed = 0
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostTagGroup, { ref: group, 'aria-label': 'Filters' }, () =>
            h(
              GhostTag,
              {
                ref: tag,
                id: 'open',
                removable: true,
                messages: { removeLabel: 'Clear Open' },
                onRemove: () => removed++,
              },
              () => 'Open',
            ),
          ),
      }),
      { attachTo: document.body },
    )

    // A wrapper element between ul and li would break the list.
    const item = wrapper.get('ul[aria-label="Filters"] > li#open')
    expect(group.value?.element).toBe(wrapper.get('ul').element)
    expect(tag.value?.element).toBe(item.element)

    const button = item.get('button')
    expect(button.attributes('aria-label')).toBe('Clear Open')
    tag.value?.focus()
    expect(document.activeElement).toBe(button.element)
    await button.trigger('click')
    expect(removed).toBe(1)
    wrapper.unmount()
  })

  it('writes only visual props that differ from the defaults', async () => {
    const wrapper = mount(GhostTag, { slots: { default: 'Open' } })
    expect(wrapper.find('span.ghost-tag').exists()).toBe(true)
    expect(wrapper.attributes('data-themed')).toBe('')
    for (const name of ['data-variant', 'data-tone', 'data-size'])
      expect(wrapper.attributes(name)).toBeUndefined()

    await wrapper.setProps({ variant: 'solid', tone: 'danger', size: 'sm' })
    expect(wrapper.attributes()).toMatchObject({
      'data-variant': 'solid',
      'data-tone': 'danger',
      'data-size': 'sm',
    })
  })
})
