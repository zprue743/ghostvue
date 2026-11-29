import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it, vi } from 'vitest'

import BillingAddress from '../../examples/field/billing-address.vue'
import HeadlessAddress from '../../examples/field/billing-address-headless.vue'
import { collectElementIds, expectSsrHydration } from '../support/ssr-hydration'

it('keeps each headless fieldset associated with its own hint through hydration', async () => {
  const siblings = defineComponent({
    render: () => h('div', [h(HeadlessAddress), h(HeadlessAddress)]),
  })
  await expectSsrHydration(siblings, {
    assertServerHtml(html) {
      const root = new DOMParser().parseFromString(html, 'text/html')
      const groups = [...root.querySelectorAll('fieldset')]
      expect(groups).toHaveLength(2)
      for (const group of groups) {
        const id = group.getAttribute('aria-describedby')
        expect(id).toBeTruthy()
        expect(id && root.getElementById(id)).toBe(group.querySelector('p'))
      }
    },
  })
})

it('hydrates independent generated and caller-named fieldsets with live message references', async () => {
  const shippingName = 'Shipping address'
  const root = defineComponent({
    setup() {
      return () =>
        h('div', [
          h(BillingAddress),
          h('span', { id: 'delivery-name' }, shippingName),
          h('p', { id: 'delivery-note' }, 'Use the delivery instructions.'),
          h(BillingAddress, {
            id: 'shipping',
            legend: shippingName,
            labelledBy: 'delivery-name',
            describedBy: ' delivery-note  ship-hint  ship-error ',
            hintId: 'ship-hint',
            errorId: 'ship-error',
            cityId: 'shipping-city',
            initialGroupError: true,
          }),
        ])
    },
  })
  const server = await renderToString(createSSRApp(root))
  const host = document.createElement('div')
  host.innerHTML = server
  document.body.append(host)
  const app = createSSRApp(root)
  const warn = vi.spyOn(console, 'warn')
  const error = vi.spyOn(console, 'error')
  try {
    const ids = collectElementIds(host)
    expect(new Set(ids).size).toBe(ids.length)
    const sections =
      host.querySelectorAll<HTMLFieldSetElement>('form > fieldset')
    expect(sections).toHaveLength(2)
    const [billing, shipping] = sections
    if (!billing || !shipping)
      throw new Error('Expected both address fieldsets')
    expect(billing.id).toBeTruthy()
    expect(shipping.id).toBe('shipping')
    expect(shipping.getAttribute('aria-labelledby')).toBe('delivery-name')
    expect(shipping.getAttribute('aria-describedby')).toBe(
      'delivery-note ship-hint ship-error',
    )
    expect(shipping.querySelector('input[name="city"]')?.id).toBe(
      'shipping-city',
    )
    for (const section of sections) {
      for (const label of section.querySelectorAll('label'))
        expect(label.control && section.contains(label.control)).toBe(true)
      for (const el of [section, ...section.querySelectorAll('input')]) {
        const references = el.getAttribute('aria-describedby')?.split(' ')
        expect(references?.length).toBeGreaterThan(0)
        for (const id of references ?? [])
          expect(document.getElementById(id)).not.toBeNull()
      }
    }
    app.mount(host)
    await nextTick()
    expect(collectElementIds(host)).toEqual(ids)
    const toggles = host.querySelectorAll<HTMLInputElement>(
      '.address-recipe:last-child details:first-of-type input',
    )
    const groupToggle = toggles[1]
    expect(groupToggle?.checked).toBe(true)
    groupToggle?.click()
    await nextTick()
    expect(shipping.getAttribute('aria-describedby')).toBe(
      'delivery-note ship-hint',
    )
    expect(host.querySelector('#ship-error')).toBeNull()
    expect(billing.getAttribute('aria-describedby')).toBe(`${billing.id}-hint`)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  } finally {
    app.unmount()
    warn.mockRestore()
    error.mockRestore()
    host.remove()
  }
})
