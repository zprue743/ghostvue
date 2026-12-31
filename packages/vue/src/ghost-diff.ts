import type { GhostDiffLine } from '@ghostvue/core/diff'
import type { VNode } from 'vue'

export type { GhostDiffLine } from '@ghostvue/core/diff'

/** One run of changed lines, without the unchanged lines around it. */
export interface GhostDiffHunk {
  /** Position among the hunks of this diff, from 0. */
  index: number
  /** First line it replaces in `before`, 1-based. */
  beforeStart: number
  /** Number of lines it removes. 0 for an insertion before `beforeStart`. */
  beforeCount: number
  /** First line it brings from `after`, 1-based. */
  afterStart: number
  /** Number of lines it adds. 0 for a deletion. */
  afterCount: number
}

/** One line of a {@link GhostDiffSourceHunk}. */
export interface GhostDiffSourceLine {
  /** Whether the line was added, removed, or is the same in both texts. */
  readonly change: 'added' | 'removed' | 'unchanged'
  /** The line's text, without its line ending. */
  readonly text: string
}

/** A part of a diff: changed lines with the unchanged lines around them. */
export interface GhostDiffSourceHunk {
  /**
   * Number of its first line in the old text, 1-based. Not read when no line of
   * the hunk is in the old text.
   */
  readonly beforeStart: number
  /**
   * Number of its first line in the new text, 1-based. Not read when no line of
   * the hunk is in the new text.
   */
  readonly afterStart: number
  /** Its lines in order, removed ones before the added ones that replace them. */
  readonly lines: readonly GhostDiffSourceLine[]
}

/** Props of {@link GhostDiffWords}. */
export interface GhostDiffWordsProps {
  /** The `line` slot prop of `GhostDiff`. */
  line: GhostDiffLine
}

/**
 * Text overrides for {@link GhostDiff} and {@link GhostDiffSideBySide}, merged
 * over the defaults.
 */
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
  /**
   * Header of the old text column in {@link GhostDiffSideBySide}, for assistive
   * technology only.
   */
  beforeContentHeader: string
  /**
   * Header of the new text column in {@link GhostDiffSideBySide}, for assistive
   * technology only.
   */
  afterContentHeader: string
}

/** Props for the headless and themed {@link GhostDiff} that compares two texts. */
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
   * Number of the first line of `before`, 1-based, for an excerpt of a file.
   * Moves every old line number that is shown or given to a slot. A number
   * below 1, a fraction or `NaN` warns in development and counts as 1.
   * @default 1
   */
  beforeStart?: number
  /**
   * Number of the first line of `after`, 1-based, like `beforeStart` for the
   * new text.
   * @default 1
   */
  afterStart?: number
  /**
   * Header title, usually a file name. Also part of the table's accessible
   * name, so pass it when a page has more than one diff. Replaces the native
   * `title` attribute.
   */
  title?: string | undefined
  /**
   * Unchanged lines kept on each side of a change. A whole number of 0 or
   * more, or `Infinity` to show every line, also when nothing changed. Any
   * other value warns in development and `3` is used.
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

/**
 * Props for the headless and themed {@link GhostDiff} that shows changes which
 * are already computed, for example on a server.
 */
export interface GhostDiffHunksProps extends Omit<
  GhostDiffProps,
  'before' | 'after' | 'beforeStart' | 'afterStart'
> {
  /** Not used with `hunks`. */
  before?: undefined
  /** Not used with `hunks`. */
  after?: undefined
  /** Not used with `hunks`, which have a start of their own. */
  beforeStart?: undefined
  /** Not used with `hunks`, which have a start of their own. */
  afterStart?: undefined
  /**
   * Changes that are already computed, in order, in place of `before` and
   * `after`. Every given line is shown, also when none of them changed, so
   * `contextLines` has no effect. An empty array means that nothing changed.
   * To change it, pass a new array.
   */
  hunks: readonly GhostDiffSourceHunk[]
  /**
   * Number of lines in the whole new text. Only used with `hunks`: when lines
   * follow the last hunk, a marker says how many. Without it, nothing is shown
   * there.
   */
  afterLineCount?: number | undefined
}

/**
 * The two ways to fill a {@link GhostDiff}. Not exported: an app types its own
 * props with one of the two.
 */
export type GhostDiffInputProps =
  | (GhostDiffProps & { hunks?: undefined; afterLineCount?: undefined })
  | GhostDiffHunksProps

/**
 * Props for the headless and themed {@link GhostDiffSideBySide}: those of
 * `GhostDiff` without `wrap`, because its lines always wrap.
 */
export type GhostDiffSideBySideProps = (
  | (Omit<GhostDiffProps, 'wrap'> & {
      hunks?: undefined
      afterLineCount?: undefined
    })
  | Omit<GhostDiffHunksProps, 'wrap'>
) & {
  /**
   * The component's own width in pixels from which it shows two sides.
   * Narrower, it shows the one column of `GhostDiff`, wrapped.
   * @default 720
   */
  minWidth?: number
}

/** Slots of {@link GhostDiff} and {@link GhostDiffSideBySide}. */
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
  /**
   * Content in a row of its own below a line, such as controls for one change
   * or comments. Called once per shown line; a line where it renders nothing
   * gets no row. A component counts as content, so put the `v-if` in the slot.
   */
  belowLine?: (props: {
    /** The line above the row. */
    line: GhostDiffLine
    /**
     * The run of changed lines that ends with this line; `undefined` for every
     * other line.
     */
    hunk: GhostDiffHunk | undefined
  }) => VNode[]
}

/** Template ref contract of {@link GhostDiff} and {@link GhostDiffSideBySide}. */
export interface GhostDiffExposed {
  /** Root element; `null` before mount and after unmount. */
  readonly element: HTMLElement | null
  /** Number of added lines. */
  readonly added: number
  /** Number of removed lines. */
  readonly removed: number
}
