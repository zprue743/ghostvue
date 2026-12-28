/** @vitest-environment node */

import { mapDataTableRows, sortDataTableRows } from '@ghostvue/core/table'
import { describe, expect, it, vi } from 'vitest'
import { effectScope, ref, shallowRef } from 'vue'

import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableColumnSort,
  DataTableRowId,
} from './ghost-data-table'
import {
  useGhostDataTableSubRows,
  type UseGhostDataTableSubRowsOptions,
} from './use-ghost-data-table-sub-rows'

/* DataTable spec "Nested rows", evidence table. */

interface Line {
  id: string
  name: string
  amount: unknown
  lines?: readonly Line[]
}

const columns: DataTableColumnDef<Line>[] = [
  { id: 'name', accessorKey: 'name' },
  { id: 'amount', accessorKey: 'amount' },
]

const customers: readonly Line[] = [
  {
    id: 'north',
    name: 'Northstar',
    amount: 60,
    lines: [
      { id: 'n1', name: 'Design', amount: 40 },
      {
        id: 'n2',
        name: 'Hosting',
        amount: 20,
        lines: [
          { id: 'n2a', name: 'January', amount: 15 },
          { id: 'n2b', name: 'Refund', amount: 5 },
        ],
      },
    ],
  },
  {
    id: 'acme',
    name: 'Acme',
    amount: 10,
    lines: [{ id: 'a1', name: 'Audit', amount: 10 }],
  },
  { id: 'solo', name: 'Solo', amount: 7 },
]

function setup(overrides: Partial<UseGhostDataTableSubRowsOptions<Line>> = {}) {
  const data = shallowRef(customers)
  const sorting = ref<DataTableColumnSort[]>([])
  const columnFilters = shallowRef<DataTableColumnFilter[]>([])
  const globalFilter = ref('')
  const onOpenRowIdsChange = vi.fn<(ids: DataTableRowId[]) => void>()
  const rows = effectScope().run(() =>
    useGhostDataTableSubRows<Line>({
      data,
      columns,
      getRowId: (row) => row.id,
      getSubRows: (row) => row.lines,
      sorting,
      columnFilters,
      globalFilter,
      onOpenRowIdsChange,
      ...overrides,
    }),
  )
  if (!rows) throw new Error('The scope did not run')
  return {
    rows,
    data,
    sorting,
    columnFilters,
    globalFilter,
    onOpenRowIdsChange,
    ids: () => rows.data.value.map((row) => row.id),
    leaves: () => rows.leafRows.value.map((row) => row.id),
  }
}

