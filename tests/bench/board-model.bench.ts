import {
  indexBoard,
  type BoardCard,
  type BoardColumn,
} from '../../packages/core/src/board'
import { describe } from 'vitest'

import { positionOptions } from '../../packages/vue/src/board-model'
import { bench } from './bench'

/*
 * GhostBoard grouping and indexing at the representative scale
 * (docs/components/board-spec.md, "Performance"): 8 columns and 480 cards,
 * one column of 300 and one empty, with 20 cards that cannot move.
 *
 * Not part of `pnpm verify` or CI: timings are machine-dependent, so run
 * `pnpm bench:board` to compare a change against `master` on one host.
 */

const sizes = [300, 60, 40, 30, 20, 20, 10, 0]
const columns: BoardColumn[] = sizes.map((_, i) => ({
  id: `c${String(i)}`,
  title: `Lane ${String(i + 1)}`,
}))
const cards: BoardCard[] = sizes.flatMap((size, column) =>
  Array.from({ length: size }, (_, i) => ({
    id: `c${String(column)}-${String(i)}`,
    columnId: `c${String(column)}`,
    title: `Card ${String(column)}.${String(i)}`,
    movable: !(column === 1 && i < 20),
  })),
)
const index = indexBoard(columns, cards)

describe('GhostBoard model', () => {
  bench('index 8 columns and 480 cards', () => {
    indexBoard(columns, cards)
  })

  bench('position options in the 300-card column', () => {
    positionOptions(index, 'c0-150', 'c0')
  })
})
