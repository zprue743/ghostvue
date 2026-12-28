import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import BasicInvoices from '../../examples/data-table/basic-invoices.vue'
import FullInvoices from '../../examples/data-table/full-invoices.vue'
import NestedInvoices from '../../examples/data-table/nested-invoices.vue'
import PresetInvoices from '../../examples/data-table/preset-invoices.vue'
import {
  GhostDataTable,
  GhostDataTablePreset,
  type DataTableSelection,
} from '../../packages/vue/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

interface Invoice {
  id: string
  customer: string
}

const queryRows: Invoice[] = [
  { id: 'INV-0061', customer: 'Fieldwork Labs' },
  { id: 'INV-0062', customer: 'Northstar Studio' },
]
const querySelection: DataTableSelection = {
  mode: 'query',
  query: {
    columnFilters: [{ id: 'status', value: 'unpaid' }],
    globalFilter: null,
  },
  excludedIds: ['INV-0061'],
  matchCount: 2300,
  matchCountExact: true,
}

// A controlled query selection restored from the URL with its filters.
const QuerySelectionTable = defineComponent({
  setup: () => () =>
    h(
      GhostDataTable<Invoice>,
      {
        data: queryRows,
        columns: [
          { id: 'customer', header: 'Customer', accessorKey: 'customer' },
        ],
        getRowId: (row: Invoice) => row.id,
        ariaLabel: 'Invoices',
        enableRowSelection: true,
        manualPagination: true,
        manualFiltering: true,
        rowCount: 2300,
        columnFilters: [{ id: 'status', value: 'unpaid' }],
        enableQuerySelection: true,
        selection: querySelection,
      },
      {
        default: () =>
          h(
            GhostDataTablePreset,
            { layoutSlots: ['bulkActions'], showGlobalFilter: false },
            {
              bulkActions: ({ selectedCount }: { selectedCount: number }) =>
                h('span', `At least ${String(selectedCount)} selected`),
            },
          ),
      },
    ),
})

describe('GhostDataTable SSR hydration', () => {
  it('hydrates the basic (a) GhostDataTableTable example', async () => {
    await expectSsrHydration(BasicInvoices, {
      assertServerHtml(html) {
        expect(html).toContain('data-ghost-data-table')
        expect(html).toContain('aria-label="Invoices"')
        expect(html).toContain('scope="col"')
        expect(html).toContain('type="button"')
        expect(html).toContain('1200.00 USD')
        expect(html).toContain('980.50 USD')
        // Unsorted: source order, and no header announces a sort yet.
        expect(html.indexOf('Fieldwork Labs')).toBeLessThan(
          html.indexOf('Northstar Studio'),
        )
        expect(html).not.toContain('aria-sort=')
        expect(html).toContain('aria-label="Pagination"')
      },
    })
  })

  it('hydrates the full (b) composition fixture without mismatches', async () => {
    const { html } = await expectSsrHydration(FullInvoices, {
      assertServerHtml(html) {
        expect(html).toContain('aria-label="Invoices"')
        expect(html).toContain('data-selected="true"')
        expect(html).toContain('data-expanded="true"')
        expect(html).toContain('data-detail-row="true"')
        expect(html).toContain('aria-expanded="true"')
        // Mixed state is a styling hook in SSR; the `indeterminate` DOM
        // property is applied after mount and never serialized.
        expect(html).toContain('data-state="indeterminate"')
        expect(html).not.toMatch(/\sindeterminate[\s=>]/)
      },
    })
    const controls = /aria-controls="([^"]+)"/.exec(html)?.[1] ?? ''
    expect(controls).not.toBe('')
    expect(html).toContain(`id="${controls}"`)
  })

  it('hydrates the preset (a′) GhostDataTablePreset example', async () => {
    const { html } = await expectSsrHydration(PresetInvoices, {
      assertServerHtml(html) {
        expect(html).toContain('aria-label="Invoices"')
        expect(html).toContain('type="search"')
        expect(html).toContain('aria-label="Selection"')
        expect(html).toContain('data-detail-row="true"')
        expect(html).toContain('inv-2 was billed to Northstar Studio.')
        expect(html).toContain('1200.00 USD')
        expect(html).toContain('aria-label="Invoice pages"')
      },
    })
    const controls = /aria-controls="([^"]+)"/.exec(html)?.[1] ?? ''
    expect(controls).not.toBe('')
    expect(html).toContain(`id="${controls}"`)
  })

  it('hydrates nested rows with their total row', async () => {
    await expectSsrHydration(NestedInvoices, {
      assertServerHtml(html) {
        const [body = '', foot = ''] = html.split('<tfoot')
        // Lumen Works starts open, the other two customers closed.
        expect(body.match(/aria-expanded="true"/g)).toHaveLength(1)
        expect(body.match(/aria-expanded="false"/g)).toHaveLength(2)
        expect(body).toContain('Lumen INV-3010')
        expect(body).not.toContain('Orbit INV-3011')
        // The total has the closed customers too.
        expect(foot).toContain('$14,511.25')
      },
    })
  })

  it('renders a controlled query selection on the server with a silent region', async () => {
    await expectSsrHydration(QuerySelectionTable, {
      assertServerHtml(html) {
        expect(html).toContain('At least 2299 selected')
        // INV-0062 is loaded and not excluded; INV-0061 is excluded.
        expect(html.match(/data-selected="true"/g)).toHaveLength(1)
        expect(html).toMatch(
          /data-part="selection-status"[^>]*>(<!--[[\]]-->)*<\/span>/,
        )
      },
      assertHydrated(container) {
        expect(
          container.querySelector('[data-part="selection-status"]')
            ?.textContent,
        ).toBe('')
      },
    })
  })
})
