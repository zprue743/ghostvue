import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import SelectAllMatching from '../../examples/data-table/select-all-matching.vue'

/*
 * data-table/select-all-matching: the worked trace of the query-wide
 * selection amendment against the example's mock server. The bulk action
 * must send the filter plus the excluded ids, never the 2,298 matching ids,
 * and a rejected action must keep the selection.
 */

type Wrapper = ReturnType<typeof mount<typeof SelectAllMatching>>

afterEach(() => {
  document.body.innerHTML = ''
})

/** Lets the zero-latency demo server answer and Vue re-render. */
async function settle(): Promise<void> {
  for (let i = 0; i < 3; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}

async function mountExample(): Promise<Wrapper> {
  const wrapper = mount(SelectAllMatching, {
    props: { latency: 0 },
    attachTo: document.body,
  })
  await settle()
  return wrapper
}

function selectAll(wrapper: Wrapper) {
  return wrapper.get('input[aria-label="Select all invoices on this page"]')
}

function rowCheckbox(wrapper: Wrapper, id: string) {
  return wrapper.get(`input[aria-label="Select invoice ${id}"]`)
}

function region(wrapper: Wrapper): string {
  return wrapper.get('[data-part="selection-status"]').text()
}

function scopeButton(wrapper: Wrapper) {
  return wrapper.get('[data-testid="selection-scope"]')
}

function button(wrapper: Wrapper, name: string) {
  const match = wrapper
    .findAll('button')
    .find((candidate) => candidate.text() === name)
  if (!match) throw new Error(`No button ${name}`)
  return match
}

async function nextPage(wrapper: Wrapper, times = 1): Promise<void> {
  for (let i = 0; i < times; i += 1) {
    await wrapper.get('button[aria-label="Next page"]').trigger('click')
    await settle()
  }
}

describe('data-table/select-all-matching example', () => {
  it('sends 2,300 matches minus two exclusions on different pages without listing ids', async () => {
    const wrapper = await mountExample()
    expect(wrapper.findAll('tbody tr')).toHaveLength(10)
    expect(wrapper.get('[data-testid="bulk-status"]').text()).toContain(
      '2,300 unpaid invoices',
    )

    await selectAll(wrapper).setValue(true)
    expect(region(wrapper)).toBe(
      '10 rows selected. All 2,300 matching rows can be selected.',
    )
    expect(scopeButton(wrapper).text()).toBe('Select all 2,300 unpaid invoices')
    expect(wrapper.get('[data-testid="selected-count"]').text()).toBe(
      '10 selected',
    )

    await scopeButton(wrapper).trigger('click')
    expect(region(wrapper)).toBe('All 2,300 matching rows selected.')
    expect(scopeButton(wrapper).text()).toBe('Clear selection')
    expect(wrapper.get('[data-testid="selected-count"]').text()).toBe(
      '2,300 selected',
    )

    await rowCheckbox(wrapper, 'INV-0004').setValue(false)
    await nextPage(wrapper, 2)
    expect(
      (rowCheckbox(wrapper, 'INV-0021').element as HTMLInputElement).checked,
    ).toBe(true)
    await rowCheckbox(wrapper, 'INV-0025').setValue(false)
    expect(wrapper.get('[data-testid="selected-count"]').text()).toBe(
      'At least 2,298 selected',
    )
    expect(region(wrapper)).toBe('')

    await button(wrapper, 'Mark sent').trigger('click')
    await settle()
    const body = JSON.parse(
      wrapper.get('[data-testid="last-request"]').text(),
    ) as Record<string, unknown>
    expect(body).toEqual({
      filter: {
        columnFilters: [{ id: 'status', value: 'unpaid' }],
        globalFilter: null,
      },
      excludeIds: ['INV-0004', 'INV-0025'],
      expectedCount: 2300,
      expectedCountExact: true,
    })
    expect(JSON.stringify(body)).not.toContain('INV-0001')
    // Success: the app clears, and only the two excluded invoices stay unpaid.
    expect(wrapper.get('[data-testid="bulk-status"]').text()).toContain(
      '2 unpaid invoices',
    )
    expect(wrapper.get('[data-testid="bulk-status"]').text()).toContain(
      '2,298 invoices marked sent',
    )
    expect(wrapper.find('[data-part="bulk-actions"]').exists()).toBe(false)
    expect(
      wrapper.findAll('tbody tr').map((row) => row.findAll('td')[1]?.text()),
    ).toEqual(['INV-0004', 'INV-0025'])
  })

  it('keeps the selection when the server rejects the action', async () => {
    const wrapper = await mountExample()
    await button(wrapper, 'Disputed').trigger('click')
    await settle()
    expect(wrapper.get('[data-testid="bulk-status"]').text()).toContain(
      '140 disputed invoices',
    )
    await selectAll(wrapper).setValue(true)
    await scopeButton(wrapper).trigger('click')
    await button(wrapper, 'Mark sent').trigger('click')
    await settle()
    expect(wrapper.get('[data-testid="bulk-action-error"]').text()).toContain(
      '140 of the selected invoices are disputed',
    )
    expect(wrapper.get('[data-testid="selected-count"]').text()).toBe(
      '140 selected',
    )
    expect(scopeButton(wrapper).text()).toBe('Clear selection')
  })

  it('clears a query selection and announces when the status filter changes', async () => {
    const wrapper = await mountExample()
    await selectAll(wrapper).setValue(true)
    await scopeButton(wrapper).trigger('click')
    await button(wrapper, 'Disputed').trigger('click')
    expect(region(wrapper)).toBe(
      'Selection cleared because the filter changed.',
    )
    expect(wrapper.find('[data-part="bulk-actions"]').exists()).toBe(false)
    await settle()
    expect((selectAll(wrapper).element as HTMLInputElement).checked).toBe(false)
  })
})

describe('data-table/select-all-matching example: slow server', () => {
  const LATENCY_MS = 300

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  async function answer(): Promise<void> {
    await vi.advanceTimersByTimeAsync(LATENCY_MS)
    await nextTick()
  }

  async function mountSlow(): Promise<Wrapper> {
    const wrapper = mount(SelectAllMatching, {
      props: { latency: LATENCY_MS },
      attachTo: document.body,
    })
    await answer()
    return wrapper
  }

  function lastRequest(wrapper: Wrapper): unknown {
    return JSON.parse(wrapper.get('[data-testid="last-request"]').text())
  }

  it('never pairs the disputed filter with the unpaid total', async () => {
    const wrapper = await mountSlow()
    await selectAll(wrapper).setValue(true)
    await button(wrapper, 'Disputed').trigger('click')

    // Still loading: ten unpaid rows and their total are on screen.
    expect(wrapper.get('[data-testid="bulk-status"]').text()).toBe(
      '2,300 unpaid invoices',
    )
    await scopeButton(wrapper).trigger('click')
    await button(wrapper, 'Mark sent').trigger('click')
    expect(wrapper.get('[data-testid="selected-count"]').text()).toBe(
      '10 selected',
    )
    expect(wrapper.find('[data-testid="last-request"]').exists()).toBe(false)

    await answer()
    expect(wrapper.get('[data-testid="bulk-status"]').text()).toBe(
      '140 disputed invoices',
    )
    await selectAll(wrapper).setValue(true)
    expect(scopeButton(wrapper).text()).toBe('Select all 140 disputed invoices')
    await scopeButton(wrapper).trigger('click')
    await button(wrapper, 'Mark sent').trigger('click')
    expect(lastRequest(wrapper)).toEqual({
      filter: {
        columnFilters: [{ id: 'status', value: 'disputed' }],
        globalFilter: null,
      },
      excludeIds: [],
      expectedCount: 140,
      expectedCountExact: true,
    })
  })

  it('a finished save keeps rows selected while it ran', async () => {
    const wrapper = await mountSlow()
    await rowCheckbox(wrapper, 'INV-0001').setValue(true)
    await button(wrapper, 'Mark sent').trigger('click')
    await rowCheckbox(wrapper, 'INV-0002').setValue(true)
    await answer()
    await answer()
    expect(wrapper.get('[data-testid="selected-count"]').text()).toBe(
      '1 selected',
    )
    expect(
      (rowCheckbox(wrapper, 'INV-0002').element as HTMLInputElement).checked,
    ).toBe(true)
    await button(wrapper, 'Mark sent').trigger('click')
    expect(lastRequest(wrapper)).toEqual({ ids: ['INV-0002'] })
  })

  it('a finished save keeps a query selection made while it ran', async () => {
    const wrapper = await mountSlow()
    await rowCheckbox(wrapper, 'INV-0001').setValue(true)
    await button(wrapper, 'Mark sent').trigger('click')
    await selectAll(wrapper).setValue(true)
    await scopeButton(wrapper).trigger('click')
    await answer()
    await answer()
    expect(wrapper.get('[data-testid="selected-count"]').text()).toBe(
      '2,299 selected',
    )
  })
})
