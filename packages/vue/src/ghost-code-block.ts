import type {
  ComputedRef,
  CSSProperties,
  MaybeRefOrGetter,
  Ref,
  ShallowRef,
  VNode,
} from 'vue'

import type {
  GhostClipboardAnnouncement,
  GhostClipboardState,
} from './ghost-clipboard'

/** Text overrides for {@link GhostCodeBlock}, merged over the defaults. */
export interface GhostCodeBlockMessages {
  /** Visible copy button text, in every state. */
  copy: string
  /** Announcement after a successful copy. */
  copied: string
  /** Announcement and visible status text after a failed copy. */
  failed: string
  /** Accessible name of the copy button, from the `title` prop. */
  copyLabel: (title: string | undefined) => string
  /** Accessible name of the code region when no title element renders. */
  regionLabel: (language: string | undefined) => string
  /** Fold toggle text while collapsed. */
  expand: (lineCount: number) => string
  /** Fold toggle text while expanded. */
  collapse: string
}

/** Props for the headless and themed {@link GhostCodeBlock}. */
export interface GhostCodeBlockProps {
  /**
   * The raw source text. Copy writes it (unless `copyText` is set), the line
   * count is taken from it, and it renders as escaped text when the default
   * slot is empty. The slot must render the same lines.
   */
  code: string
  /**
   * Text Copy writes instead of `code`, for example a shell sample without
   * its `$` prompts. The failure fallback also supplies this text.
   */
  copyText?: string | undefined
  /**
   * Header title, usually a file name. Names the copy button and, through the
   * title element, the code region. Replaces the native `title` attribute.
   */
  title?: string | undefined
  /**
   * Language label in the header (for example `ts`). Also `data-language` on
   * the root and the class `language-<language>` on `<code>`.
   */
  language?: string | undefined
  /**
   * Renders the copy button. `false` removes it; the status region stays
   * whenever the header renders.
   * @default true
   */
  copyable?: boolean
  /**
   * Enables the fold when the sample has more lines than this. Must be a
   * positive integer; any other value warns in development and disables the
   * fold.
   */
  foldLines?: number | undefined
  /**
   * Controlled fold state (`v-model:expanded`). Ignored when the fold is not
   * active.
   */
  expanded?: boolean | undefined
  /**
   * Initial fold state in uncontrolled mode. Read once at setup.
   * @default false
   */
  defaultExpanded?: boolean
  /**
   * How long the copied state lasts, in ms. `0`, a negative number, or a
   * non-finite number keeps it until the next copy.
   * @default 2000
   */
  copiedDuration?: number
  /**
   * Text overrides, merged over the defaults. Read at render and when a write
   * settles.
   * @default {}
   */
  messages?: Partial<GhostCodeBlockMessages>
}

/** Payload of the {@link GhostCodeBlock} `copySettled` event. */
export interface GhostCodeBlockCopySettledEvent {
  /** The text that was written (`copyText ?? code` at activation time). */
  text: string
  ok: boolean
}

/** Events emitted by {@link GhostCodeBlock}. */
export interface GhostCodeBlockEmits {
  /** Fold toggle activation, or focus entering clipped content while collapsed. */
  'update:expanded': [expanded: boolean]
  /** After a write settles, only for the latest request. */
  copySettled: [event: GhostCodeBlockCopySettledEvent]
}

/** Slots of {@link GhostCodeBlock}. */
export interface GhostCodeBlockSlots {
  /**
   * Highlighted markup, rendered inside `<code data-part="code">`. Phrasing
   * content only: no `<pre>` or `<code>` of its own. When empty (absent, or
   * only comments and whitespace), `code` renders as escaped text.
   */
  default?: () => VNode[]
  /**
   * Replaces the title text. The region is named by this element; the copy
   * button name still comes from the `title` prop, so pass both.
   */
  title?: () => VNode[]
  /**
   * Extra header controls before the copy button. Call `copy` directly from
   * the event handler, not after an `await`.
   */
  actions?: (props: {
    /**
     * Copies `copyText` (or `code`) the same way the built-in button does and
     * resolves `true` on success. Call it directly from the event handler, not
     * after an `await`.
     */
    copy: () => Promise<boolean>
    /**
     * Clipboard state of the latest copy: `idle`, `copied` until
     * `copiedDuration` elapses, or `failed` until the next copy.
     */
    state: GhostClipboardState
  }) => VNode[]
  /**
   * Replaces the copy button's visible content, for example an icon. The
   * button keeps its `aria-label`.
   */
  copy?: (props: {
    /**
     * Clipboard state of the latest copy: `idle`, `copied` until
     * `copiedDuration` elapses, or `failed` until the next copy.
     */
    state: GhostClipboardState
  }) => VNode[]
}

/** Template ref contract of {@link GhostCodeBlock}. */
export interface GhostCodeBlockExposed {
  /** Root element; `null` before mount and after unmount. */
  element: HTMLElement | null
  /** Runs the same copy as the button, including the failure fallback. */
  copy: () => Promise<boolean>
}

