import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, ref } from 'vue'

import {
  GhostInput,
  GhostMention,
  GhostMentionContent,
  GhostMentionInput,
  GhostMentionOption,
  type GhostMentionInputExposed,
} from '../../packages/themes/src/index'

describe('themed GhostMention', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['the themed textarea', undefined, 'ghost-textarea'],
    ['another themed field', GhostInput, 'ghost-input'],
  ])('styles %s and the portaled list', async (_name, as, recipe) => {
    const input = ref<GhostMentionInputExposed | null>(null)
    const wrapper = mount(
      () =>
        h(GhostMention, null, () => [
          h(GhostMentionInput, {
            ref: input,
            as,
            class: 'mine',
            size: 'sm',
            'aria-label': 'Note',
          }),
          h(GhostMentionContent, { class: 'list' }, () =>
            h(GhostMentionOption, { value: '1', textValue: 'jamal' }),
          ),
        ]),
      { attachTo: document.body },
    )
    const field = wrapper.get<HTMLTextAreaElement>(
      `.ghost-themed-scope > .${recipe}.ghost-mention-input.mine`,
    ).element
    expect(field.dataset['size']).toBe('sm')
    expect(input.value?.element).toBe(field)

    input.value?.focus()
    field.setRangeText('@', 0, 0, 'end')
    field.dispatchEvent(new InputEvent('input', { bubbles: true }))
    await flushPromises()
    const list = document.querySelector('body > .ghost-mention-content')
    expect(list?.classList.contains('list')).toBe(true)
    expect(list?.hasAttribute('data-themed')).toBe(true)
    expect(list?.querySelector('[data-highlighted]')?.textContent).toBe('jamal')
    wrapper.unmount()
    expect(document.querySelector('.ghost-mention-content')).toBeNull()
  })
})
