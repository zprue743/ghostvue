import { defineComponent, h, nextTick } from 'vue'
import { expect, it } from 'vitest'

import ClearableSearch from '../../examples/input/clearable-search.vue'
import ClearableSearchHeadless from '../../examples/input/clearable-search-headless.vue'
import UnitSuffix from '../../examples/input/unit-suffix.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

it('keeps each unit suffix as the first description of its own input through hydration', async () => {
  const siblings = defineComponent({
    render: () => h('div', [h(UnitSuffix), h(UnitSuffix)]),
  })
  await expectSsrHydration(siblings, {
    assertServerHtml(html) {
      const root = new DOMParser().parseFromString(html, 'text/html')
      const inputs = [...root.querySelectorAll('input[name="timeoutSeconds"]')]
      expect(inputs).toHaveLength(2)
      const units = inputs.map((input) => {
        const [first, ...rest] =
          input.getAttribute('aria-describedby')?.split(' ') ?? []
        expect(first && root.getElementById(first)?.textContent).toBe('seconds')
        for (const id of rest) expect(root.getElementById(id)).not.toBeNull()
        return first
      })
      expect(new Set(units).size).toBe(2)
    },
  })
})

it('server-renders Clear only for an editable nonempty query and hydrates both layers', async () => {
  const root = defineComponent({
    render: () => h('div', [h(ClearableSearch), h(ClearableSearchHeadless)]),
  })
  await expectSsrHydration(root, {
    assertServerHtml(html) {
      const doc = new DOMParser().parseFromString(html, 'text/html')
      expect(doc.querySelectorAll('input[type="search"]')).toHaveLength(2)
      expect(doc.querySelector('[aria-label="Clear search"]')).toBeNull()
      for (const svg of doc.querySelectorAll('svg'))
        expect(svg.getAttribute('aria-hidden')).toBe('true')
    },
  })
})

it('returns focus to the input when Clear disappears while focused', async () => {
  const { mount } = await import('@vue/test-utils')
  const wrapper = mount(ClearableSearch, { attachTo: document.body })
  try {
    const input = wrapper.get('input[type="search"]')
    await input.setValue('forecast')
    const clear = wrapper.get('button[aria-label="Clear search"]')
    expect(clear.attributes('type')).toBe('button')
    ;(clear.element as HTMLButtonElement).focus()
    // A programmatic click toggles the setting without moving focus.
    wrapper
      .findAll<HTMLInputElement>('details input[type="checkbox"]')[0]
      ?.element.click()
    await nextTick()
    expect(wrapper.find('button[aria-label="Clear search"]').exists()).toBe(
      false,
    )
    expect(document.activeElement).toBe(input.element)
  } finally {
    wrapper.unmount()
  }
})
