import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type Component, type VNode } from 'vue'

import ScopedCommentRootConsumer from './fixtures/ScopedCommentRootConsumer.vue'
import ScopedWrapperConsumer from './fixtures/ScopedWrapperConsumer.vue'
import { GhostAvatar } from './ghost-avatar'
import { GhostBadge } from './ghost-badge'
import { GhostButton } from './ghost-button'
import { GhostCheckbox } from './ghost-checkbox'
import { GhostCheckboxGroup } from './ghost-checkbox-group'
import { GhostCodeBlock } from './ghost-code-block'
import { GhostDataTable } from './ghost-data-table'
import { GhostDataTablePreset } from './ghost-data-table-preset'
import { GhostDataTableTable } from './ghost-data-table-table'
import { GhostField } from './ghost-field'
import { GhostInput } from './ghost-input'
import { GhostInteractiveSurface } from './ghost-interactive-surface'
import { GhostKbd } from './ghost-kbd'
import { GhostLink } from './ghost-link'
import { GhostMenubar } from './ghost-menubar'
import { GhostPagination } from './ghost-pagination'
import { GhostProgress } from './ghost-progress'
import { GhostRadioGroup } from './ghost-radio-group'
import { GhostSeparator } from './ghost-separator'
import { GhostSlider } from './ghost-slider'
import { GhostSpinner } from './ghost-spinner'
import { GhostStepper } from './ghost-stepper'
import { GhostSwitch } from './ghost-switch'
import { GhostTable } from './ghost-table'
import { GhostTextarea } from './ghost-textarea'
import { GhostToolbar } from './ghost-toolbar'

const consumerScope = 'data-v-consumer'

/**
 * Mounts `component` with `class="target"` from a parent that carries a scope
 * id the same way a compiled `<style scoped>` SFC does (`__scopeId`).
 * `wrap` supplies the context a part needs, such as its DataTable root.
 */
function mountFromScopedParent(
  component: Component,
  props: Record<string, unknown> = {},
  wrap: (child: () => VNode) => VNode = (child) => child(),
) {
  return mount(
    defineComponent({
      __scopeId: consumerScope,
      setup: () => () =>
        h('div', [wrap(() => h(component, { ...props, class: 'target' }))]),
    }),
    { attachTo: document.body },
  )
}

// DataTable parts throw outside a DataTable root, so they mount inside one.
function insideDataTable(child: () => VNode): VNode {
  return h(
    GhostDataTable,
    {
      data: [],
      columns: [],
      getRowId: (_row: unknown, index: number) => String(index),
    },
    { default: child },
  )
}

const wrappers: [
  string,
  Component,
  Record<string, unknown>,
  ((child: () => VNode) => VNode)?,
][] = [
  ['GhostAvatar', GhostAvatar, { name: 'Ada Lovelace' }],
  ['GhostBadge', GhostBadge, {}],
  ['GhostButton', GhostButton, {}],
  ['GhostCheckbox', GhostCheckbox, { 'aria-label': 'Agree' }],
  ['GhostCheckboxGroup', GhostCheckboxGroup, {}],
  ['GhostCodeBlock', GhostCodeBlock, { code: 'pnpm add ghostvue' }],
  [
    'GhostDataTablePreset',
    GhostDataTablePreset,
    { columns: [] },
    insideDataTable,
  ],
  [
    'GhostDataTableTable',
    GhostDataTableTable,
    { columns: [] },
    insideDataTable,
  ],
  ['GhostField', GhostField, {}],
  ['GhostInput', GhostInput, { 'aria-label': 'Name' }],
  ['GhostInteractiveSurface', GhostInteractiveSurface, {}],
  ['GhostKbd', GhostKbd, {}],
  ['GhostLink', GhostLink, { href: '/docs' }],
  ['GhostMenubar', GhostMenubar, {}],
  ['GhostPagination', GhostPagination, { pageCount: 3 }],
  ['GhostProgress', GhostProgress, { value: 40, 'aria-label': 'Upload' }],
  ['GhostRadioGroup', GhostRadioGroup, {}],
  ['GhostSeparator', GhostSeparator, {}],
  ['GhostSlider', GhostSlider, { 'aria-label': 'Volume' }],
  ['GhostSpinner', GhostSpinner, {}],
  ['GhostStepper', GhostStepper, { steps: [{ value: 'a', label: 'A' }] }],
  ['GhostSwitch', GhostSwitch, { 'aria-label': 'Wi-Fi' }],
  ['GhostTable', GhostTable, {}],
  ['GhostTextarea', GhostTextarea, { 'aria-label': 'Notes' }],
  ['GhostToolbar', GhostToolbar, { 'aria-label': 'Format' }],
]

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

  it.each(wrappers)(
    '%s forwards the scope id with class',
    (_, c, props, wrap) => {
      const wrapper = mountFromScopedParent(c, props, wrap)
      const target = wrapper.get('.target').element
      expect(target.closest('.ghost-themed-scope')).not.toBeNull()
      expect(target.classList.contains('ghost-themed-scope')).toBe(false)
      expect(target.hasAttribute(consumerScope)).toBe(true)
      wrapper.unmount()
    },
  )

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
