import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, onTestFinished, vi } from 'vitest'

import GhostPagination from './GhostPagination.vue'
import type {
  GhostPaginationExposed,
  GhostPaginationProps,
} from './ghost-pagination'

describe('GhostPagination', () => {
  it('renders a navigation landmark with numbered pages', () => {
    const wrapper = mount(GhostPagination, {
      props: { pageCount: 5, defaultPage: 2 },
    })

    const nav = wrapper.get('nav')
    expect(nav.attributes('aria-label')).toBe('Pagination')
    expect(nav.classes()).toContain('ghost-pagination')
    expect(nav.attributes('data-ghost-pagination')).toBe('')

    const current = wrapper.get('button[aria-current="page"]')
    expect(current.text()).toBe('2')
    expect(current.attributes('aria-disabled')).toBeUndefined()
    expect(current.attributes('data-disabled')).toBeUndefined()
    expect(wrapper.findAll('button')).toHaveLength(9)
  })

  it('marks edge controls aria-disabled without removing them from the tab order', () => {
    const wrapper = mount(GhostPagination, {
      props: { pageCount: 8, defaultPage: 1 },
    })

    expect(wrapper.get('[data-part="first"]').attributes('aria-disabled')).toBe(
      'true',
    )
    expect(wrapper.get('[data-part="previous"]').attributes('disabled')).toBe(
      undefined,
    )
    expect(
      wrapper.get('[data-part="next"]').attributes('aria-disabled'),
    ).toBeUndefined()
  })

  it('emits update:modelValue when uncontrolled', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(GhostPagination, {
      props: { pageCount: 5, defaultPage: 2 },
      attrs: { 'onUpdate:modelValue': onUpdate },
    })

    await wrapper.get('[data-part="next"]').trigger('click')
    expect(onUpdate).toHaveBeenCalledWith(3)
    expect(wrapper.get('button[aria-current="page"]').text()).toBe('3')
  })

  it('supports controlled v-model without rewriting until the parent updates', async () => {
    const page = ref(2)
    const wrapper = mount({
      setup() {
        return () =>
          h(GhostPagination, {
            pageCount: 5,
            modelValue: page.value,
            'onUpdate:modelValue': (next: number) => {
              page.value = next
            },
          })
      },
    })

    await wrapper.get('[data-part="next"]').trigger('click')
    await nextTick()
    expect(wrapper.get('button[aria-current="page"]').text()).toBe('3')
  })

  describe('keyboard focus', () => {
    function mountFocusable(
      props: Partial<GhostPaginationProps> & { pageCount: number },
    ) {
      const outside = document.createElement('button')
      document.body.append(outside)
      const wrapper = mount(GhostPagination, {
        attachTo: document.body,
        props,
      })
      onTestFinished(() => {
        wrapper.unmount()
        outside.remove()
      })
      const focus = (selector: string): HTMLElement => {
        const button = wrapper.get<HTMLElement>(selector).element
        button.focus()
        expect(document.activeElement).toBe(button)
        return button
      }
      /** What a browser does with focus on a button that becomes disabled. */
      const disable = async (): Promise<void> => {
        await wrapper.setProps({ disabled: true })
        const active = document.activeElement
        if (active instanceof HTMLButtonElement && active.disabled) {
          active.blur()
        }
        expect(document.activeElement).toBe(document.body)
      }
      return { wrapper, outside, focus, disable }
    }

    it('returns to the same control after the pagination was disabled', async () => {
      const { wrapper, focus, disable } = mountFocusable({
        pageCount: 5,
        defaultPage: 2,
      })
      const next = focus('[data-part="next"]')
      await disable()
      expect(next.hasAttribute('disabled')).toBe(true)
      await wrapper.setProps({ pageCount: 6 })
      expect(document.activeElement).toBe(document.body)

      await wrapper.setProps({ disabled: false })
      expect(document.activeElement).toBe(next)
    })

    it('does not take focus back after it moved elsewhere while disabled', async () => {
      const { wrapper, outside, focus, disable } = mountFocusable({
        pageCount: 5,
      })
      focus('[data-part="next"]')
      await disable()
      outside.focus()
      await wrapper.setProps({ disabled: false })
      expect(document.activeElement).toBe(outside)

      // Leaving that element later must not bring the old control back.
      focus('[data-part="next"]')
      await disable()
      outside.focus()
      outside.blur()
      await wrapper.setProps({ disabled: false })
      expect(document.activeElement).toBe(document.body)
    })

    it('moves to the current page when the focused page goes away', async () => {
      const { wrapper, focus } = mountFocusable({
        pageCount: 5,
        defaultPage: 5,
      })
      focus('[aria-label="Page 5"]')
      await wrapper.setProps({ pageCount: 3 })
      expect(document.activeElement).toBe(
        wrapper.get('[aria-label="Page 3"]').element,
      )
      expect(document.activeElement?.getAttribute('aria-current')).toBe('page')
    })

    it('moves to the current page when the focused page goes away while disabled', async () => {
      const { wrapper, focus, disable } = mountFocusable({
        pageCount: 5,
        defaultPage: 5,
      })
      focus('[aria-label="Page 5"]')
      await disable()
      await wrapper.setProps({ pageCount: 2 })
      await wrapper.setProps({ disabled: false })
      expect(document.activeElement).toBe(
        wrapper.get('[aria-label="Page 2"]').element,
      )
    })

    it('leaves focus outside the pagination alone', async () => {
      const { wrapper, outside } = mountFocusable({ pageCount: 5 })
      outside.focus()
      await wrapper.setProps({ pageCount: 1 })
      expect(document.activeElement).toBe(outside)
      outside.blur()
      await wrapper.setProps({ disabled: true })
      await wrapper.setProps({ disabled: false, pageCount: 3 })
      expect(document.activeElement).toBe(document.body)
    })
  })

  it('exposes the navigation element and focus helpers', () => {
    const component = ref<GhostPaginationExposed | null>(null)
    const host = defineComponent({
      setup: () => () =>
        h(GhostPagination, {
          ref: component,
          pageCount: 3,
        }),
    })

    const wrapper = mount(host)
    const nav = wrapper.get('nav').element
    expect(component.value?.element).toBe(nav)
    wrapper.unmount()
  })

  it('renders deterministic markup on the server', async () => {
    const html = await renderToString(
      h(GhostPagination, { pageCount: 3, defaultPage: 2 }),
    )
    expect(html).toContain('aria-current')
    expect(html).toContain('role="list"')
  })
})
