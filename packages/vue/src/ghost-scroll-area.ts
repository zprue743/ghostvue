import type { MaybeRefOrGetter } from 'vue'

/** Host for the scrollable root. Closed union; widening is additive. */
export type GhostScrollAreaElement = 'div'

/** Axes that may scroll when content exceeds the box. */
export type GhostScrollAreaOrientation = 'vertical' | 'horizontal' | 'both'

/** Native overflow mode on enabled axes. */
export type GhostScrollAreaOverflowType = 'auto' | 'scroll'

/** Runtime overflow measured on the root. */
export type GhostScrollAreaOverflowState =
  'none' | 'vertical' | 'horizontal' | 'both'

/** Props for the unstyled {@link GhostScrollArea} component. */
export interface GhostScrollAreaProps {
  /**
   * When the root is a tab stop with no inner focusables, sets `role="region"`
   * and `aria-label`. Provide this whenever overflowed static content has no
   * tab stops inside.
   */
  label?: string
  /**
   * Which axes may scroll.
   * @default 'vertical'
   */
  orientation?: GhostScrollAreaOrientation
  /**
   * Root host element.
   * @default 'div'
   */
  as?: GhostScrollAreaElement
  /**
   * `auto` shows scrollbars when needed; `scroll` keeps scrollable overflow on
   * enabled axes.
   * @default 'auto'
   */
  type?: GhostScrollAreaOverflowType
  /**
   * Follow new content at the bottom while the reader is at the bottom, and
   * stop following when the reader scrolls up. Applies to `vertical` and
   * `both`; ignored with a development warning for `horizontal`.
   * @default false
   */
  stickToBottom?: boolean
  /**
   * Whether the view is following new content (`v-model:stuck`). Omit for
   * uncontrolled mode, which starts `true`. Ignored while `stickToBottom` is
   * not effective.
   */
  stuck?: boolean | undefined
}

/** Options for {@link GhostScrollAreaExposed.scrollToBottom}. */
export interface GhostScrollAreaScrollToBottomOptions {
  /**
   * `'auto'` jumps instantly. `'smooth'` animates, and falls back to an
   * instant jump under `prefers-reduced-motion: reduce`.
   * @default 'auto'
   */
  behavior?: 'auto' | 'smooth'
}

/** Options for {@link useGhostScrollArea}. */
export interface UseGhostScrollAreaOptions {
  as?: MaybeRefOrGetter<GhostScrollAreaElement | undefined>
  label?: MaybeRefOrGetter<string | undefined>
  orientation?: MaybeRefOrGetter<GhostScrollAreaOrientation | undefined>
  type?: MaybeRefOrGetter<GhostScrollAreaOverflowType | undefined>
  /** Opt in to following new content at the bottom. */
  stickToBottom?: MaybeRefOrGetter<boolean | undefined>
  /** Controlled stuck state; `undefined` is uncontrolled (starts `true`). */
  stuck?: MaybeRefOrGetter<boolean | undefined>
  /** Called with the next stuck state on every component-caused change. */
  onStuckChange?: (stuck: boolean) => void
}

/** Exposed handle for {@link GhostScrollArea}. */
export interface GhostScrollAreaExposed {
  /** Scrollable root element. */
  get element(): HTMLElement | undefined
  /**
   * Scrolls the root to its maximum `scrollTop`. With `stickToBottom`
   * effective, it first sets `stuck` to `true` so following resumes. No-op
   * before mount and after unmount.
   */
  scrollToBottom(options?: GhostScrollAreaScrollToBottomOptions): void
}
