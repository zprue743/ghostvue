import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
  type GhostTreeSelectPartExposed,
} from '../../packages/themes/src/index'

describe('themed GhostTreeSelect', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('styles the field like a select, and the portaled content', async () => {
    const trigger = ref<GhostTreeSelectPartExposed | null>(null)
    const content = ref<GhostTreeSelectPartExposed | null>(null)
    const wrapper = mount(
      () =>
        h(
          GhostTreeSelect,
          {
            items: [{ value: 'a', label: 'A', children: [] }],
            defaultValue: 'a',
          },
          {
            default: () => [
              h(
                GhostTreeSelectTrigger,
                {
                  ref: trigger,
                  class: 'mine',
                  size: 'sm',
                  block: true,
                  'aria-label': 'Place',
                },
                () => h(GhostTreeSelectValue),
              ),
              h(GhostTreeSelectContent, { ref: content, class: 'list' }),
            ],
            item: () => 'Row',
          },
        ),
      { attachTo: document.body },
    )
    const field = wrapper.get<HTMLElement>('.ghost-select-trigger.mine')
    expect(field.classes()).toContain('ghost-tree-select-trigger')
    expect(field.attributes()).toMatchObject({
      'data-themed': '',
      'data-size': 'sm',
      'data-block': '',
    })
    expect(field.text()).toBe('A')
    expect(trigger.value?.element).toBe(field.element)
    expect(content.value?.element).toBeNull()

    await field.trigger('click')
    await nextTick()
    const list = document.querySelector<HTMLElement>(
      'body > .ghost-tree-select-content.list',
    )
    expect(content.value?.element).toBe(list)
    expect(list?.classList.contains('ghost-themed-scope')).toBe(true)
    expect(list?.hasAttribute('data-themed')).toBe(true)
    expect(
      list?.querySelector('.ghost-tree .ghost-tree-trigger')?.textContent,
    ).toBe('Row')
    wrapper.unmount()
    expect(document.querySelector('.ghost-tree-select-content')).toBeNull()
  })
})
