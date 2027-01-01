import { getCurrentInstance, onBeforeUnmount } from 'vue'

import type { GanttZoom } from './use-gantt-zoom'

/** Renders this part at once before the page prints, when the whole range is drawn. */
export function useGanttPrint({ printed }: GanttZoom): void {
  const instance = getCurrentInstance()
  const draw = () => {
    instance?.update()
  }
  printed.add(draw)
  onBeforeUnmount(() => printed.delete(draw))
}
