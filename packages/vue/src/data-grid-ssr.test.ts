/** @vitest-environment node */

import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'

import GhostDataGrid from './GhostDataGrid.vue'
import type { DataGridCellError, DataGridColumnDef } from './ghost-data-grid'

interface Task {
  id: string
  name: string
  estimate: number
}

const tasks: Task[] = [
  { id: 'design', name: 'Design', estimate: 2 },
  { id: 'build', name: 'Build', estimate: 3 },
]

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
  },
]

function render(
  data: Task[],
  cellErrors: DataGridCellError[] = [],
  gridColumns: DataGridColumnDef<Task>[] = columns,
) {
  return renderToString(
    createSSRApp(
      defineComponent({
        setup: () => () =>
          h(
            GhostDataGrid<Task>,
            {
              'aria-label': 'Sprint tasks',
              data,
              columns: gridColumns,
              getRowId: (task: Task) => task.id,
              cellErrors,
            },
            { empty: () => 'No tasks.' },
          ),
      }),
    ),
  )
}

const tabindexes = (html: string) =>
  [...html.matchAll(/tabindex="(-?\d)"/g)].map((match) => match[1])

describe('GhostDataGrid SSR', () => {
  it('adds no style without widths and pins', async () => {
    const html = await render(tasks)
    expect(html).toContain('<table')
    expect(html).not.toContain('style=""')
    expect(html).not.toContain('<colgroup')
  })

  it('renders the first data cell as the only Tab stop, with no editor', async () => {
    expect(typeof document).toBe('undefined')
    const html = await render(tasks)
    expect(html).toBe(await render(tasks))
    expect(html).toContain('role="grid"')
    expect(html).toMatch(
      /<th[^>]*role="rowheader"[^>]*tabindex="0"[^>]*>Design/,
    )
    expect(tabindexes(html)).toEqual(['0', '-1', '-1', '-1'])
    expect(html).not.toContain('data-part="editor"')
    expect(html).not.toContain('<input')
    // The status element renders empty.
    expect(html).toMatch(/data-part="status"[^>]*>(?:<!--[^>]*-->|\s)*<\/span>/)
  })

  it('renders the empty grid as the Tab stop with its empty state', async () => {
    const html = await render([])
    expect(html).toMatch(/<table[^>]*role="grid"[^>]*tabindex="0"/)
    expect(tabindexes(html)).toEqual(['0'])
    expect(html).toContain('No tasks.')
    const describedBy =
      /<table[^>]*aria-describedby="([^"]+)"/.exec(html)?.[1] ?? ''
    expect(describedBy).not.toBe('')
    expect(html).toContain(`id="${describedBy}"`)
  })

  it('renders server errors with matching description IDs', async () => {
    const html = await render(tasks, [
      {
        rowId: 'build',
        columnId: 'estimate',
        message: 'Build estimate not saved.',
      },
    ])
    const id =
      /aria-describedby="([^"]+)"[^>]*data-part="cell"/.exec(html)?.[1] ?? ''
    expect(id).not.toBe('')
    expect(html).toMatch(
      new RegExp(
        `id="${id}"[^>]*data-part="cell-error"[^>]*>\\s*Build estimate not saved.`,
      ),
    )
    expect(html).toContain('data-invalid="true"')
  })

  it('renders the column hooks with the ID escaped', async () => {
    const html = await render(
      [{ id: 'design', name: 'Design', estimate: 2 }],
      [],
      [
        { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
        {
          id: `"><script>'&`,
          header: 'Estimate',
          accessorKey: 'estimate',
          align: 'end',
        },
      ],
    )
    expect(html).not.toContain('<script>')
    expect(
      [...html.matchAll(/<t[hd]\s[^>]*>/g)].map(([tag]) => [
        /data-column-id="([^"]*)"/.exec(tag)?.[1],
        /data-align="([^"]*)"/.exec(tag)?.[1],
      ]),
    ).toEqual([
      ['task', undefined],
      ['&quot;&gt;&lt;script&gt;&#39;&amp;', 'end'],
      ['task', undefined],
      ['&quot;&gt;&lt;script&gt;&#39;&amp;', 'end'],
    ])
  })

  it('renders an entry with draftText exactly like one without', async () => {
    const message = 'Build estimate not saved.'
    const html = await render(tasks, [
      { rowId: 'build', columnId: 'estimate', message, draftText: '12' },
    ])
    expect(html).toBe(
      await render(tasks, [{ rowId: 'build', columnId: 'estimate', message }]),
    )
    expect(html).not.toContain('<input')
    expect(html).not.toContain('12')
  })
})
