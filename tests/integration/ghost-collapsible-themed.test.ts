import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import {
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
  type GhostCollapsibleContentExposed,
  type GhostCollapsibleTriggerExposed,
} from '../../packages/themes/src/index'

describe('themed GhostCollapsible', () => {
  it('exposes the inner trigger element through the themed trigger wrapper', async () => {
    const triggerRef = ref<GhostCollapsibleTriggerExposed | null>(null)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostCollapsible, null, {
            default: () => [
              h(
                GhostCollapsibleTrigger,
                { ref: triggerRef, 'data-themed': '' },
                () => 'Themed disclosure control',
              ),
              h(
                GhostCollapsibleContent,
                { 'data-themed': '' },
                () => 'Themed body',
              ),
            ],
          }),
      }),
    )

    expect(triggerRef.value?.element).toBe(
      wrapper.get('[data-part="trigger"]').element,
    )
    expect(wrapper.get('.ghost-collapsible-trigger')).toBeTruthy()

    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()
    expect(wrapper.get('.ghost-collapsible-content').attributes('hidden')).toBe(
      undefined,
    )

    wrapper.unmount()
    expect(triggerRef.value?.element ?? null).toBeNull()
  })

  it('forwards open state through the themed root wrapper', () => {
    const host = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostCollapsible,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostCollapsibleTrigger, null, () => 'Themed open'),
                h(GhostCollapsibleContent, null, () => 'Starts open'),
              ],
            },
          ),
      }),
    )

    expect(
      host.get('[data-part="content"]').attributes('hidden'),
    ).toBeUndefined()
    host.unmount()
  })

  it('exposes content focus helpers through the themed content wrapper', () => {
    const contentRef = ref<GhostCollapsibleContentExposed | null>(null)
    const host = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostCollapsible,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostCollapsibleTrigger, null, () => 'Themed'),
                h(
                  GhostCollapsibleContent,
                  { ref: contentRef, tabindex: -1 },
                  () => 'Focusable themed panel',
                ),
              ],
            },
          ),
      }),
      { attachTo: document.body },
    )

    expect(contentRef.value?.element).toBe(
      host.get('[data-part="content"]').element,
    )
    contentRef.value?.focus()
    expect(document.activeElement).toBe(contentRef.value?.element)
    contentRef.value?.blur()
    host.unmount()
    expect(contentRef.value?.element ?? null).toBeNull()
  })

  describe('variant', () => {
    function mountContent(contentProps: Record<string, unknown>) {
      return mount(
        defineComponent({
          setup: () => () =>
            h(
              GhostCollapsible,
              { defaultOpen: true },
              {
                default: () => [
                  h(GhostCollapsibleTrigger, null, () => 'Build steps'),
                  h(GhostCollapsibleContent, contentProps, () => 'Steps'),
                ],
              },
            ),
        }),
      )
    }

    it('defaults to framed and renders no data-variant hook', () => {
      const host = mountContent({ 'data-themed': '' })
      const panel = host.get('[data-part="content"]')
      expect(panel.attributes('data-variant')).toBeUndefined()
      expect(panel.attributes('variant')).toBeUndefined()
      host.unmount()
    })

    it('renders no data-variant hook for an explicit framed panel', () => {
      const host = mountContent({ 'data-themed': '', variant: 'framed' })
      const panel = host.get('[data-part="content"]')
      expect(panel.attributes('data-variant')).toBeUndefined()
      expect(panel.attributes('variant')).toBeUndefined()
      host.unmount()
    })

    it('marks a plain panel with data-variant and keeps the disclosure wiring', async () => {
      const host = mountContent({ 'data-themed': '', variant: 'plain' })
      const panel = host.get('[data-part="content"]')
      const trigger = host.get('[data-part="trigger"]')
      expect(panel.attributes('data-variant')).toBe('plain')
      expect(panel.attributes('variant')).toBeUndefined()
      expect(panel.classes()).toContain('ghost-collapsible-content')
      // The plain frame keeps the themed animation shell, so the height motion
      // and deferred `hidden` stay the same as the framed panel's.
      expect(panel.find('[data-part="content-inner"]').exists()).toBe(true)
      expect(trigger.attributes('aria-controls')).toBe(panel.attributes('id'))
      expect(panel.attributes('aria-labelledby')).toBe(trigger.attributes('id'))

      await trigger.trigger('click')
      await flushPromises()
      expect(panel.attributes('data-state')).toBe('closed')
      expect(panel.attributes('data-variant')).toBe('plain')
      host.unmount()
    })
  })
})
