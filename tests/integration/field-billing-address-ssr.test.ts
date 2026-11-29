import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import BillingAddress from '../../examples/field/billing-address.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * field/billing-address is the executable native fieldset recipe
 * (docs/components/fieldset-spec.md). Sibling sections, one with a generated
 * base ID and one with an explicit base and a group error, must keep every
 * label and group reference inside their own section through SSR and
 * hydration, and a change to one section must leave the other untouched.
 */

const Siblings = defineComponent({
  setup: () => () => [
    h(BillingAddress),
    h(BillingAddress, {
      id: 'shipping',
      legend: 'Shipping address',
      groupError: true,
      cityError: true,
    }),
  ],
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

function parse(html: string): HTMLElement {
  const root = document.createElement('div')
  root.innerHTML = html
  return root
}

function fieldsets(root: ParentNode): HTMLFieldSetElement[] {
  return [...root.querySelectorAll('fieldset')]
}

/** Every ID referenced from `attribute` on `element`, in order. */
function references(element: Element, attribute: string): string[] {
  return (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean)
}

/**
 * Each section's group and field references resolve to elements inside that
 * same section, with no duplicates and no references to missing messages.
 */
function expectSelfContained(root: HTMLElement): void {
  const ids = [...root.querySelectorAll('[id]')].map((element) => element.id)
  expect(new Set(ids).size, 'IDs are unique across sections').toBe(ids.length)

  for (const fieldset of fieldsets(root)) {
    const section = fieldset.closest('form')
    expect(section).not.toBeNull()
    const inSection = (id: string) =>
      section?.querySelector(`[id="${CSS.escape(id)}"]`) !== null

    const describedBy = references(fieldset, 'aria-describedby')
    expect(new Set(describedBy).size).toBe(describedBy.length)
    expect(describedBy.every(inSection)).toBe(true)

    for (const label of fieldset.querySelectorAll('label[for]')) {
      expect(inSection(label.getAttribute('for') ?? '')).toBe(true)
    }
    for (const input of fieldset.querySelectorAll('input')) {
      expect(references(input, 'aria-describedby').every(inSection)).toBe(true)
    }
  }
}

describe('field/billing-address SSR and hydration', () => {
  it('server-renders sibling sections with their own names, messages, and IDs', async () => {
    await expectSsrHydration(Siblings, {
      assertServerHtml(html) {
        const root = parse(html)
        const [billing, shipping] = fieldsets(root)
        if (!billing || !shipping) throw new Error('Expected two fieldsets')

        expect(billing.querySelector('legend')?.textContent.trim()).toBe(
          'Billing address',
        )
        expect(shipping.querySelector('legend')?.textContent.trim()).toBe(
          'Shipping address',
        )

        // The explicit base sets the fieldset ID and its message IDs.
        expect(shipping.id).toBe('shipping')
        expect(references(shipping, 'aria-describedby')).toEqual([
          'shipping-hint',
          'shipping-error',
        ])
        expect(shipping.getAttribute('aria-invalid')).toBe('true')

        // The generated base differs and carries only the hint.
        expect(billing.id).toBeTruthy()
        expect(billing.id).not.toBe('shipping')
        expect(references(billing, 'aria-describedby')).toEqual([
          `${billing.id}-hint`,
        ])
        expect(billing.hasAttribute('aria-invalid')).toBe(false)

        // The field-specific error belongs to the shipping city input only.
        const cityInputs = [
          billing.querySelector('input[name="city"]'),
          shipping.querySelector('input[name="city"]'),
        ]
        expect(cityInputs[0]?.getAttribute('aria-invalid')).toBeNull()
        expect(cityInputs[1]?.getAttribute('aria-invalid')).toBe('true')

        expectSelfContained(root)
      },
    })
  })

  it('updates one hydrated section without touching its sibling', async () => {
    const html = await renderToString(createSSRApp(Siblings))
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.append(container)

    const app = createSSRApp(Siblings)
    app.mount(container)
    try {
      const [billing, shipping] = fieldsets(container)
      if (!billing || !shipping) throw new Error('Expected two fieldsets')
      const shippingBefore = shipping.outerHTML

      // Toggle the first section's group error through its preview control.
      const toggle = [...container.querySelectorAll('label')]
        .find((label) => label.textContent.trim() === 'Group error')
        ?.querySelector<HTMLElement>('input, button')
      if (!toggle) throw new Error('No Group error toggle')
      toggle.click()
      await nextTick()

      expect(references(billing, 'aria-describedby')).toEqual([
        `${billing.id}-hint`,
        `${billing.id}-error`,
      ])
      expect(billing.getAttribute('aria-invalid')).toBe('true')
      expect(
        document.getElementById(`${billing.id}-error`)?.textContent.trim(),
      ).toBe('Check the street and city together.')
      expect(shipping.outerHTML).toBe(shippingBefore)
      expectSelfContained(container)
    } finally {
      app.unmount()
      container.remove()
    }
  })

  it('lists caller description IDs first and drops duplicates', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          setup: () => () =>
            h(BillingAddress, {
              id: 'billing',
              describedby: ' invoice-note  billing-hint ',
            }),
        }),
      ),
    )
    const fieldset = fieldsets(parse(html))[0]
    expect(fieldset && references(fieldset, 'aria-describedby')).toEqual([
      'invoice-note',
      'billing-hint',
    ])
  })
})
