/** @vitest-environment node */

import { CalendarDate } from '@internationalized/date'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it } from 'vitest'

import { setHostTimeZone } from '../test-fixtures/host-time-zone'
import GhostGantt from './GhostGantt.vue'
import type { GanttTask, GanttTaskError, GhostGanttProps } from './ghost-gantt'
import { useGhostGanttPlanning } from './use-ghost-gantt-planning'
import { useGhostGanttRowWindow } from './use-ghost-gantt-row-window'

const june = (day: number) => new CalendarDate(2027, 6, day)

const tasks: GanttTask[] = [
  {
    id: 'release',
    title: 'Release',
    schedule: { kind: 'span', start: june(1), finish: june(10) },
  },
  {
    id: 'design',
    parentId: 'release',
    title: 'Design',
    schedule: { kind: 'span', start: june(1), finish: june(3) },
    editable: true,
  },
  {
    id: 'launch',
    parentId: 'release',
    title: 'Launch',
    schedule: { kind: 'milestone', date: june(9) },
    editable: true,
  },
]

function render(
  data: GanttTask[],
  taskErrors: GanttTaskError[] = [],
  columns?: GhostGanttProps['columns'],
  rowWindow?: GhostGanttProps['rowWindow'],
  features?: () => GhostGanttProps['features'],
) {
  return renderToString(
    createSSRApp(
      defineComponent({
        setup() {
          const given = features?.()
          return () =>
            h(
              GhostGantt,
              {
                ...(given && { features: given }),
                'aria-label': 'Release plan',
                tasks: data,
                range: { start: june(1), finish: june(30) },
                today: june(4),
                taskErrors,
                ...(columns && { columns }),
                ...(rowWindow && { rowWindow }),
                dependencies: [
                  {
                    id: 'design-launch',
                    type: 'finish-to-start',
                    predecessorId: 'design',
                    successorId: 'launch',
                  },
                ],
              },
              { empty: () => 'No tasks.' },
            )
        },
      }),
    ),
  )
}

const tabindexes = (html: string) =>
  [...html.matchAll(/role="row"[^>]*tabindex="(-?\d)"/g)].map(
    (match) => match[1],
  )

describe('GhostGantt SSR', () => {
  const originalTz: unknown = Reflect.get(process.env, 'TZ')
  afterEach(() => {
    setHostTimeZone(originalTz)
  })

  it('renders the first row as the only Tab stop, with no editor or announcement', async () => {
    expect(typeof document).toBe('undefined')
    const html = await render(tasks)
    expect(html).toBe(await render(tasks))
    expect(html).toContain('role="treegrid"')
    expect(tabindexes(html)).toEqual(['0', '-1', '-1'])
    expect(html).not.toContain('role="dialog"')
    expect(html).not.toContain('<input')
    expect(html).not.toContain('data-state="previewing"')
    expect(html).toMatch(/data-part="status"[^>]*>(?:<!--[^>]*-->|\s)*<\/span>/)
    expect(html).toContain('June 1 to June 3, 3 days')
    expect(html).toContain('data-part="today"')
  })

  it('renders identical markup in every time zone', async () => {
    setHostTimeZone('America/Los_Angeles')
    const losAngeles = await render(tasks)
    setHostTimeZone('Pacific/Kiritimati')
    const kiritimati = await render(tasks)
    setHostTimeZone('Pacific/Pago_Pago')
    const pagoPago = await render(tasks)
    expect(kiritimati).toBe(losAngeles)
    expect(pagoPago).toBe(losAngeles)
  })

  it('renders server errors visibly with matching description IDs', async () => {
    const html = await render(tasks, [
      { taskId: 'design', message: 'Design not moved.' },
    ])
    const describedBy =
      /data-invalid[^>]*aria-describedby="([^"]+ [^"]+)"/.exec(html)?.[1] ?? ''
    const errorId = describedBy.split(' ')[1] ?? 'missing'
    expect(html).toMatch(
      new RegExp(
        `id="${errorId}"[^>]*data-part="error"[^>]*>Design not moved.`,
      ),
    )
  })

  it('renders the empty chart as the Tab stop with its empty state', async () => {
    const html = await render([])
    expect(html).toMatch(
      /role="treegrid"[^>]*tabindex="0"|tabindex="0"[^>]*role="treegrid"/,
    )
    expect(html).toContain('No tasks.')
  })

  it('renders the application columns, and hidden dependencies that still describe a row', async () => {
    const html = await render(
      tasks,
      [],
      [
        {
          id: 'level',
          header: 'Level',
          text: (task) => task.parentId ?? 'Top',
        },
      ],
    )
    expect(html).toMatch(/--ghost-gantt-columns: ?1/)
    expect(html).toMatch(/--ghost-gantt-dependencies: ?0/)
    // The header, then the cell of the first row.
    const [header, cell] = html
      .split('data-column-id="level"')
      .slice(1)
      .map((rest) => rest.split('</div>')[0])
    expect(header).toContain('Level')
    expect(cell).toContain('Top')
    const describedBy = [...html.matchAll(/aria-describedby="([^" ]+)"/g)].at(
      -1,
    )?.[1]
    expect(html).toMatch(
      new RegExp(`id="${describedBy ?? 'missing'}"[^>]*position: ?absolute`),
    )
  })

  it('renders only the first rows with a row window, and says how many there are', async () => {
    const plan = Array.from({ length: 100 }, (_, at): GanttTask => ({
      id: `task-${String(at)}`,
      title: `Task ${String(at)}`,
      schedule: { kind: 'milestone', date: june(9) },
    }))
    const html = await render(plan, [], undefined, useGhostGanttRowWindow())
    expect(tabindexes(html)).toEqual(['0', ...Array<string>(19).fill('-1')])
    expect(html).toContain('aria-rowcount="101"')
    expect(html).toContain('aria-rowindex="21"')
    expect(html).toContain('data-virtual-spacer')

    const more = await render(
      plan,
      [],
      undefined,
      useGhostGanttRowWindow({ initialRowCount: 40 }),
    )
    expect(tabindexes(more)).toHaveLength(40)
  })

  it('renders what planning shows', async () => {
    const plan = tasks.map((task): GanttTask =>
      task.id === 'launch' ? { ...task, deadline: june(8) } : task,
    )
    const html = await render(plan, [], undefined, undefined, () => [
      useGhostGanttPlanning({ showCritical: true, showFloat: true }),
    ])
    expect(html).toContain('data-gantt-critical')
    expect(html).toContain('data-part="deadline"')
    expect(html).toContain('Deadline June 8, 1 working day late.')
  })
})
