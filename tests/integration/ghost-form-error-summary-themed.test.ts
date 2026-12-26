import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFormErrorSummary,
  GhostInput,
  type GhostFormErrorSummaryExposed,
  type GhostFormErrorSummarySelectPayload,
  type GhostFormErrorSummarySlotProps,
} from '../../packages/themes/src/index'
import type { StandardSchemaV1 } from '../../packages/vue/src/ghost-form'
import GhostForm from '../../packages/vue/src/GhostForm.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

const schema: StandardSchemaV1 = {
  '~standard': { version: 1, vendor: 'test', validate: (value) => ({ value }) },
}

const initialIssues = [
  { message: 'Not on this page.', path: ['step'] },
  { message: 'Enter an email.', path: ['email'] },
  { message: 'The link has expired.' },
  { message: 'Enter a name.', path: ['name'] },
]

function field(name: string) {
  return h(GhostField, { name, id: name }, () => [
    h(GhostFieldControl, null, {
      default: (slot: Record<string, unknown>) => h(GhostInput, { ...slot }),
    }),
    h(GhostFieldError),
  ])
}

function form(
  summary: Record<string, unknown> = {},
  slots: Record<
    string,
    (props: GhostFormErrorSummarySlotProps) => unknown
  > = {},
) {
  return h(GhostForm, { schema, values: {}, initialIssues }, () => [
    h(GhostFormErrorSummary, summary, slots),
    field('name'),
    field('email'),
  ])
}

describe('themed GhostFormErrorSummary', () => {
  it('passes attributes, props and the event on', async () => {
    const onSelect =
      vi.fn<(payload: GhostFormErrorSummarySelectPayload) => void>()
    const wrapper = mount(() =>
      form({
        id: 'problems',
        class: 'mine',
        headingLevel: 4,
        messages: { title: (count: number) => `${String(count)} problems` },
        onSelect,
      }),
    )
    await flushPromises()
    const root = wrapper.get('#problems')
    expect(root.classes()).toEqual(['mine', 'ghost-form-error-summary'])
    expect(root.get('h4').text()).toBe('4 problems')
    await root.get('button[data-part="link"]').trigger('click')
    expect(onSelect).toHaveBeenCalledOnce()
    expect(onSelect.mock.calls[0]?.[0].item.path).toBe('step')
    wrapper.unmount()
  })

  it('shows an entry without a field as text when nobody listens', async () => {
    const wrapper = mount(() => form())
    await flushPromises()
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.findAll('[data-part="item"]')).toHaveLength(4)
    wrapper.unmount()
  })

  it('exposes the root and its methods, and passes the slot on', async () => {
    const exposed = ref<GhostFormErrorSummaryExposed | null>(null)
    const wrapper = mount(
      () =>
        form(
          { ref: exposed },
          {
            default: ({ items }: GhostFormErrorSummarySlotProps) =>
              h('p', { class: 'own' }, String(items.length)),
          },
        ),
      { attachTo: document.body },
    )
    await flushPromises()
    expect(wrapper.get('.own').text()).toBe('4')
    const root = wrapper.get('.ghost-form-error-summary').element
    expect(exposed.value?.element).toBe(root)
    exposed.value?.focus()
    expect(document.activeElement).toBe(root)
    expect(exposed.value?.focusItem('email')).toBe(true)
    expect(document.activeElement?.id).toBe('email')
    expect(exposed.value?.focusItem('step')).toBe(false)
    wrapper.unmount()
  })

  it('renders text in issue order on the server and links after hydration', async () => {
    const messages = (root: ParentNode) =>
      [...root.querySelectorAll('[data-part="item"]')].map(
        (item) => item.textContent,
      )
    await expectSsrHydration(defineComponent({ render: () => form() }), {
      assertServerHtml(html) {
        const root = new DOMParser().parseFromString(html, 'text/html')
        expect(messages(root)).toEqual([
          'The link has expired.',
          'Not on this page.',
          'Enter an email.',
          'Enter a name.',
        ])
        expect(root.querySelector('a')).toBeNull()
      },
    })

    const wrapper = mount(() => form())
    await flushPromises()
    expect(messages(wrapper.element as Element)).toEqual([
      'The link has expired.',
      'Enter a name.',
      'Enter an email.',
      'Not on this page.',
    ])
    expect(wrapper.findAll('a').map((a) => a.attributes('href'))).toEqual([
      '#name',
      '#email',
    ])
    wrapper.unmount()
  })
})
