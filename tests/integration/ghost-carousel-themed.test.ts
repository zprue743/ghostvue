import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'

import {
  GhostCarousel,
  type GhostCarouselExposed,
} from '../../packages/themes/src/ghost-carousel'

const slides = [
  { value: 'moss', label: 'Moss' },
  { value: 'clay', label: 'Clay' },
]

describe('themed GhostCarousel', () => {
  it('forwards props, attributes, slots, events and methods', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(GhostCarousel, {
      props: {
        slides,
        defaultValue: 'clay',
        loop: true,
        autoplay: 6000,
        messages: { next: 'Another' },
        'onUpdate:modelValue': onUpdate,
      },
      attrs: { class: 'mine', 'aria-label': 'Colors' },
      slots: {
        slide: ({ slide }: { slide: { label: string } }) => h('i', slide.label),
      },
    })
    const root = wrapper.get('.ghost-themed-scope > .ghost-carousel')
    expect(root.classes()).toContain('mine')
    expect(root.attributes('aria-label')).toBe('Colors')
    expect(root.get('[data-current] i').text()).toBe('Clay')
    expect(root.find('[data-part=play]').exists()).toBe(true)
    const exposed = wrapper.vm as unknown as GhostCarouselExposed
    expect(exposed.element).toBe(root.element)

    await root.get('[aria-label=Another]').trigger('click')
    expect(root.get('[data-current] i').text()).toBe('Moss')
    exposed.previous()
    exposed.next()
    expect(onUpdate.mock.calls.flat()).toEqual(['moss', 'clay', 'clay'])
  })
})
