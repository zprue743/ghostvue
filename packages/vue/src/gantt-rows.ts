import {
  defineComponent,
  h,
  renderSlot,
  withMemo,
  type FunctionalComponent,
  type Slot,
  type SlotsType,
  type VNode,
} from 'vue'

import { useGanttContext } from './gantt-context'
import type { GanttMountedRow } from './use-gantt-controller'

/** A row that renders only when it changes, not each time that others are mounted. */
const WindowRow: FunctionalComponent<{ row: GanttMountedRow; draw: Slot }> = ({
  row,
  draw,
}) => renderSlot({ default: draw }, 'default', { ...row })
WindowRow.props = ['row', 'draw']

/**
 * Renders rows with its slot, and the wrappers of a row window around them. It reads
 * them itself: a part that renders again can have a new slot for every row.
 */
export const GanttRows = defineComponent({
  slots: Object as SlotsType<{ default: GanttMountedRow }>,
  setup(_props, { slots }) {
    const { gantt } = useGanttContext('GanttRows')
    const render = (place: GanttMountedRow): VNode =>
      place.entry
        ? renderSlot(slots, 'default', { ...place })
        : place.rows
          ? h(
              'div',
              { key: place.key },
              place.rows.map((row) =>
                row.entry
                  ? h(WindowRow, { key: row.key, row, draw: slots.default })
                  : render(row),
              ),
            )
          : h('div', {
              key: place.key,
              'aria-hidden': 'true',
              'data-virtual-spacer': '',
              style: { blockSize: `${String(place.size)}px` },
            })
    /* There are many without mounted rows, and a scroll changes few of them. */
    const cache: unknown[] = []
    return () =>
      gantt.rowPlaces.value.map((place, at) =>
        place.size === undefined
          ? render(place)
          : withMemo([place], () => render(place), cache, at),
      )
  },
})
