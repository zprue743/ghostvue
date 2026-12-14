import { createHash } from 'node:crypto'

import type { DataTableColumnDef } from '@ghostvue/themes'
import { describe, expect, it } from 'vitest'

import {
  createIssueServer,
  csvColumns,
  exportStatusText,
  toCsv,
  type ExportRequest,
  type ExportResponse,
  type Issue,
} from '../../examples/data-table/csv-export.vue'

/*
 * data-table/csv-export: the rules of the approved CSV export note
 * (docs/plans/csv-export.md, sections 2 to 5) against the pure functions the
 * example exports, and the worked example 7.2 byte for byte. The browser
 * downloads are compared in tests/e2e/docs-data-table-csv-export.spec.ts.
 */

const sha256 = (text: string) =>
  createHash('sha256').update(text, 'utf8').digest('hex')

/** The 7.1 root columns: five accessor columns and an Actions column. */
const issueColumns: DataTableColumnDef<Issue>[] = [
  { id: 'number', header: 'Number', accessorKey: 'number' },
  { id: 'owner', header: 'Owner', accessorKey: 'owner' },
  { id: 'title', header: 'Title', accessorKey: 'title' },
  { id: 'status', header: 'Status', accessorKey: 'status' },
  {
    id: 'internalNotes',
    header: 'Internal notes',
    accessorKey: 'internalNotes',
  },
  { id: 'actions', header: 'Actions', cell: () => 'Open' },
]
const rendered = [{ id: 'owner' }, { id: 'title' }]

const openFilter = {
  columnFilters: [{ id: 'status', value: 'open' }],
  globalFilter: null,
}
const byNumber = [{ id: 'number', desc: false }]
const filteredRequest: ExportRequest = {
  scope: 'filtered',
  filter: openFilter,
  sorting: byNumber,
}
const idsRequest: ExportRequest = {
  scope: 'selected',
  ids: [92, 7, 58, 31],
  sorting: byNumber,
}
const queryRequest: ExportRequest = {
  scope: 'selected',
  filter: openFilter,
  excludeIds: [7, 120],
  expectedCount: 240,
  expectedCountExact: true,
  sorting: byNumber,
}

/** The 7.2 file, built from the 7.1 fixture rule and its eight special records. */
function expected72(): string {
  const owners = ['Avery', 'Bo', 'Chen', 'Dia', 'Eli']
  const special: Record<number, string> = {
    7: 'Avery,"Fix export, then retry"',
    31: 'Bo,"Review ""Open issues"" label"',
    58: 'Chen,Follow up on print preview',
    92: 'Dia,Check date headings',
    120: 'Zoe,"\'=HYPERLINK(""http://example.test"",""Open"")"',
    121: "Avery,'-1 day offset in due dates",
    122: 'Bo,"Line one\nline two"',
    124: ',Triage unowned import — batch 2',
  }
  let text = 'Owner,Title\r\n'
  for (let n = 1; n <= 240; n += 1) {
    text += `${special[n] ?? `${owners[(n - 1) % 5] ?? ''},Issue ${String(n)}`}\r\n`
  }
  return text
}

async function exportCsv(
  request: ExportRequest,
  server = createIssueServer(),
): Promise<string> {
  const response = await server.exportRecords(request)
  if (!response.ok) throw new Error(response.reason)
  return toCsv(response.records, csvColumns(issueColumns, rendered))
}

interface Row {
  value: unknown
}
const valueColumn: DataTableColumnDef<Row>[] = [
  { id: 'value', header: 'Value', accessorKey: 'value' },
]
/** The data record of a one-column file holding `value`. */
function cell(value: unknown): string {
  return toCsv([{ value }], csvColumns(valueColumn, undefined)).slice(
    'Value\r\n'.length,
    -2,
  )
}

