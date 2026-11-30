import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import MultiSortInvoices from '../../examples/data-table/multi-sort-invoices.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * Themed entry point for multi-column sorting (approved decision Q4): every
 * activation adds or cycles a column without a modifier, and the app-provided
 * Clear sorting button calls clearSorting().
 */

type Wrapper = ReturnType<typeof mount<typeof MultiSortInvoices>>

afterEach(() => {
  document.body.innerHTML = ''
})

function mountExample(): Wrapper {
  return mount(MultiSortInvoices, { attachTo: document.body })
}

function sortButton(wrapper: Wrapper, label: string) {
  const button = wrapper
    .findAll('button[data-part="sort-button"]')
    .find(
      (candidate) =>
        candidate.element.firstChild?.textContent?.trim() === label,
    )
  if (!button) throw new Error(`No sort button ${label}`)
  return button
}

function header(wrapper: Wrapper, label: string): HTMLElement {
  const th = sortButton(wrapper, label).element.closest('th')
  if (!th) throw new Error(`No header for ${label}`)
  return th
}

function describedBy(wrapper: Wrapper, label: string): string {
  const id = sortButton(wrapper, label).attributes('aria-describedby') ?? ''
  return document.getElementById(id)?.textContent ?? ''
}

function invoiceIds(wrapper: Wrapper): string[] {
  return wrapper
    .findAll('tbody tr')
    .map((row) => row.findAll('td')[0]?.text() ?? '')
}

describe('data-table/multi-sort-invoices example', () => {
  it('opens sorted by status, then the largest amount, with rank on the buttons', () => {
    const wrapper = mountExample()
    expect(invoiceIds(wrapper)).toEqual([
      'INV-1048',
      'INV-1045',
      'INV-1047',
      'INV-1043',
      'INV-1044',
      'INV-1046',
    ])
    expect(header(wrapper, 'Status').getAttribute('aria-sort')).toBe(
      'ascending',
    )
    expect(header(wrapper, 'Amount').hasAttribute('aria-sort')).toBe(false)
    expect(header(wrapper, 'Amount').dataset['sortPriority']).toBe('2')
    expect(describedBy(wrapper, 'Amount')).toBe(
      'Sorted descending, priority 2 of 2',
    )
    // The themed shell wraps the same headless markup.
    expect(wrapper.find('.ghost-data-table[data-themed]').exists()).toBe(true)
    expect(wrapper.find('[data-part="sort-status"]').text()).toBe('')
  })

  it('adds a column on a plain click and clears every sort from the visible button', async () => {
    const wrapper = mountExample()
    await sortButton(wrapper, 'Customer').trigger('click')
    expect(header(wrapper, 'Customer').dataset['sortPriority']).toBe('3')
    expect(header(wrapper, 'Status').getAttribute('aria-sort')).toBe(
      'ascending',
    )
    expect(wrapper.find('[data-part="sort-status"]').text()).toBe(
      'Sorted by Status ascending (1), then Amount descending (2), then Customer ascending (3).',
    )

    const clear = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Clear sorting')
    await clear?.trigger('click')
    expect(wrapper.findAll('th[data-sort]')).toHaveLength(0)
    expect(wrapper.find('[data-part="sort-status"]').text()).toBe(
      'Sorting cleared.',
    )
  })

  it('hydrates two active sorts without mismatches or an announcement', async () => {
    await expectSsrHydration(MultiSortInvoices, {
      assertServerHtml(html) {
        expect(html.match(/aria-sort=/g)).toHaveLength(1)
        expect(html).toContain('data-sort-priority="2"')
        expect(html).toContain('Sorted descending, priority 2 of 2')
        // The live region renders empty: only Vue fragment markers inside.
        expect(html).toMatch(
          /aria-live="polite"[^>]*>(?:<!--\[-->)?(?:<!--\]-->)?<\/span>/,
        )
      },
    })
  })
})
