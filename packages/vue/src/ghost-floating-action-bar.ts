/** Built-in text of {@link GhostFloatingActionBar}, merged over the defaults. */
export interface GhostFloatingActionBarMessages {
  /** Announced when the bar appears. "File actions available" */
  opened: (label: string) => string
}

/** Props for the headless and themed {@link GhostFloatingActionBar}. */
export interface GhostFloatingActionBarProps {
  /**
   * Whether the bar is shown. Derive it from your selection, such as
   * `selected.length > 0`. The bar never changes it.
   */
  open: boolean
  /** Names the toolbar inside the bar. Also used in the announcement. */
  label: string
  /**
   * Resolves the element that receives focus when the bar closes with focus
   * inside. Return `null` to use the element that had focus before it entered
   * the bar.
   * @default undefined
   */
  returnFocus?: (() => HTMLElement | null) | undefined
  /**
   * Text overrides, merged over the defaults.
   * @default {}
   */
  messages?: Partial<GhostFloatingActionBarMessages>
}

/** Slots of {@link GhostFloatingActionBar}. */
export interface GhostFloatingActionBarSlots {
  /** The controls, inside the toolbar. */
  default?(): unknown
  /** Text before the toolbar, such as the count. Describes the toolbar. */
  summary?(): unknown
}

/** Template ref contract for {@link GhostFloatingActionBar}. */
export interface GhostFloatingActionBarExposed {
  /** The bar, or `null` while it is closed. */
  readonly element: HTMLElement | null
  /**
   * Focuses the toolbar's current stop. Does nothing while the bar is closed.
   */
  focus(options?: FocusOptions): void
}
