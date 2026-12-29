import type { ComputedRef, InjectionKey, ShallowRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { SplitterLimits } from './splitter-layout'

/** A length in percent of the splitter, or in pixels such as `'200px'`. */
export type GhostSplitterLength = number | `${number}px`

/** Side of the splitter a panel is on, in reading direction. */
export type GhostSplitterSide = 'start' | 'end'

/** Props for the headless and themed {@link GhostSplitter}. */
export interface GhostSplitterProps {
  /**
   * Controlled size of the primary panel, in percent of the splitter. Omit to
   * run uncontrolled from `defaultSize`.
   * @default undefined
   */
  size?: number | undefined
  /**
   * Initial size when `size` is omitted.
   * @default 50
   */
  defaultSize?: number
  /**
   * The panel that `size`, `min` and `collapsed` are about. The other one takes
   * the rest.
   * @default 'start'
   */
  primary?: GhostSplitterSide
  /**
   * `horizontal` puts the panels side by side, `vertical` puts one above the
   * other. A vertical splitter needs a height.
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical'
  /**
   * Smallest size of the primary panel, in percent (`20`) or pixels
   * (`'200px'`).
   * @default 10
   */
  min?: GhostSplitterLength
  /**
   * Smallest size of the other panel, in percent (`20`) or pixels
   * (`'200px'`). This limits how large the primary panel can get.
   * @default 10
   */
  secondaryMin?: GhostSplitterLength
  /**
   * Percent per arrow key.
   * @default 5
   */
  step?: number
  /**
   * Whether the primary panel can collapse, with `Enter` or by dragging it
   * smaller than half of `min`.
   * @default false
   */
  collapsible?: boolean
  /**
   * Controlled collapsed state. Omit to run uncontrolled from
   * `defaultCollapsed`. Needs `collapsible`.
   * @default undefined
   */
  collapsed?: boolean | undefined
  /**
   * Initial collapsed state when `collapsed` is omitted.
   * @default false
   */
  defaultCollapsed?: boolean
  /**
   * Fixes the size. The handle leaves the Tab order.
   * @default false
   */
  disabled?: boolean
  /**
   * Turns the splitter into ordinary blocks, one below the other, for a screen
   * without room for two panels. Both panels are shown at the height of their
   * content, the handle is hidden, and `size` and `collapsed` are kept for later.
   * @default false
   */
  unsplit?: boolean
}

/** Payload of the `resizeEnd` event of {@link GhostSplitter}. */
export interface GhostSplitterResizeEndEvent {
  /** Size of the primary panel in percent, or the size it comes back to. */
  size: number
  /** Whether the primary panel is collapsed. */
  collapsed: boolean
}

/** Events of {@link GhostSplitter}. */
export interface GhostSplitterEmits {
  /** The user changed the size. Also while dragging. */
  'update:size': [size: number]
  /** The user collapsed the primary panel or opened it. */
  'update:collapsed': [collapsed: boolean]
  /**
   * Once after a completed drag or a key press that changed something, after the
   * models. Use it to save the layout.
   */
  resizeEnd: [event: GhostSplitterResizeEndEvent]
}

/** Props for {@link GhostSplitterPanel}. */
export interface GhostSplitterPanelProps {
  /** Which of the two panels this is. */
  side: GhostSplitterSide
}

/**
 * {@link GhostSplitterHandle} has no props of its own. Name it with `aria-label`
 * or `aria-labelledby`.
 */
export type GhostSplitterHandleProps = GhostHostAttributes<'div'>

/** Template ref contract for {@link GhostSplitter} and its parts. */
export interface GhostSplitterExposed {
  /** The element after mount; null before mount. */
  readonly element: HTMLElement | null
}

/** What the root shares with its parts. */
export interface GhostSplitterContext {
  readonly orientation: ComputedRef<'horizontal' | 'vertical'>
  readonly primary: ComputedRef<GhostSplitterSide>
  readonly disabled: ComputedRef<boolean>
  readonly isUnsplit: ComputedRef<boolean>
  readonly isCollapsible: ComputedRef<boolean>
  /** Never while unsplit, because nothing could open the panel again. */
  readonly isCollapsed: ComputedRef<boolean>
  readonly isDragging: ShallowRef<boolean>
  readonly min: ComputedRef<string>
  readonly secondaryMin: ComputedRef<string>
  readonly step: ComputedRef<number>
  /** What the user chose, as a valid percent. */
  readonly size: ComputedRef<number>
  /** What is drawn now, and the limits that apply now. */
  readonly limits: ComputedRef<SplitterLimits>
  /** Starts a change by the user. The result undoes it. */
  snapshot: () => () => void
  /** Reads the sizes of the splitter again and returns its length in pixels. */
  measure: () => number
  set: (next: { size?: number; collapsed?: boolean }) => void
  /**
   * Reports the end of a change by the user. A panel that ended collapsed gets
   * `sizeWhenCollapsed` as the size to come back to.
   */
  commit: (sizeWhenCollapsed?: number) => void
  readonly root: Readonly<ShallowRef<HTMLElement | null>>
  readonly handle: ShallowRef<HTMLElement | null>
  readonly panels: Record<GhostSplitterSide, ShallowRef<HTMLElement | null>>
  readonly panelIds: Record<GhostSplitterSide, ShallowRef<string>>
}

export const ghostSplitterContextKey: InjectionKey<GhostSplitterContext> =
  Symbol('ghost-splitter')
