import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, ref } from 'vue'

import {
  GhostCitation,
  type GhostCitationExposed,
} from '../../packages/themes/src/index'

afterEach(() => {
  vi.useRealTimers()
})

describe('themed GhostCitation', () => {
  it('adds the theme mark to the link and the preview, and nothing else', async () => {
    vi.useFakeTimers()
    const component = ref<GhostCitationExposed | null>(null)
    const wrapper = mount(
      () =>
        h(GhostCitation, {
          ref: component,
          index: 1,
          href: 'https://example.org',
          title: 'Tower facts',
          class: 'mine',
        }),
      { attachTo: document.body },
    )
    const link = wrapper.get('a')
    expect(document.querySelector('.ghost-themed-scope')).toBeNull()
    expect(link.classes()).toEqual(['ghost-citation', 'mine'])
    expect(link.attributes('data-themed')).toBe('')
    expect(link.attributes('aria-label')).toBe('Source 1: Tower facts')
    expect(component.value?.element).toBe(link.element)

    component.value?.focus()
    expect(document.activeElement).toBe(link.element)
    vi.advanceTimersByTime(700)
    await flushPromises()
    const preview = document.querySelector('.ghost-citation-preview')
    expect(preview?.getAttribute('data-themed')).toBe('')
    wrapper.unmount()
  })
})
