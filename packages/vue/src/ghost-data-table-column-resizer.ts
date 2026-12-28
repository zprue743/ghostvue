/** Props for {@link GhostDataTableColumnResizer}. */
export interface GhostDataTableColumnResizerProps {
  /** The column whose header holds the handle. */
  columnId: string
  /** Accessible name, such as "Width of Customer". */
  label: string
  /**
   * Width in CSS pixels by column id: the same record as `columnWidths` on the
   * table. Bind it with `v-model:widths`, because the table shows only what it
   * is given.
   * @default undefined
   */
  widths?: Readonly<Record<string, number>> | undefined
  /**
   * Smallest width in pixels.
   * @default 48
   */
  min?: number
  /**
   * Largest width in pixels.
   * @default 1000
   */
  max?: number
  /**
   * Pixels for each arrow key.
   * @default 16
   */
  step?: number
  /**
   * What a screen reader says for the value.
   * @default (width) => `${width} pixels`
   */
  valueText?: (width: number) => string
  /**
   * Shows the handle without a Tab stop or a reaction.
   * @default false
   */
  disabled?: boolean
}

/** Payload of the `resizeEnd` event of {@link GhostDataTableColumnResizer}. */
export interface GhostDataTableColumnResizeEndEvent {
  /** The column that was resized. */
  columnId: string
  /** Its new width in pixels. */
  width: number
}

/** Events of {@link GhostDataTableColumnResizer}. */
export interface GhostDataTableColumnResizerEmits {
  /**
   * A new record for each change, at most once per frame while dragging. It
   * holds the width of every rendered column, so the others stay as they are.
   */
  'update:widths': [widths: Record<string, number>]
  /**
   * Once after a finished drag or a key press that changed the width. Not after
   * a canceled drag. Use it to save the widths.
   */
  resizeEnd: [event: GhostDataTableColumnResizeEndEvent]
}

/** Template ref contract for {@link GhostDataTableColumnResizer}. */
export interface GhostDataTableColumnResizerExposed {
  /** The handle after mount; null before mount. */
  readonly element: HTMLElement | null
}
