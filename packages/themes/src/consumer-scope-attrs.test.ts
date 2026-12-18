import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import ScopedCommentRootConsumer from './fixtures/ScopedCommentRootConsumer.vue'
import ScopedWrapperConsumer from './fixtures/ScopedWrapperConsumer.vue'
import { GhostAccordion } from './ghost-accordion'
import { GhostAccordionContent } from './ghost-accordion-content'
import { GhostAccordionItem } from './ghost-accordion-item'
import { GhostAccordionTrigger } from './ghost-accordion-trigger'
import { GhostButton } from './ghost-button'
import { GhostRadioGroup } from './ghost-radio-group'

const consumerScope = 'data-v-consumer'

// How Vue's scope ids reach the class target. That every themed wrapper
// forwards them is checked in `themed-scope-wrapper.test.ts`, over the wrapper
// list it derives from the source.
describe('consumer scope ids on themed wrapper roots', () => {
  beforeEach(() => {
    // jsdom has no matchMedia; GhostInteractiveSurface reads reduced motion.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('puts a compiled SFC scope id on the element that receives class', () => {
    const wrapper = mount(ScopedWrapperConsumer, { attachTo: document.body })
    // Read the id the SFC compiler generated instead of predicting its hash.
    const scopeId = wrapper
      .get('.layout')
      .element.getAttributeNames()
      .find((name) => name.startsWith('data-v-'))
    // Guards the Vue fields the forwarding relies on (`vnode.scopeId`,
    // `subTree`): if a Vue release stops populating them, this fails.
    if (!scopeId) throw new Error('Expected the compiled SFC scope id')

    for (const selector of ['.plans', '.save', '.grid']) {
      const target = wrapper.get(selector).element
      expect(target.hasAttribute(scopeId), selector).toBe(true)
      // The recipe node keeps the attribute Vue already gave it.
      expect(
        target.closest('.ghost-themed-scope')?.hasAttribute(scopeId),
        selector,
      ).toBe(true)
    }
    wrapper.unmount()
  })

  it('passes the scope id through a compiled wrapper with a root comment', () => {
    // `CommentRootSave` keeps `<!-- … -->` beside its GhostButton, so a
    // development build gives it a dev root fragment instead of a plain root.
    const wrapper = mount(ScopedCommentRootConsumer, {
      attachTo: document.body,
    })
    const scopeId = wrapper
      .get('.layout')
      .element.getAttributeNames()
      .find((name) => name.startsWith('data-v-'))
    if (!scopeId) throw new Error('Expected the compiled SFC scope id')
    const save = wrapper.get('.save').element
    expect(save.closest('.ghost-themed-scope')?.hasAttribute(scopeId)).toBe(
      true,
    )
    expect(save.hasAttribute(scopeId)).toBe(true)
    wrapper.unmount()
  })

  it('carries every scope id Vue passes down a chain of single roots', () => {
    // `Outer` renders `Card` as its root, and `Card` renders the wrapper as
    // its root. Vue gives the outer node both ids, so the class target needs
    // both for either file's scoped rules to apply.
    const Card = defineComponent({
      __scopeId: 'data-v-card',
      setup: () => () => h(GhostRadioGroup, { class: 'target' }),
    })
    const Outer = defineComponent({
      __scopeId: 'data-v-outer',
      setup: () => () => h(Card),
    })
    const wrapper = mount(
      defineComponent({ setup: () => () => h('div', [h(Outer)]) }),
    )
    const target = wrapper.get('.target').element
    expect(target.hasAttribute('data-v-card')).toBe(true)
    expect(target.hasAttribute('data-v-outer')).toBe(true)
    wrapper.unmount()
  })

  it('adds nothing from a parent without a scope id or a non-root parent', () => {
    // `Card` scopes its own template, but the wrapper is not its root, so
    // `Card`'s parent id must not leak through.
    const Card = defineComponent({
      setup: () => () =>
        h('section', [h(GhostButton, { class: 'target' }, () => 'Save')]),
    })
    const wrapper = mount(
      defineComponent({
        __scopeId: 'data-v-page',
        setup: () => () => h(Card),
      }),
    )
    const target = wrapper.get('.target').element
    expect(
      target.getAttributeNames().filter((name) => name.startsWith('data-v-')),
    ).toEqual([])
    wrapper.unmount()
  })

  it('keeps the attribute after a parent re-render', async () => {
    const wrapper = mount(
      defineComponent({
        __scopeId: consumerScope,
        props: { label: { type: String, default: 'Save' } },
        setup: (props) => () =>
          h('div', [h(GhostButton, { class: 'target' }, () => props.label)]),
      }),
    )
    await wrapper.setProps({ label: 'Saved' })
    const target = wrapper.get('.target')
    expect(target.text()).toBe('Saved')
    expect(target.element.hasAttribute(consumerScope)).toBe(true)
    wrapper.unmount()
  })
})

describe('consumer scope ids on the themed accordion trigger', () => {
  // The headless trigger renders a heading root and puts `class` on the
  // button inside it. The themed trigger renders the headless one as its
  // root, so the consumer's id reaches the button through that chain.
  function accordion(): ReturnType<typeof h> {
    return h(GhostAccordion, null, () =>
      h(GhostAccordionItem, { value: 'one' }, () => [
        h(GhostAccordionTrigger, { class: 'target' }, () => 'Panel one'),
        h(GhostAccordionContent, null, () => 'Body one'),
      ]),
    )
  }

  it('puts the scope id on the button that receives class', () => {
    const wrapper = mount(
      defineComponent({
        __scopeId: consumerScope,
        setup: () => () => accordion(),
      }),
    )
    const target = wrapper.get('.target').element
    expect(target.tagName).toBe('BUTTON')
    expect(target.hasAttribute(consumerScope)).toBe(true)
    // The heading keeps the attribute Vue already gives the root.
    expect(
      target.closest('[data-part="header"]')?.hasAttribute(consumerScope),
    ).toBe(true)
    wrapper.unmount()
  })

  it('carries the ids of a component whose single root is the trigger', () => {
    const Trigger = defineComponent({
      __scopeId: 'data-v-trigger',
      setup: () => () =>
        h(GhostAccordionTrigger, { class: 'target' }, () => 'Panel one'),
    })
    const wrapper = mount(
      defineComponent({
        __scopeId: consumerScope,
        setup: () => () =>
          h(GhostAccordion, null, () =>
            h(GhostAccordionItem, { value: 'one' }, () => [
              h(Trigger),
              h(GhostAccordionContent, null, () => 'Body one'),
            ]),
          ),
      }),
    )
    const target = wrapper.get('.target').element
    expect(target.hasAttribute('data-v-trigger')).toBe(true)
    expect(target.hasAttribute(consumerScope)).toBe(true)
    wrapper.unmount()
  })
})