describe('data-table/csv-export example: worked examples', () => {
  it('writes the 7.2 file for 240 filtered records', async () => {
    const csv = await exportCsv(filteredRequest)
    expect(csv).toBe(expected72())
    expect(csv).toHaveLength(3755)
    expect(Buffer.byteLength(csv, 'utf8')).toBe(3757)
    expect(sha256(csv)).toBe(
      '97c77fe60ecf1b6229b7ca91a1e493772ef76b72615a526ba12825977c2fe808',
    )
    expect(sha256(`\uFEFF${csv}`)).toBe(
      'cbf399f637b37e46d85fb0f8ce80f6d02a08ae94e6d3fa6e00571d80e0c44bfa',
    )
  })

  it('resolves selected ids on any page in the sent order, not the checked order', async () => {
    const csv = await exportCsv(idsRequest)
    expect(csv).toBe(
      'Owner,Title\r\nAvery,"Fix export, then retry"\r\nBo,"Review ""Open issues"" label"\r\nChen,Follow up on print preview\r\nDia,Check date headings\r\n',
    )
    expect(sha256(csv)).toBe(
      'c669b34624145272fc0ce9a1b39c8eb40baa29415ac554e674b1f6682244b3d9',
    )
    const byTitle = await exportCsv({
      ...idsRequest,
      sorting: [{ id: 'title', desc: false }],
    })
    expect(sha256(byTitle)).toBe(
      'a8b67cd0595da0f905140637c26c040da4d5edf521ea66b7ec7d14ccabade7f7',
    )
  })

  it('writes the 7.4 file for a query selection minus two exclusions', async () => {
    const csv = await exportCsv(queryRequest)
    const without = expected72()
      .split('\r\n')
      .filter((line) => !/^(Avery,"Fix export|Zoe,)/.test(line))
      .join('\r\n')
    expect(csv).toBe(without)
    expect(csv).toHaveLength(3670)
    expect(sha256(csv)).toBe(
      'b560d9872363adbc40806c79e5f7f055d01b299f3b3d88ea1e7d27d21484c644',
    )
  })

  it('writes a header-only file when no records match', () => {
    const csv = toCsv([], csvColumns(issueColumns, rendered))
    expect(csv).toBe('Owner,Title\r\n')
    expect(sha256(csv)).toBe(
      'ee28b03d2ccf8cf3b0cb9de6cd15bcfa6f0dbcd247bad7c69b491fd73beb3bf5',
    )
  })
})

describe('data-table/csv-export example: file format', () => {
  it('quotes only fields with a comma, quote or line break, doubling quotes', () => {
    expect(cell('plain text')).toBe('plain text')
    expect(cell('a,b')).toBe('"a,b"')
    expect(cell('say "hi"')).toBe('"say ""hi"""')
    expect(cell('one\ntwo')).toBe('"one\ntwo"')
    expect(cell('one\r\ntwo')).toBe('"one\r\ntwo"')
    // Spaces are kept and never trigger quoting.
    expect(cell('  padded  ')).toBe('  padded  ')
  })

  it('ends every record in CRLF, including the last', () => {
    const csv = toCsv(
      [{ value: 'a' }, { value: 'b' }],
      csvColumns(valueColumn, undefined),
    )
    expect(csv).toBe('Value\r\na\r\nb\r\n')
  })

  it('guards text that starts with every formula character', () => {
    for (const start of ['=', '+', '-', '@', '＝', '＋', '－', '＠']) {
      expect(cell(`${start}1`)).toBe(`'${start}1`)
    }
    expect(cell('\t1')).toBe("'\t1")
    // Guarded, then quoted for the line break.
    expect(cell('\r1')).toBe(`"'\r1"`)
    expect(cell('\n1')).toBe(`"'\n1"`)
    expect(cell('=SUM(A1,A2)')).toBe(`"'=SUM(A1,A2)"`)
    // Only the first character counts.
    expect(cell('a=b')).toBe('a=b')
  })

  it('never guards numbers, booleans or dates, but guards headers and text options', () => {
    expect(cell(-3)).toBe('-3')
    expect(
      toCsv(
        [{ value: 1 }],
        csvColumns(valueColumn, undefined, {
          value: { header: '=Total', text: () => '-12.50' },
        }),
      ),
    ).toBe("'=Total\r\n'-12.50\r\n")
  })
})

describe('data-table/csv-export example: cell text', () => {
  it('converts each kind of accessor value', () => {
    expect(cell(undefined)).toBe('')
    expect(cell(null)).toBe('')
    expect(cell('text')).toBe('text')
    expect(cell(1234.5)).toBe('1234.5')
    expect(cell(1e21)).toBe('1e+21')
    expect(cell(Number.NaN)).toBe('')
    expect(cell(Number.POSITIVE_INFINITY)).toBe('')
    expect(cell(Number.NEGATIVE_INFINITY)).toBe('')
    expect(cell(12345678901234567890n)).toBe('12345678901234567890')
    expect(cell(true)).toBe('true')
    expect(cell(false)).toBe('false')
    expect(cell(new Date(Date.UTC(2026, 11, 13, 9, 30)))).toBe(
      '2026-12-13T09:30:00.000Z',
    )
    expect(cell(new Date(Number.NaN))).toBe('')
  })

  it('throws for objects, arrays and functions, naming the column', () => {
    for (const value of [{ year: 2026 }, ['a'], () => 'x']) {
      expect(() => cell(value)).toThrow(/"value"/)
    }
  })

  it('passes the row position in the response to accessorFn', () => {
    const columns = csvColumns<Row>(
      [{ id: 'position', accessorFn: (_row, index) => index }],
      undefined,
    )
    expect(toCsv([{ value: 'a' }, { value: 'b' }], columns)).toBe(
      'position\r\n0\r\n1\r\n',
    )
  })
})

describe('data-table/csv-export example: columns', () => {
  interface Task {
    id: number
    name: string
    due: { toString: () => string }
  }
  const task: Task = {
    id: 1,
    name: 'Ship',
    due: { toString: () => '2026-12-24' },
  }
  const taskColumns: DataTableColumnDef<Task>[] = [
    { id: 'id', header: 'Id', accessorKey: 'id' },
    { id: 'name', header: '', accessorKey: 'name' },
    // Rendered only through a cell hook, as a formatted date would be.
    { id: 'due', header: 'Due', cell: () => 'Dec 24' },
    { id: 'edit', header: 'Edit', cell: () => 'Edit' },
  ]
  const write = (
    renderedColumns: readonly { id: string }[] | undefined,
    options?: Parameters<typeof csvColumns<Task>>[2],
  ) => toCsv([task], csvColumns(taskColumns, renderedColumns, options))

  it('uses every root column in root order without a renderer array, skipping columns with no accessor', () => {
    expect(write(undefined)).toBe('Id,name\r\n1,Ship\r\n')
  })

  it('follows the renderer array: order, hidden columns, unknown and repeated ids', () => {
    expect(write([{ id: 'name' }, { id: 'missing' }, { id: 'id' }])).toBe(
      'name,Id\r\nShip,1\r\n',
    )
    expect(write([{ id: 'id' }, { id: 'id' }])).toBe('Id,Id\r\n1,1\r\n')
  })

  it('applies include, header and text options', () => {
    expect(
      write(undefined, {
        id: { include: false },
        name: { header: 'Task' },
        due: { text: (row) => row.due.toString() },
      }),
    ).toBe('Task,Due\r\nShip,2026-12-24\r\n')
    // include: false wins over text.
    expect(write(undefined, { due: { include: false, text: () => 'x' } })).toBe(
      'Id,name\r\n1,Ship\r\n',
    )
    // An empty header falls back to the column header, then the id.
    expect(write([{ id: 'id' }, { id: 'name' }], { id: { header: '' } })).toBe(
      'Id,name\r\n1,Ship\r\n',
    )
    // An option for a column that is not rendered is allowed and unused.
    expect(write([{ id: 'id' }], { name: { header: 'Task' } })).toBe(
      'Id\r\n1\r\n',
    )
  })

  it('throws for include: true with nothing to write and for an unknown option key', () => {
    expect(() => write(undefined, { edit: { include: true } })).toThrow(
      /"edit"/,
    )
    expect(() => write(undefined, { renamed: { header: 'Old' } })).toThrow(
      /"renamed"/,
    )
  })
})

describe('data-table/csv-export example: server results and status text', () => {
  async function status(
    request: ExportRequest,
    server = createIssueServer(),
  ): Promise<string> {
    return exportStatusText(request, await server.exportRecords(request))
  }

  it('reports a partial ids result after a deletion', async () => {
    const server = createIssueServer()
    await server.deleteIssue(58)
    const response = await server.exportRecords(idsRequest)
    expect(response).toMatchObject({ ok: true, omitted: 1 })
    expect(exportStatusText(idsRequest, response)).toBe(
      'Exported 3 of 4 selected records. 1 is no longer available.',
    )
    const csv = await exportCsv(idsRequest, server)
    expect(csv).toBe(
      'Owner,Title\r\nAvery,"Fix export, then retry"\r\nBo,"Review ""Open issues"" label"\r\nDia,Check date headings\r\n',
    )
    expect(sha256(csv)).toBe(
      '0826697f9eb090211a26108116bf5759ab11eb315a5497e577cba753558060cd',
    )
  })

  it('reports drift in an exact query selection but still returns the records', async () => {
    const server = createIssueServer()
    expect(await status(queryRequest, server)).toBe('Exported 238 records.')
    await server.deleteIssue(58)
    const response = await server.exportRecords(queryRequest)
    expect(response.ok && response.records).toHaveLength(237)
    expect(exportStatusText(queryRequest, response)).toBe(
      'Exported 237 records. 238 were selected when you chose all matching.',
    )
    // An estimate is no drift check.
    expect(
      exportStatusText(
        { ...queryRequest, expectedCountExact: false },
        response,
      ),
    ).toBe('Exported 237 records.')
  })

  it('refuses an export over the server limit', async () => {
    const server = createIssueServer({ maxRecords: 100 })
    const response = await server.exportRecords(filteredRequest)
    expect(response).toEqual({
      ok: false,
      reason: 'More than 100 records match. Narrow the filter.',
    })
    expect(exportStatusText(filteredRequest, response)).toBe(
      'Export failed: More than 100 records match. Narrow the filter.',
    )
  })

  it('reports success, one record and an empty file', async () => {
    expect(await status(filteredRequest)).toBe('Exported 240 records.')
    expect(await status({ scope: 'selected', ids: [7], sorting: [] })).toBe(
      'Exported 1 record.',
    )
    expect(
      await status({
        scope: 'filtered',
        filter: {
          columnFilters: openFilter.columnFilters,
          globalFilter: 'zzz',
        },
        sorting: [],
      }),
    ).toBe('Exported 0 records. The file has only the header.')
  })

  it('applies plurals and precedence', () => {
    const ok = (count: number, omitted = 0): ExportResponse<Issue> => ({
      ok: true,
      records: createRecords(count),
      omitted,
    })
    const ids = (count: number): ExportRequest => ({
      scope: 'selected',
      ids: Array.from({ length: count }, (_, index) => index + 1),
      sorting: [],
    })
    expect(exportStatusText(ids(1), ok(0, 1))).toBe(
      'Exported 0 of 1 selected record. 1 is no longer available.',
    )
    expect(exportStatusText(ids(5), ok(3, 2))).toBe(
      'Exported 3 of 5 selected records. 2 are no longer available.',
    )
    const oneExpected: ExportRequest = {
      ...queryRequest,
      expectedCount: 3,
      excludeIds: [7, 120],
    }
    expect(exportStatusText(oneExpected, ok(0))).toBe(
      'Exported 0 records. 1 was selected when you chose all matching.',
    )
    expect(exportStatusText(oneExpected, ok(1))).toBe('Exported 1 record.')
    // Refusal wins over everything else.
    expect(
      exportStatusText(ids(5), { ok: false, reason: 'Not allowed.' }),
    ).toBe('Export failed: Not allowed.')
  })

  it('returns copies, so the page cannot edit server records', async () => {
    const server = createIssueServer()
    const first = await server.exportRecords(idsRequest)
    if (!first.ok) throw new Error(first.reason)
    const [record] = first.records
    if (record) record.title = 'Edited'
    expect(await exportCsv(idsRequest, server)).toContain(
      'Avery,"Fix export, then retry"',
    )
  })

  it('gives each server its own records', async () => {
    const changed = createIssueServer()
    await changed.deleteIssue(58)
    expect(await status(idsRequest)).toBe('Exported 4 records.')
  })
})

function createRecords(count: number): Issue[] {
  return Array.from({ length: count }, (_, index) => ({
    number: index + 1,
    owner: 'Avery',
    title: `Issue ${String(index + 1)}`,
    status: 'open',
    internalNotes: '',
  }))
}
