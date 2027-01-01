import { CalendarDate, isWeekend } from '@internationalized/date'
import { describe } from 'vitest'

import {
  planGantt,
  type GanttDependency,
  type GanttDependencyType,
  type GanttProject,
  type GanttTask,
} from '../../packages/core/src/gantt'
import { bench } from './bench'

/*
 * The planning rules at the size that the contract names
 * (docs/components/gantt-spec.md, "Guardrails"): 2,000 tasks with 3,000 links,
 * recalculated within a frame of 16ms while someone drags a bar.
 *
 * Not part of `pnpm verify` or CI: timings are machine-dependent, so run
 * `pnpm bench:gantt` to compare a change against `master` on one host.
 */

const TASKS = 2000
const LINKS = 3000
const TYPES: readonly GanttDependencyType[] = [
  'finish-to-start',
  'finish-to-start',
  'start-to-start',
  'finish-to-finish',
]
const FIRST = new CalendarDate(2027, 1, 4)

/** Groups of ten tasks under a parent. Links go to one of the next 30 tasks. */
function project(): GanttProject {
  const tasks = Array.from({ length: TASKS }, (_, index): GanttTask => {
    const start = FIRST.add({ days: Math.floor(index / 4) })
    return {
      id: String(index),
      title: `Task ${String(index)}`,
      schedule: {
        kind: 'span',
        start,
        finish: start.add({ days: 1 + (index % 7) }),
      },
      ...(index % 10 !== 0 && { parentId: String(index - (index % 10)) }),
      ...(index % 50 === 3 && { deadline: start.add({ days: 30 }) }),
      ...(index % 40 === 7 && { constraints: { startNoEarlierThan: start } }),
    }
  })
  const isParent = (index: number) => index % 10 === 0
  const dependencies = Array.from(
    { length: LINKS },
    (_, index): GanttDependency => {
      const from = (index * 7) % (TASKS - 40)
      const predecessor = isParent(from) ? from + 1 : from
      const to = predecessor + 1 + ((index * 13) % 30)
      return {
        id: `l${String(index)}`,
        type: TYPES[index % TYPES.length] ?? 'finish-to-start',
        predecessorId: String(predecessor),
        successorId: String(isParent(to) ? to + 1 : to),
      }
    },
  )
  return {
    tasks,
    dependencies,
    isNonWorkingDay: (date) => isWeekend(date, 'en-US'),
  }
}

const plan = project()
const changed = ['1']

describe('planGantt with 2,000 tasks and 3,000 links', () => {
  bench('the whole plan', () => {
    planGantt(plan)
  })

  bench('one changed task', () => {
    planGantt(plan, { changed })
  })

  bench('the dates as they are', () => {
    planGantt(plan, { changed: [] })
  })
})
