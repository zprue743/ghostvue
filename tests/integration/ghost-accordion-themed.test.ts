import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import {
  GhostAccordion as GhostHeadlessAccordion,
  GhostAccordionContent as GhostHeadlessAccordionContent,
  GhostAccordionItem as GhostHeadlessAccordionItem,
  GhostAccordionTrigger as GhostHeadlessAccordionTrigger,
} from '../../packages/vue/src/index'

import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
  type GhostAccordionContentExposed,
  type GhostAccordionExposed,
  type GhostAccordionTriggerExposed,
} from '../../packages/themes/src/index'

describe('themed GhostAccordion', () => {
  it('exposes the inner trigger through the themed trigger wrapper', () => {
    const triggerRef = ref<GhostAccordionTriggerExposed | null>(null)
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostAccordion,
          { type: 'single' },
          {
            default: () =>
              h(GhostAccordionItem, { value: 'lane' }, () => [
                h(
                  GhostAccordionTrigger,
                  { ref: triggerRef, 'data-themed': '' },
                  () => 'Lane schedule',
                ),
                h(GhostAccordionContent, null, () => 'Cutoff times'),
              ]),
          },
        ),
    })
    const wrapper = mount(host)
    const exposed = triggerRef.value
    expect(exposed?.element).toBe(wrapper.get('[data-part="trigger"]').element)
    wrapper.unmount()
    expect(exposed?.element).toBeNull()
  })

  it('forwards the exposed members of the themed root and content', () => {
    const rootRef = ref<GhostAccordionExposed | null>(null)
    const contentRef = ref<GhostAccordionContentExposed | null>(null)
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostAccordion,
          { ref: rootRef, type: 'single', defaultValue: 'lane' },
          {
            default: () =>
              h(GhostAccordionItem, { value: 'lane' }, () => [
                h(GhostAccordionTrigger, null, () => 'Lane schedule'),
                h(
                  GhostAccordionContent,
                  { ref: contentRef, tabindex: -1 },
                  () => 'Cutoff times',
                ),
              ]),
          },
        ),
    })
    const wrapper = mount(host, { attachTo: document.body })
    const root = rootRef.value
    const content = contentRef.value
    const trigger = wrapper.get('[data-part="trigger"]').element
    const panel = wrapper.get('[data-part="content"]').element

    expect(root?.element).toBe(wrapper.get('.ghost-accordion').element)
    root?.focus()
    expect(document.activeElement).toBe(trigger)
    root?.blur()
    expect(document.activeElement).not.toBe(trigger)

    expect(content?.element).toBe(panel)
    content?.focus()
    expect(document.activeElement).toBe(panel)
    content?.blur()
    expect(document.activeElement).not.toBe(panel)

    wrapper.unmount()
    expect(root?.element).toBeNull()
    expect(content?.element).toBeNull()
  })

  it('marks the themed root and items with data-themed and merges consumer class/style', () => {
    const wrapper = mount(GhostAccordion, {
      props: { type: 'single' },
      attrs: { class: 'consumer-root', style: 'max-width: 20rem' },
      slots: {
        default: () =>
          h(
            GhostAccordionItem,
            { value: 'lane', class: 'consumer-item' },
            () => [
              h(GhostAccordionTrigger, null, () => 'Lane schedule'),
              h(GhostAccordionContent, null, () => 'Cutoff times'),
            ],
          ),
      },
    })

    const root = wrapper.get('.ghost-accordion')
    expect(root.attributes('data-themed')).toBe('')
    expect(root.classes()).toContain('consumer-root')
    expect(root.attributes('style')).toContain('max-width: 20rem')

    const item = wrapper.get('.ghost-accordion-item')
    expect(item.attributes('data-themed')).toBe('')
    expect(item.classes()).toContain('consumer-item')
  })

  it('leaves the headless accordion without the visual opt-in marker', () => {
    const wrapper = mount(GhostHeadlessAccordion, {
      props: { type: 'single' },
      slots: {
        default: () =>
          h(GhostHeadlessAccordionItem, { value: 'lane' }, () => [
            h(GhostHeadlessAccordionTrigger, null, () => 'Lane schedule'),
            h(GhostHeadlessAccordionContent, null, () => 'Cutoff times'),
          ]),
      },
    })

    // Behavior hooks stay; nothing opts the instance into theme styling.
    expect(wrapper.get('.ghost-accordion').attributes()).toHaveProperty(
      'data-ghost-accordion',
    )
    expect(wrapper.find('[data-themed]').exists()).toBe(false)
  })
})

describe('ghost-accordion.css', () => {
  const css = readFileSync(
    resolve(process.cwd(), 'packages/themes/src/ghost-accordion.css'),
    'utf8',
  ).replace(/\/\*[\s\S]*?\*\//g, '')

  it('opts in only through theme scopes or data-themed, never behavior hooks', () => {
    expect(css).not.toMatch(/data-ghost-accordion/)

    const selectorLists = [...css.matchAll(/:where\(([^{]*)\)\s*\{/g)].map(
      (match) => match[1] ?? '',
    )
    expect(selectorLists.length).toBeGreaterThan(0)
    for (const list of selectorLists) {
      for (const selector of list.split(',').map((part) => part.trim())) {
        expect(selector).toMatch(
          /^(\.ghost-theme\s|\.ghost-themed-scope\s|\.ghost-accordion(-item)?\[data-themed\])/,
        )
      }
    }
  })
})
