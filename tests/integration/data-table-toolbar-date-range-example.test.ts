import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { GhostDataTable } from '../../packages/themes/src/index'
import ToolbarDateRange from '../../examples/data-table/toolbar-date-range.vue'

type ExampleWrapper = ReturnType<typeof mount<typeof ToolbarDateRange>>

const allInvoices = [
  'INV-2058',
  'INV-2057',
  'INV-2056',
  'INV-2055',
  'INV-2054',
  'INV-2053',
  'INV-2052',
  'INV-2051',
]

function mountExample(): ExampleWrapper {
  return mount(ToolbarDateRange, { attachTo: document.body })
}

/** Invoice ids in the first cell of each data row; the empty state has none. */
function visibleInvoices(wrapper: ExampleWrapper): string[] {
  return wrapper
    .findAll('tbody tr > td:first-child')
    .map((cell) => cell.text())
    .filter((text) => text.startsWith('INV-'))
}

/** Finds a date field through its visible label, as a user would. */
function dateInput(wrapper: ExampleWrapper, label: string) {
  const labelElement = wrapper
    .findAll('label')
    .find((candidate) => candidate.text() === label)
  const id = labelElement?.attributes('for')
  if (!id) throw new Error(`No control is labelled "${label}"`)
  return wrapper.get<HTMLInputElement>(`input[id="${id}"]`)
}

/** Types a draft and commits it the way leaving the field does. */
async function typeDate(
  wrapper: ExampleWrapper,
  label: string,
  text: string,
): Promise<void> {
  const input = dateInput(wrapper, label)
  await input.setValue(text)
  await input.trigger('blur')
}

function button(wrapper: ExampleWrapper, name: string) {
  const match = wrapper
    .findAll('button')
    .find((candidate) => candidate.text() === name)
  if (!match) throw new Error(`No "${name}" button`)
  return match
}

async function apply(wrapper: ExampleWrapper): Promise<void> {
  await button(wrapper, 'Apply').trigger('click')
  await nextTick()
}

function status(wrapper: ExampleWrapper): string {
  return wrapper.get('[role="status"]').text().replace(/\s+/g, ' ')
}

