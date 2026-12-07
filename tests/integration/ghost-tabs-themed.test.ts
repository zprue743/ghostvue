import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import {
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
  type GhostTabsContentExposed,
  type GhostTabsListExposed,
  type GhostTabsTriggerExposed,
} from '../../packages/themes/src/index'

describe('themed GhostTabs', () => {
  it('forwards v-model and orientation through the themed root', async () => {
    const selected = ref('billing')
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostTabs,
          {
            modelValue: selected.value,
            orientation: 'vertical',
            'onUpdate:modelValue': (value: string) => {
              selected.value = value
            },
          },
          {
            default: () => [
              h(GhostTabsList, null, () => [
                h(GhostTabsTrigger, { value: 'billing' }, () => 'Billing'),
                h(GhostTabsTrigger, { value: 'usage' }, () => 'Usage'),
              ]),
              h(GhostTabsContent, { value: 'billing' }, () => 'Billing panel'),
              h(GhostTabsContent, { value: 'usage' }, () => 'Usage panel'),
            ],
          },
        ),
    })
    const wrapper = mount(host)
    const list = wrapper.get('.ghost-tabs-list')
    expect(list.attributes('aria-orientation')).toBe('vertical')
    const triggers = wrapper.findAll('.ghost-tabs-trigger')
    await triggers[1]?.trigger('click')
    expect(selected.value).toBe('usage')
    wrapper.unmount()
  })

  it('exposes trigger and content elements through themed wrappers', () => {
    const listRef = ref<GhostTabsListExposed | null>(null)
    const triggerRef = ref<GhostTabsTriggerExposed | null>(null)
    const contentRef = ref<GhostTabsContentExposed | null>(null)
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostTabs,
          { defaultValue: 'one' },
          {
            default: () => [
              h(GhostTabsList, { ref: listRef }, () =>
                h(
                  GhostTabsTrigger,
                  { ref: triggerRef, value: 'one' },
                  () => 'One',
                ),
              ),
              h(
                GhostTabsContent,
                { ref: contentRef, value: 'one' },
                () => 'Panel',
              ),
            ],
          },
        ),
    })
    const wrapper = mount(host)
    expect(triggerRef.value?.element).toBe(
      wrapper.get('.ghost-tabs-trigger').element,
    )
    expect(contentRef.value?.element).toBe(
      wrapper.get('.ghost-tabs-content').element,
    )
    triggerRef.value?.focus()
    triggerRef.value?.blur()
    contentRef.value?.focus()
    contentRef.value?.blur()
    listRef.value?.focus()
    wrapper.unmount()
  })

  it('exposes the tab list element through the public themed export', () => {
    const listRef = ref<GhostTabsListExposed | null>(null)
    const host = defineComponent({
      setup: () => () =>
        h(GhostTabs, null, {
          default: () => [
            h(GhostTabsList, { ref: listRef }, () =>
              h(GhostTabsTrigger, { value: 'one' }, () => 'One'),
            ),
            h(GhostTabsContent, { value: 'one' }, () => 'Panel'),
          ],
        }),
    })
    const wrapper = mount(host)
    const list = wrapper.get('.ghost-tabs-list')
    expect(listRef.value?.element).toBe(list.element)
    wrapper.unmount()
  })

  it('keeps the themed part hooks when consumers pass a class', () => {
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostTabs,
          { defaultValue: 'one' },
          {
            default: () => [
              h(GhostTabsList, { class: 'strip' }, () =>
                h(
                  GhostTabsTrigger,
                  { value: 'one', class: 'tab' },
                  () => 'One',
                ),
              ),
              h(
                GhostTabsContent,
                { value: 'one', class: 'panel' },
                () => 'Panel',
              ),
            ],
          },
        ),
    })
    const wrapper = mount(host)
    // The theme selects `.ghost-tabs-list[data-themed]` and friends, so a
    // consumer class must sit beside the part class rather than replace it.
    const list = wrapper.get('[role="tablist"]')
    expect(list.classes()).toEqual(['ghost-tabs-list', 'strip'])
    expect(list.attributes('data-themed')).toBe('')
    const trigger = wrapper.get('[role="tab"]')
    expect(trigger.classes()).toEqual(['ghost-tabs-trigger', 'tab'])
    expect(trigger.attributes('data-themed')).toBe('')
    const panel = wrapper.get('[role="tabpanel"]')
    expect(panel.classes()).toEqual(['ghost-tabs-content', 'panel'])
    expect(panel.attributes('data-themed')).toBe('')
    wrapper.unmount()
  })

  it('logs GHOST122 once instead of the Vue fragment warning for class', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const vueWarnings: string[] = []
    try {
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(
              GhostTabs,
              { defaultValue: 'one', class: 'crew__tabs' },
              {
                default: () => [
                  h(GhostTabsList, null, () =>
                    h(GhostTabsTrigger, { value: 'one' }, () => 'One'),
                  ),
                  h(GhostTabsContent, { value: 'one' }, () => 'Panel'),
                ],
              },
            ),
        }),
        {
          global: {
            config: {
              warnHandler: (message) => {
                vueWarnings.push(message)
              },
            },
          },
        },
      )

      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.[0]).toContain(
        '[ghostvue GHOST122] GhostTabs renders no element, so the attributes passed to it (class) are dropped.',
      )
      expect(vueWarnings).toEqual([])
      expect(wrapper.find('.crew__tabs').exists()).toBe(false)
      wrapper.unmount()
    } finally {
      warn.mockRestore()
    }
  })

  describe('variant', () => {
    function mountPanel(panelProps: Record<string, unknown>) {
      return mount(
        defineComponent({
          setup: () => () =>
            h(
              GhostTabs,
              { defaultValue: 'pnpm' },
              {
                default: () => [
                  h(GhostTabsList, { 'aria-label': 'Package manager' }, () =>
                    h(GhostTabsTrigger, { value: 'pnpm' }, () => 'pnpm'),
                  ),
                  h(
                    GhostTabsContent,
                    { value: 'pnpm', ...panelProps },
                    () => 'pnpm add @ghostvue/themes',
                  ),
                ],
              },
            ),
        }),
      )
    }

    it('defaults to framed and renders no data-variant hook', () => {
      const wrapper = mountPanel({})
      const panel = wrapper.get('[role="tabpanel"]')
      expect(panel.attributes('data-variant')).toBeUndefined()
      expect(panel.attributes('variant')).toBeUndefined()
      expect(panel.attributes('data-themed')).toBe('')
      wrapper.unmount()
    })

    it('renders no data-variant hook for an explicit framed panel', () => {
      const wrapper = mountPanel({ variant: 'framed' })
      const panel = wrapper.get('[role="tabpanel"]')
      expect(panel.attributes('data-variant')).toBeUndefined()
      expect(panel.attributes('variant')).toBeUndefined()
      wrapper.unmount()
    })

    it('marks a plain panel with data-variant and keeps the tabpanel contract', () => {
      const wrapper = mountPanel({ variant: 'plain', class: 'panel' })
      const panel = wrapper.get('[role="tabpanel"]')
      const tab = wrapper.get('[role="tab"]')
      expect(panel.attributes('data-variant')).toBe('plain')
      expect(panel.attributes('variant')).toBeUndefined()
      expect(panel.attributes('data-themed')).toBe('')
      expect(panel.classes()).toEqual(['ghost-tabs-content', 'panel'])
      // The plain panel is still the APG panel tab stop.
      expect(panel.attributes('tabindex')).toBe('0')
      expect(panel.attributes('aria-labelledby')).toBe(tab.attributes('id'))
      wrapper.unmount()
    })
  })
})
