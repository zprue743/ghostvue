import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it, vi } from 'vitest'

import {
  GhostStepper,
  type GhostStepperExposed,
} from '../../packages/themes/src/ghost-stepper'

const steps = [
  { value: 'cart', label: 'Cart', completed: true },
  { value: 'pay', label: 'Payment' },
  { value: 'done', label: 'Done' },
]

describe('themed GhostStepper', () => {
  it('omits data-size for md and never renders size as an attribute', () => {
    const wrapper = mount(GhostStepper, { props: { steps } })
    const root = wrapper.get('.ghost-themed-scope > nav.ghost-stepper')
    expect(root.attributes('data-size')).toBeUndefined()
    expect(root.attributes('size')).toBeUndefined()
    wrapper.unmount()
  })

  it.each(['sm', 'lg'] as const)('renders data-size="%s"', (size) => {
    const wrapper = mount(GhostStepper, { props: { steps, size } })
    const root = wrapper.get('.ghost-stepper')
    expect(root.attributes('data-size')).toBe(size)
    expect(root.attributes('size')).toBeUndefined()
    wrapper.unmount()
  })

  it('forwards behavior props, slots, attrs and v-model', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(GhostStepper, {
      props: {
        steps,
        modelValue: 'cart',
        ariaLabel: 'Checkout steps',
        orientation: 'vertical',
        'onUpdate:modelValue': onUpdate,
      },
      attrs: { class: 'checkout', 'data-testid': 'checkout' },
      slots: { indicator: () => h('b', '•') },
    })
    const root = wrapper.get('nav')
    expect(root.attributes('aria-label')).toBe('Checkout steps')
    expect(root.attributes('data-orientation')).toBe('vertical')
    expect(root.attributes('data-testid')).toBe('checkout')
    expect(root.classes()).toEqual(['ghost-stepper', 'checkout'])
    expect(wrapper.get('[data-part="indicator"]').text()).toBe('•')

    await wrapper.findAll('button')[1]?.trigger('click')
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith('pay')
    wrapper.unmount()
  })

  it('renders the status display when navigation is none', () => {
    const wrapper = mount(GhostStepper, {
      props: { steps, navigation: 'none', defaultValue: 'pay' },
    })
    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.get('[aria-current="step"]').text()).toContain('Payment')
    wrapper.unmount()
  })

  it('exposes the root element and delegates focus', () => {
    const wrapper = mount(GhostStepper, {
      props: { steps, modelValue: 'pay' },
      attachTo: document.body,
    })
    const exposed = wrapper.vm as unknown as GhostStepperExposed
    expect(exposed.element).toBe(wrapper.get('nav').element)
    exposed.focus()
    expect(document.activeElement?.textContent).toContain('Payment')
    exposed.blur()
    expect(document.activeElement).toBe(document.body)
    wrapper.unmount()
  })

  it('draws the check of a finished step and says that it is completed', () => {
    const wrapper = mount(GhostStepper, {
      props: {
        steps: [...steps, { value: 'x', label: 'X', invalid: true }],
        modelValue: 'pay',
      },
    })
    const circles = wrapper.findAll('.ghost-stepper-indicator')
    expect(circles.map((circle) => circle.text())).toEqual(['', '2', '3', '!'])
    expect(circles[0]?.find('.ghost-stepper-check').exists()).toBe(true)
    expect(wrapper.findAll('.ghost-stepper-check')).toHaveLength(1)
    expect(wrapper.get('.ghost-stepper-trigger').text()).toContain('Completed')
    wrapper.unmount()
  })

  it('leaves the check to an indicator slot', () => {
    const wrapper = mount(GhostStepper, {
      props: { steps, modelValue: 'pay' },
      slots: { indicator: () => h('b', '•') },
    })
    expect(wrapper.find('.ghost-stepper-check').exists()).toBe(false)
    wrapper.unmount()
  })
})