describe('open rows', () => {
  it('starts closed and opens one level at a time', () => {
    const { rows, ids, onOpenRowIdsChange } = setup()
    expect(ids()).toEqual(['north', 'acme', 'solo'])

    rows.setRowOpen('n2', true)
    expect(ids()).toEqual(['north', 'acme', 'solo'])
    rows.setRowOpen('north', true)
    expect(ids()).toEqual(['north', 'n1', 'n2', 'n2a', 'n2b', 'acme', 'solo'])
    expect(onOpenRowIdsChange.mock.calls).toEqual([[['n2']], [['n2', 'north']]])

    rows.setRowOpen('north', true)
    expect(onOpenRowIdsChange).toHaveBeenCalledTimes(2)
    rows.setRowOpen('north', false)
    expect(ids()).toEqual(['north', 'acme', 'solo'])
  })

  it('describes each row, and an unknown id as a closed row', () => {
    const { rows } = setup({ defaultOpenRowIds: ['north', 'solo'] })
    expect(rows.getRowInfo('north')).toEqual({
      depth: 0,
      hasSubRows: true,
      open: true,
    })
    expect(rows.getRowInfo('n2')).toEqual({
      depth: 1,
      hasSubRows: true,
      open: false,
    })
    expect(rows.getRowInfo('n2a').depth).toBe(2)
    for (const id of ['solo', 'unknown']) {
      expect(rows.getRowInfo(id)).toEqual({
        depth: 0,
        hasSubRows: false,
        open: false,
      })
    }
  })

  it('toggles from the current state, not from the render', () => {
    const { rows, ids } = setup()
    const props = rows.getToggleProps('acme')
    expect(props).toMatchObject({ type: 'button', 'aria-expanded': 'false' })
    props.onClick()
    expect(ids()).toContain('a1')
    expect(rows.getToggleProps('acme')['aria-expanded']).toBe('true')
    props.onClick()
    expect(ids()).not.toContain('a1')
  })

  it('opens and closes all, each with one report', () => {
    const { rows, ids, onOpenRowIdsChange } = setup({
      defaultOpenRowIds: ['gone'],
    })
    rows.openAll()
    expect(ids()).toHaveLength(8)
    expect(onOpenRowIdsChange).toHaveBeenLastCalledWith([
      'gone',
      'north',
      'n2',
      'acme',
    ])
    rows.openAll()
    expect(onOpenRowIdsChange).toHaveBeenCalledTimes(1)
    rows.closeAll()
    expect(ids()).toHaveLength(3)
    expect(onOpenRowIdsChange).toHaveBeenLastCalledWith([])
  })

  it('leaves a controlled list to the app', () => {
    const openRowIds = shallowRef<DataTableRowId[]>([])
    const { rows, ids, onOpenRowIdsChange } = setup({ openRowIds })
    rows.setRowOpen('acme', true)
    expect(onOpenRowIdsChange).toHaveBeenCalledWith(['acme'])
    expect(ids()).toEqual(['north', 'acme', 'solo'])
    openRowIds.value = ['acme']
    expect(ids()).toEqual(['north', 'acme', 'a1', 'solo'])
  })

  it('reports an empty group, whose children the app can then load', () => {
    const { rows, data, ids, onOpenRowIdsChange } = setup()
    rows.setRowOpen('solo', true)
    expect(onOpenRowIdsChange).toHaveBeenCalledWith(['solo'])
    data.value = customers.map((row) =>
      row.id === 'solo'
        ? { ...row, lines: [{ id: 's1', name: 'Late', amount: 7 }] }
        : row,
    )
    expect(ids()).toEqual(['north', 'acme', 'solo', 's1'])
  })

  it('keeps the state of a record that moves or comes back', () => {
    const { data, ids } = setup({ defaultOpenRowIds: ['acme'] })
    data.value = customers.filter((row) => row.id !== 'acme')
    expect(ids()).toEqual(['north', 'solo'])
    data.value = [...customers].reverse()
    expect(ids()).toEqual(['solo', 'acme', 'a1', 'north'])
  })
})

describe('sorting', () => {
  it('compares a row only with its siblings', () => {
    const { rows, sorting, ids } = setup()
    rows.openAll()
    sorting.value = [{ id: 'amount', desc: false }]
    expect(ids()).toEqual([
      'solo',
      'acme',
      'a1',
      'north',
      'n2',
      'n2b',
      'n2a',
      'n1',
    ])
  })

  it('gives siblings the order of a flat table', () => {
    const mixed: Line[] = [20, '15', null, 3n, Number.NaN, 'b', true, 20].map(
      (amount, index) => ({ id: `m${String(index)}`, name: 'Mixed', amount }),
    )
    const { rows, sorting, ids } = setup({
      data: [{ id: 'group', name: 'Group', amount: 0, lines: mixed }],
    })
    rows.openAll()
    for (const desc of [false, true]) {
      sorting.value = [{ id: 'amount', desc }]
      const flat = sortDataTableRows(
        mapDataTableRows(mixed, (row) => row.id),
        columns,
        sorting.value,
        new Intl.Collator().compare,
      )
      expect(ids().slice(1)).toEqual(flat.map((entry) => entry.rowId))
    }
  })
})