/** Options for {@link useGhostCodeBlock}: the component props plus callbacks. */
export interface UseGhostCodeBlockOptions {
  code: MaybeRefOrGetter<string>
  copyText?: MaybeRefOrGetter<string | undefined>
  title?: MaybeRefOrGetter<string | undefined>
  language?: MaybeRefOrGetter<string | undefined>
  /** @default true */
  copyable?: MaybeRefOrGetter<boolean | undefined>
  foldLines?: MaybeRefOrGetter<number | undefined>
  expanded?: MaybeRefOrGetter<boolean | undefined>
  /** Read once at setup. @default false */
  defaultExpanded?: MaybeRefOrGetter<boolean | undefined>
  /** @default 2000 */
  copiedDuration?: MaybeRefOrGetter<number | undefined>
  messages?: MaybeRefOrGetter<Partial<GhostCodeBlockMessages> | undefined>
  /** Called where the component emits `update:expanded`. */
  onUpdateExpanded?: (expanded: boolean) => void
  /** Called where the component emits `copySettled`. */
  onCopySettled?: (event: GhostCodeBlockCopySettledEvent) => void
}

/** Everything {@link GhostCodeBlock} renders, for fully custom markup. */
export interface UseGhostCodeBlockReturn {
  /** Line count of `code` (one trailing line break ignored). */
  lineCount: ComputedRef<number>
  /** Whether `foldLines` is valid and the sample has more lines. */
  foldActive: ComputedRef<boolean>
  /** Fold state; meaningful only while `foldActive`. */
  expanded: ComputedRef<boolean>
  /** State of the last copy. */
  clipboardState: Readonly<Ref<GhostClipboardState>>
  /** Text for the live region. */
  announcement: Readonly<Ref<GhostClipboardAnnouncement>>
  /** Measured after mount; `none` on the server. */
  viewportOverflow: Readonly<Ref<'none' | 'horizontal'>>
  /** Defaults merged with the `messages` option. */
  messages: ComputedRef<GhostCodeBlockMessages>
  /** Copies `copyText ?? code`; on failure selects the code. Never rejects. */
  copy: () => Promise<boolean>
  /** Toggles the fold (no-op while the fold is inactive). */
  toggle: () => void
  /** Ref for the root element. */
  rootRef: ShallowRef<HTMLElement | null>
  /** Ref for the title element. */
  titleRef: ShallowRef<HTMLElement | null>
  /** Ref for the scrolling element. */
  viewportRef: ShallowRef<HTMLElement | null>
  /** Ref for the code element. */
  codeRef: ShallowRef<HTMLElement | null>
  /** Ref for the button that folds and unfolds the code. */
  foldToggleRef: ShallowRef<HTMLElement | null>
  /** Attributes and listeners for the root element. */
  rootProps: ComputedRef<{
    class: 'ghost-code-block'
    'data-part': 'root'
    'data-language': string | undefined
    'data-fold': 'collapsed' | 'expanded' | undefined
  }>
  /** Attributes for the header element. */
  headerProps: ComputedRef<{ 'data-part': 'header' }>
  /** Attributes for the title element. */
  titleProps: ComputedRef<{ id: string; 'data-part': 'title' }>
  /** Attributes for the language label. */
  languageProps: ComputedRef<{ 'data-part': 'language' }>
  /** Attributes and listeners for the copy button. */
  copyButtonProps: ComputedRef<{
    type: 'button'
    'data-part': 'copy'
    'data-state': GhostClipboardState
    'aria-label': string
    onClick: () => void
  }>
  /** Attributes for the live region that announces a copy. */
  statusProps: ComputedRef<{
    'data-part': 'status'
    'data-state': GhostClipboardState
    role: 'status'
    'aria-live': 'polite'
    'aria-atomic': 'true'
    style: CSSProperties | undefined
  }>
  /** Attributes and listeners for the scrolling element. */
  viewportProps: ComputedRef<{
    'data-part': 'viewport'
    dir: 'ltr'
    'data-overflow': 'none' | 'horizontal'
    style: CSSProperties
    tabindex?: 0
    role?: 'region'
    'aria-labelledby'?: string
    'aria-label'?: string
  }>
  /** Attributes for the code element. */
  codeProps: ComputedRef<{
    'data-part': 'code'
    class: string | undefined
    translate: 'no'
    'data-state': 'collapsed' | 'expanded' | undefined
    /** Present only while the fold is active. */
    style?: CSSProperties
    onFocusin: () => void
  }>
  /** Attributes and listeners for the button that folds and unfolds the code. */
  foldToggleProps: ComputedRef<{
    type: 'button'
    'data-part': 'fold-toggle'
    'data-state': 'collapsed' | 'expanded'
    onClick: () => void
  }>
}