function committedFilters(wrapper: ExampleWrapper): unknown[] {
  const events = wrapper
    .findComponent(GhostDataTable)
    .emitted('update:columnFilters')
  return (events ?? []).map(([filters]) => filters)
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('data-table/toolbar-date-range example', () => {
  it('renders labelled start and end controls in the toolbar end region', () => {
    const wrapper = mountExample()
    const toolbarEnd = wrapper.get('[data-part="toolbar-end"]')
    const group = toolbarEnd.get('[role="group"]')

    expect(
      document.getElementById(group.attributes('aria-labelledby') ?? '')
        ?.textContent,
    ).toContain('Issue date')
    expect(
      toolbarEnd.element.contains(dateInput(wrapper, 'Issued from').element),
    ).toBe(true)
    expect(
      toolbarEnd.element.contains(dateInput(wrapper, 'Issued to').element),
    ).toBe(true)
    // The example teaches the date range alone, so the preset's search is off.
    expect(wrapper.find('[data-part="search"]').exists()).toBe(false)
    expect(visibleInvoices(wrapper)).toEqual(allInvoices)
    expect(status(wrapper)).toBe('8 invoices, all issue dates')
  })

  it('keeps draft dates local until Apply commits them', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued from', '2026-11-14')
    await typeDate(wrapper, 'Issued to', '2026-11-24')
    expect(visibleInvoices(wrapper)).toEqual(allInvoices)
    expect(committedFilters(wrapper)).toEqual([])

    await apply(wrapper)
    expect(committedFilters(wrapper)).toEqual([
      [{ id: 'issued', value: { from: '2026-11-14', to: '2026-11-24' } }],
    ])
    // Both bounds are inclusive: the two Nov 14 invoices and Nov 24 stay.
    expect(visibleInvoices(wrapper)).toEqual([
      'INV-2056',
      'INV-2055',
      'INV-2054',
      'INV-2053',
    ])
    expect(status(wrapper)).toBe(
      '4 invoices, issued Nov 14, 2026 to Nov 24, 2026',
    )
  })

  it('matches a same-day range on that day only', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued from', '2026-11-14')
    await typeDate(wrapper, 'Issued to', '2026-11-14')
    await apply(wrapper)

    expect(visibleInvoices(wrapper)).toEqual(['INV-2054', 'INV-2053'])
    expect(status(wrapper)).toBe('2 invoices, issued Nov 14, 2026')
  })

  it('treats a missing start or end as an open-ended range', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued from', '2026-11-24')
    await apply(wrapper)
    expect(visibleInvoices(wrapper)).toEqual([
      'INV-2058',
      'INV-2057',
      'INV-2056',
    ])
    expect(status(wrapper)).toBe('3 invoices, issued on or after Nov 24, 2026')

    await typeDate(wrapper, 'Issued from', '')
    await typeDate(wrapper, 'Issued to', '2026-11-09')
    await apply(wrapper)
    expect(committedFilters(wrapper).at(-1)).toEqual([
      { id: 'issued', value: { from: null, to: '2026-11-09' } },
    ])
    expect(visibleInvoices(wrapper)).toEqual(['INV-2052', 'INV-2051'])
    expect(status(wrapper)).toBe('2 invoices, issued on or before Nov 9, 2026')
  })

  it('commits undefined and restores every row when both bounds are cleared', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued from', '2026-12-01')
    await apply(wrapper)
    expect(visibleInvoices(wrapper)).toEqual(['INV-2058', 'INV-2057'])

    // Emptying both fields and applying removes the filter.
    await typeDate(wrapper, 'Issued from', '')
    await apply(wrapper)
    expect(committedFilters(wrapper).at(-1)).toEqual([])
    expect(visibleInvoices(wrapper)).toEqual(allInvoices)
    expect(status(wrapper)).toBe('8 invoices, all issue dates')

    // Clear dates empties the drafts and commits the same way.
    await typeDate(wrapper, 'Issued to', '2026-11-03')
    await apply(wrapper)
    expect(visibleInvoices(wrapper)).toEqual(['INV-2051'])
    await button(wrapper, 'Clear dates').trigger('click')
    await nextTick()
    expect(dateInput(wrapper, 'Issued from').element.value).toBe('')
    expect(dateInput(wrapper, 'Issued to').element.value).toBe('')
    expect(committedFilters(wrapper).at(-1)).toEqual([])
    expect(visibleInvoices(wrapper)).toEqual(allInvoices)
  })

  it('blocks an inverted range and keeps the applied rows', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued from', '2026-12-01')
    await typeDate(wrapper, 'Issued to', '2026-11-20')
    const applyButton = button(wrapper, 'Apply')

    expect(applyButton.attributes('aria-disabled')).toBe('true')
    expect(
      document.getElementById(applyButton.attributes('aria-describedby') ?? '')
        ?.textContent,
    ).toContain('Choose a start date on or before the end date.')
    expect(committedFilters(wrapper)).toEqual([])
    expect(visibleInvoices(wrapper)).toEqual(allInvoices)
  })

  it('shows the empty state when no invoice falls in the range', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued from', '2026-11-25')
    await typeDate(wrapper, 'Issued to', '2026-11-30')
    await apply(wrapper)

    expect(visibleInvoices(wrapper)).toEqual([])
    expect(wrapper.text()).toContain('No invoices issued in this range')
    expect(status(wrapper)).toBe(
      '0 invoices, issued Nov 25, 2026 to Nov 30, 2026',
    )
  })

  it('does not apply a stale date while a field shows rejected text', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued from', '2026-11-24')
    await apply(wrapper)
    expect(visibleInvoices(wrapper)).toEqual([
      'INV-2058',
      'INV-2057',
      'INV-2056',
    ])

    // February 30 is rejected, so the picker keeps Nov 24 as its value while
    // the field still shows the typed text.
    await typeDate(wrapper, 'Issued from', '2026-02-30')
    const from = dateInput(wrapper, 'Issued from')
    expect(from.element.value).toBe('2026-02-30')
    expect(from.attributes('aria-invalid')).toBe('true')

    const applyButton = button(wrapper, 'Apply')
    expect(applyButton.attributes('aria-disabled')).toBe('true')
    expect(
      document.getElementById(applyButton.attributes('aria-describedby') ?? '')
        ?.textContent,
    ).toContain('Enter valid dates as YYYY-MM-DD, or clear them.')
    await apply(wrapper)
    expect(committedFilters(wrapper)).toHaveLength(1)
    expect(status(wrapper)).toBe('3 invoices, issued on or after Nov 24, 2026')

    // Rejected text with an empty value must not clear the applied range either.
    await typeDate(wrapper, 'Issued to', '2026-13-01')
    expect(button(wrapper, 'Apply').attributes('aria-disabled')).toBe('true')
    expect(committedFilters(wrapper)).toHaveLength(1)
  })

  it('clears rejected text even when the picker value is already empty', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued from', '2026-02-30')
    await typeDate(wrapper, 'Issued to', 'next week')
    expect(dateInput(wrapper, 'Issued from').element.value).toBe('2026-02-30')
    expect(dateInput(wrapper, 'Issued to').element.value).toBe('next week')

    await button(wrapper, 'Clear dates').trigger('click')
    await nextTick()

    for (const label of ['Issued from', 'Issued to']) {
      const input = dateInput(wrapper, label)
      expect(input.element.value).toBe('')
      expect(input.attributes('aria-invalid')).toBeUndefined()
    }
    expect(button(wrapper, 'Apply').attributes('aria-disabled')).toBeUndefined()
    expect(wrapper.text()).not.toContain('Enter valid dates')
    // Nothing was applied, so removing the filter is not a change to emit.
    expect(committedFilters(wrapper)).toEqual([])
    expect(visibleInvoices(wrapper)).toEqual(allInvoices)
    expect(status(wrapper)).toBe('8 invoices, all issue dates')
  })

  it('keeps Apply reachable while a rejected date is corrected', async () => {
    const wrapper = mountExample()

    await typeDate(wrapper, 'Issued to', '2026-11-31')
    const applyButton = button(wrapper, 'Apply')
    // Blocked, but still a Tab stop that announces why.
    expect(applyButton.attributes('aria-disabled')).toBe('true')
    expect(applyButton.attributes('disabled')).toBeUndefined()

    // Activating it now changes nothing.
    await apply(wrapper)
    expect(committedFilters(wrapper)).toEqual([])

    // The corrected text is pending until the field commits it on blur,
    // which happens as focus moves on to Apply.
    const to = dateInput(wrapper, 'Issued to')
    await to.setValue('2026-11-30')
    expect(button(wrapper, 'Apply').attributes('disabled')).toBeUndefined()
    await to.trigger('blur')
    expect(button(wrapper, 'Apply').attributes('aria-disabled')).toBeUndefined()

    await apply(wrapper)
    expect(committedFilters(wrapper)).toEqual([
      [{ id: 'issued', value: { from: null, to: '2026-11-30' } }],
    ])
    expect(status(wrapper)).toBe('6 invoices, issued on or before Nov 30, 2026')
  })
})
