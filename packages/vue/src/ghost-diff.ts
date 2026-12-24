import type { VNode } from 'vue'

/** One line of a {@link GhostDiff}, as passed to the `line` slot. */
export interface GhostDiffLine {
  /** Whether the line was added, removed, or is the same in both texts. */
  change: 'added' | 'removed' | 'unchanged'
  /** The line's text, without its line ending. */
  text: string
  /** 1-based line number in `before`; `null` for an added line. */
  beforeLine: number | null
  /** 1-based line number in `after`; `null` for a removed line. */
  afterLine: number | null
}

/** Text overrides for {@link GhostDiff}, merged over the defaults. */
export interface GhostDiffMessages {
  /** Accessible name of the table and of the scrolling region. */
  label: (title: string | undefined) => string
  /** Header text when at least one line was added or removed. */
  summary: (added: number, removed: number) => string
  /** Header text when no line was added or removed. */
  noChanges: string
  /** Marker text for a run of skipped unchanged lines. */
  skipped: (count: number) => string
  /** Note when lines shown as unchanged end differently in the two texts. */
  lineEndings: (count: number) => string
  /** Text equivalent of the plus sign. */
  added: string
  /** Text equivalent of the minus sign. */
  removed: string
  /** Header of the old line number column, for assistive technology only. */
  beforeLineHeader: string
  /** Header of the new line number column, for assistive technology only. */
  afterLineHeader: string
  /** Header of the change column, for assistive technology only. */
  changeHeader: string
  /** Header of the text column, for assistive technology only. */
  contentHeader: string
}

/** Props for the headless and themed {@link GhostDiff}. */
export interface GhostDiffProps {
  /**
   * The old text. An empty string means there was no text, so every line of
   * `after` is added (a new file).
   */
  before: string
  /**
   * The new text. An empty string means every line of `before` is removed (a
   * deleted file).
   */
  after: string
  /**
   * Header title, usually a file name. Also part of the table's accessible
   * name, so pass it when a page has more than one diff. Replaces the native
   * `title` attribute.
   */
  title?: string | undefined
  /**
   * Unchanged lines kept on each side of a change. A whole number of 0 or
   * more, or `Infinity` to show every line. Any other value warns in
   * development and `3` is used.
   * @default 3
   */
  contextLines?: number
  /**
   * `false` keeps each line on one row and scrolls sideways. `true` wraps long
   * lines, which suits prose. Spaces and tabs are preserved in both.
   * @default false
   */
  wrap?: boolean
  /**
   * Text overrides, merged over the defaults. Read at render.
   * @default {}
   */
  messages?: Partial<GhostDiffMessages>
}

/** Slots of {@link GhostDiff}. */
export interface GhostDiffSlots {
  /**
   * Replaces the title text, for example with a heading. The accessible name
   * of the table still comes from the `title` prop, so pass both.
   */
  title?: () => VNode[]
  /** Controls for the whole diff, after the summary in the header. */
  actions?: () => VNode[]
  /**
   * Replaces the text of one line, for highlighted tokens. Phrasing content
   * only, with the same characters as `line.text` and no line break.
   */
  line?: (props: {
    /** The line being rendered. */
    line: GhostDiffLine
  }) => VNode[]
}

/** Template ref contract of {@link GhostDiff}. */
export interface GhostDiffExposed {
  /** Root element; `null` before mount and after unmount. */
  readonly element: HTMLElement | null
  /** Number of added lines. */
  readonly added: number
  /** Number of removed lines. */
  readonly removed: number
}
