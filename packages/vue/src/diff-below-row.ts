import {
  h,
  type CSSProperties,
  type SlotsType,
  type SetupContext,
  type VNode,
} from 'vue'

import { DIFF_SIDES, sideSelection } from './diff-sides'
import { isEmptyChildren } from './vnode-content'

/** Private: visible width of the viewport, set by GhostDiff after mount. */
export const DIFF_VISIBLE_WIDTH = '--_ghost-diff-visible-width'

const CELL_STYLE: CSSProperties = {
  '-webkit-user-select': 'text',
  userSelect: 'text',
}

/*
 * While the code scrolls sideways, the content stays at the start of the
 * visible area and is as wide as it. A maximum rather than a width: a fixed
 * width would hold the table, and with it a parent that sizes to its content,
 * open at the width measured last.
 */
const CONTENT_STYLE: CSSProperties = {
  boxSizing: 'border-box',
  left: 0,
  maxWidth: `var(${DIFF_VISIBLE_WIDTH}, none)`,
  position: 'sticky',
}

/**
 * Row under one line of a GhostDiff, there only while the `belowLine` slot
 * renders something. A component of its own, so the slot runs once per line and
 * a change in one thread does not render the lines again.
 */
export function DiffBelowRow(
  _props: object,
  { slots }: SetupContext<object, SlotsType<{ default?: object }>>,
): VNode | null {
  const content = slots.default?.({}) ?? []
  if (isEmptyChildren(content)) return null
  return h('tr', { 'data-part': 'below-row' }, [
    h('td', { 'data-part': 'below', colspan: 4, style: CELL_STYLE }, [
      h('div', { style: CONTENT_STYLE }, content),
    ]),
  ])
}

/**
 * The same row for GhostDiffSideBySide, with a cell for each side. A side whose
 * slot renders nothing gets an empty cell.
 */
export function DiffBelowSides(
  _props: object,
  {
    slots,
  }: SetupContext<object, SlotsType<{ before?: object; after?: object }>>,
): VNode | null {
  const sides = DIFF_SIDES.map((side) => slots[side]?.({}) ?? [])
  if (sides.every(isEmptyChildren)) return null
  return h(
    'tr',
    { 'data-part': 'below-row' },
    sides.map((content, index) =>
      isEmptyChildren(content)
        ? h('td', { 'data-part': 'empty', colspan: 2 })
        : h(
            'td',
            {
              'data-part': 'below',
              colspan: 2,
              style: sideSelection(index === 0 ? 'before' : 'after'),
            },
            [h('div', content)],
          ),
    ),
  )
}
