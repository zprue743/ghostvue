import { describe, expect, it } from 'vitest'

import { splitGanttRows } from './use-ghost-gantt-row-window'

type Blocks = ReturnType<typeof splitGanttRows>

const range = (from: number, count: number, prefix = 'task') =>
  Array.from({ length: count }, (_, at) => `${prefix}-${String(from + at)}`)
const sizes = (blocks: Blocks) => blocks.map(({ ids }) => ids.length)
const keyOf = (blocks: Blocks, id: string) =>
  blocks.find(({ ids }) => ids.includes(id))?.key

describe('splitGanttRows', () => {
  it('puts 16 rows in each block, in order', () => {
    const ids = range(1, 40)
    const blocks = splitGanttRows(ids)
    expect(sizes(blocks)).toEqual([16, 16, 8])
    expect(blocks.flatMap(({ ids }) => ids)).toEqual(ids)
    expect(splitGanttRows([])).toEqual([])
  })

  it('leaves rows in their block when others come or go', () => {
    const ids = range(1, 48)
    const first = splitGanttRows(ids)
    const more = [...ids.slice(0, 20), ...range(1, 5, 'new'), ...ids.slice(20)]
    const second = splitGanttRows(more, first)
    expect(sizes(second)).toEqual([16, 21, 16])
    const less = more.filter((id) => id.startsWith('task') && id !== 'task-3')
    const third = splitGanttRows(less, second)
    expect(sizes(third)).toEqual([15, 16, 16])
    for (const id of less) expect(keyOf(third, id)).toBe(keyOf(first, id))
  })

  it('splits a block that an opened group makes too long, after the group', () => {
    const ids = range(1, 48)
    const first = splitGanttRows(ids)
    const open = [
      ...ids.slice(0, 20),
      ...range(1, 50, 'child'),
      ...ids.slice(20),
    ]
    const blocks = splitGanttRows(open, first, 'task-20')
    expect(sizes(blocks)).toEqual([16, 32, 16, 16, 2, 16])
    for (const id of [...ids.slice(0, 20), ...ids.slice(32)])
      expect(keyOf(blocks, id)).toBe(keyOf(first, id))
  })

  it('keeps the active row in its block when rows before it make that too long', () => {
    const ids = range(1, 48)
    const first = splitGanttRows(ids)
    const more = [...ids.slice(0, 17), ...range(1, 50, 'new'), ...ids.slice(17)]
    const blocks = splitGanttRows(more, first, 'task-20')
    expect(keyOf(blocks, 'task-20')).toBe(keyOf(first, 'task-20'))
    expect(keyOf(blocks, 'task-17')).not.toBe(keyOf(first, 'task-17'))
  })

  it('holds for any order of changes', () => {
    // Numbers that look random, and are the same in each run.
    let seed = 7
    const random = (limit: number) => {
      seed = (seed * 48271) % 2147483647
      return seed % limit
    }
    let ids = range(1, 200)
    let blocks = splitGanttRows(ids)
    for (let step = 0; step < 400; step += 1) {
      const at = random(ids.length)
      const change = random(5)
      const added =
        change <= 1
          ? [`one-${String(step)}`]
          : change === 2
            ? range(1, random(60), String(step))
            : []
      const removed = change === 3 ? random(40) : 0
      ids =
        change === 4
          ? [...ids.slice(at), ...ids.slice(0, at)]
          : [...ids.slice(0, at), ...added, ...ids.slice(at + removed)]
      if (ids.length === 0) ids = range(1, 50, String(step))

      const active = ids[random(ids.length)] ?? ''
      const last = blocks
      blocks = splitGanttRows(ids, last, active)
      expect(blocks.flatMap(({ ids }) => ids)).toEqual(ids)
      expect(new Set(blocks.map(({ key }) => key)).size).toBe(blocks.length)
      expect(Math.max(...sizes(blocks))).toBeLessThanOrEqual(32)
      const before = keyOf(last, active)
      if (before !== undefined) expect(keyOf(blocks, active)).toBe(before)
    }
  })
})
