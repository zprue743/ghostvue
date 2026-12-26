import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'

import type { GhostTourStep } from '../../packages/vue/src'
import { GhostTour } from '../../packages/themes/src/ghost-tour'

const steps = [
  { value: 'a', title: 'First', description: 'About A.', picture: 'a.png' },
  { value: 'b', title: 'Second', description: 'About B.', picture: 'b.png' },
]

const surface = () => document.querySelector<HTMLElement>('.ghost-tour-content')
const press = async (name: string) => {
  surface()?.querySelector<HTMLElement>(`[data-part="${name}"]`)?.click()
  await nextTick()
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('themed GhostTour', () => {
  it('themes the portaled dialog, its buttons and the backdrop', async () => {
    const wrapper = mount(GhostTour, {
      attachTo: document.body,
      props: { steps, defaultOpen: true },
      attrs: { class: 'mine' },
    })
    await nextTick()
    expect([...(surface()?.classList ?? [])].sort()).toEqual([
      'ghost-dialog-content',
      'ghost-themed-scope',
      'ghost-tour-content',
      'mine',
    ])
    expect(surface()?.dataset['themed']).toBe('')
    expect(surface()?.querySelectorAll('.ghost-button')).toHaveLength(2)
    expect(
      document
        .querySelector('.ghost-tour-overlay')
        ?.getAttribute('data-themed'),
    ).toBe('')
    expect((wrapper.vm as unknown as { element: unknown }).element).toBe(
      surface(),
    )
    wrapper.unmount()
  })

  it('forwards props, the slot and events', async () => {
    const wrapper = mount(GhostTour, {
      attachTo: document.body,
      props: {
        steps,
        defaultOpen: true,
        defaultValue: 'a',
        messages: { finish: 'Close' },
      },
      slots: {
        default: ({ step }: { step: GhostTourStep & { picture?: string } }) =>
          h('img', { src: step.picture }),
      },
    })
    await nextTick()
    await press('next')
    expect(surface()?.querySelector('img')?.getAttribute('src')).toBe('b.png')
    expect(surface()?.querySelector('[data-part="next"]')?.textContent).toBe(
      'Close',
    )
    await press('next')
    expect(wrapper.emitted()).toMatchObject({
      'update:modelValue': [['b']],
      finish: [[]],
      'update:open': [[false]],
    })
    await wrapper.setProps({ open: true })
    await press('skip')
    expect(wrapper.emitted('dismiss')).toEqual([[{ value: 'a' }]])
    wrapper.unmount()
  })
})