describe('filters', () => {
  it('shows a match deep inside closed rows, without its siblings', () => {
    const { globalFilter, ids, leaves } = setup()
    globalFilter.value = 'refund'
    expect(ids()).toEqual(['north', 'n2', 'n2b'])
    expect(leaves()).toEqual(['n2b'])
  })

  it('keeps a matching parent alone when nothing below it matches', () => {
    const { rows, columnFilters, ids, leaves } = setup({
      defaultOpenRowIds: ['acme'],
    })
    columnFilters.value = [{ id: 'name', value: 'acme' }]
    expect(ids()).toEqual(['acme'])
    // Nothing to open, so the app shows no button.
    expect(rows.getRowInfo('acme')).toMatchObject({
      hasSubRows: false,
      open: false,
    })
    expect(leaves()).toEqual([])
  })

  it('shows nothing when nothing matches', () => {
    const { globalFilter, ids } = setup()
    globalFilter.value = 'zzz'
    expect(ids()).toEqual([])
  })

  it.each(['', 'zzz'])(
    'forgets the closed rows when the filter comes back after "%s"',
    (between) => {
      const { rows, ids, globalFilter, columnFilters } = setup()
      const search = (value: string): void => {
        globalFilter.value = value
      }
      const pick = (value: string): void => {
        columnFilters.value = value ? [{ id: 'name', value }] : []
      }
      for (const filterBy of [search, pick]) {
        filterBy('audit')
        expect(ids()).toEqual(['acme', 'a1'])
        rows.setRowOpen('acme', false)
        expect(ids()).toEqual(['acme'])

        filterBy(between)
        expect(ids()).toEqual(between ? [] : ['north', 'acme', 'solo'])
        filterBy('audit')
        expect(ids()).toEqual(['acme', 'a1'])
        filterBy('')
      }
    },
  )

  it('closes rows for one filter only and leaves the saved rows alone', () => {
    const { rows, globalFilter, columnFilters, ids, onOpenRowIdsChange } =
      setup({ defaultOpenRowIds: ['acme'] })
    const before = ids()

    globalFilter.value = 'refund'
    rows.getToggleProps('n2').onClick()
    expect(ids()).toEqual(['north', 'n2'])
    // An equal list from another render is the same filter.
    columnFilters.value = []
    expect(ids()).toEqual(['north', 'n2'])
    rows.closeAll()
    expect(ids()).toEqual(['north'])
    rows.openAll()
    expect(ids()).toEqual(['north', 'n2', 'n2b'])
    rows.closeAll()

    globalFilter.value = 'january'
    expect(ids()).toEqual(['north', 'n2', 'n2a'])
    globalFilter.value = ''
    expect(ids()).toEqual(before)
    expect(onOpenRowIdsChange).not.toHaveBeenCalled()
  })
})

describe('leafRows', () => {
  it('is the same with rows open and closed, and never holds a group', () => {
    const { rows, leaves } = setup()
    const closed = leaves()
    expect(closed).toEqual(['n1', 'n2a', 'n2b', 'a1', 'solo'])
    rows.openAll()
    expect(leaves()).toEqual(closed)
  })
})

/** A small generator with a seed, so that a failure can be repeated. */
function createRandom(seed: number): (limit: number) => number {
  let state = seed
  return (limit) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return Math.floor((state / 2147483648) * limit)
  }
}

describe('random trees', () => {
  it('keeps open rows and repeats no record through sorting and inserting', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const random = createRandom(seed)
      let count = 0
      const build = (depth: number): Line[] =>
        Array.from({ length: 1 + random(4) }, () => ({
          id: `r${String((count += 1))}`,
          name: `Row ${String(random(5))}`,
          amount: random(3) ? random(10) : String(random(10)),
          ...(depth < 3 && random(2) ? { lines: build(depth + 1) } : {}),
        }))
      const insert = (lines: readonly Line[]): Line[] =>
        lines.flatMap((line) => [
          ...(random(3) ? [] : build(3)),
          line.lines ? { ...line, lines: insert(line.lines) } : line,
        ])

      const tree = build(0)
      const { rows, data, sorting, ids } = setup({})
      data.value = tree
      const parents: string[] = []
      const collect = (lines: readonly Line[]): void => {
        for (const line of lines) {
          if (!line.lines) continue
          parents.push(line.id)
          collect(line.lines)
        }
      }
      collect(tree)
      const open = parents.filter(() => random(2))
      for (const id of open) rows.setRowOpen(id, true)

      /** What an unsorted walk through the tree shows. */
      const expected = (lines: readonly Line[]): string[] =>
        lines.flatMap((line) => [
          line.id,
          ...(open.includes(line.id) ? expected(line.lines ?? []) : []),
        ])
      const check = (): void => {
        const shown = ids()
        expect(new Set(shown).size, `seed ${String(seed)}`).toBe(shown.length)
        expect([...shown].sort(), `seed ${String(seed)}`).toEqual(
          expected(data.value).sort(),
        )
        expect(parents.filter((id) => rows.getRowInfo(id).open)).toEqual(open)
      }
      check()
      sorting.value = [{ id: 'amount', desc: random(2) === 1 }]
      check()
      data.value = insert(tree)
      check()
      sorting.value = []
      expect(ids()).toEqual(expected(data.value))
    }
  })
})

it('changes neither the records nor their lists', () => {
  const freeze = (lines: readonly Line[]): readonly Line[] =>
    Object.freeze(
      lines.map((line) =>
        Object.freeze(
          line.lines ? { ...line, lines: freeze(line.lines) } : { ...line },
        ),
      ),
    )
  const frozen = freeze(customers)
  const { rows, sorting, ids } = setup({ data: frozen })
  rows.openAll()
  sorting.value = [{ id: 'name', desc: true }]
  expect(ids()).toHaveLength(8)
  expect(rows.data.value).toContain(frozen[0])
})
