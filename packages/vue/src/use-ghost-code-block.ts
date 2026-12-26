import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  toValue,
  watch,
  type CSSProperties,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type {
  GhostCodeBlockMessages,
  UseGhostCodeBlockOptions,
  UseGhostCodeBlockReturn,
} from './ghost-code-block'
import {
  FOCUSABILITY_ATTRIBUTES,
  hasTabbableDescendants,
} from './has-tabbable-descendants'
import type { GhostScrollAreaOverflowState } from './ghost-scroll-area'
import { measureScrollOverflow } from './measure-scroll-overflow'
import { useControllableState } from './use-controllable-state'
import { useGhostClipboard } from './use-ghost-clipboard'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/** Default texts; `messages` overrides are merged over these per key. */
export const ghostCodeBlockDefaultMessages: GhostCodeBlockMessages = {
  copy: 'Copy',
  copied: 'Copied',
  failed:
    "Copy failed. The code is now selected; copy it with Ctrl+C, ⌘C, or your device's Copy menu.",
  copyLabel: (title) => (title ? `Copy ${title}` : 'Copy code'),
  regionLabel: (language) => (language ? `${language} code` : 'Code'),
  expand: (lineCount) => `Show all ${String(lineCount)} lines`,
  collapse: 'Show fewer lines',
  highlighted: 'Highlighted',
}

/**
 * Line count of a code sample: one trailing line break (`\n` or `\r\n`) is
 * ignored, an empty result is 0, otherwise line breaks plus one, where `\r\n`
 * counts once. `''` and `'\n'` are 0; `'a'` and `'a\n'` are 1.
 */
export function countCodeLines(code: string): number {
  const trimmed = code.replace(/\r?\n$/, '')
  if (trimmed === '') return 0
  let count = 1
  for (let index = 0; index < trimmed.length; index += 1) {
    if (trimmed.charCodeAt(index) === 10) count += 1
  }
  return count
}

function isValidFoldLines(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

// The viewport must scroll on its own even without a theme, or a long line
// would widen the page.
const VIEWPORT_STYLE: CSSProperties = /* @__PURE__ */ Object.freeze({
  overflowX: 'auto',
})

/** Height of one line of the element's text in px, also for `normal`. */
function lineHeightOf(element: HTMLElement): number {
  const style = getComputedStyle(element)
  return (
    Number.parseFloat(style.lineHeight) ||
    Number.parseFloat(style.fontSize) * 1.2 ||
    0
  )
}

/**
 * Behavior behind {@link GhostCodeBlock}: line count and fold, the copy
 * action with its selection fallback, viewport overflow and its tab-stop
 * rule, ids, and the prop bags for every part. Bind the template refs and
 * spread the prop bags to build custom markup with identical behavior.
 *
 * Must run in a component `setup` (it uses mount hooks and `useId`).
 */
export function useGhostCodeBlock(
  options: UseGhostCodeBlockOptions,
): UseGhostCodeBlockReturn {
  const rootRef = shallowRef<HTMLElement | null>(null)
  const titleRef = shallowRef<HTMLElement | null>(null)
  const viewportRef = shallowRef<HTMLElement | null>(null)
  const codeRef = shallowRef<HTMLElement | null>(null)
  const foldToggleRef = shallowRef<HTMLElement | null>(null)

  const titleId = useGhostId('ghost-code-block-title')

  const messages = computed((): GhostCodeBlockMessages => ({
    ...ghostCodeBlockDefaultMessages,
    ...toValue(options.messages),
  }))
  const title = computed(() => toValue(options.title))
  // An empty string means no language: no label, class or data attribute.
  const language = computed(() => {
    const value = toValue(options.language)
    return value === '' ? undefined : value
  })

  // ---------------------------------------------------------------- fold

  const lineCount = computed(() => countCodeLines(toValue(options.code)))
  const foldLines = computed(() => toValue(options.foldLines))
  const foldActive = computed(() => {
    const limit = foldLines.value
    return isValidFoldLines(limit) && lineCount.value > limit
  })

  if (process.env.NODE_ENV !== 'production') {
    watch(
      foldLines,
      (value) => {
        if (value !== undefined && !isValidFoldLines(value)) {
          logGhostCode('GHOST036', { value: String(value) })
        }
      },
      { immediate: true },
    )
  }

  // The stored state survives the fold becoming inactive (for example when
  // `code` shrinks) and applies again when it becomes active.
  const expandedState = useControllableState<boolean>({
    prop: () => toValue(options.expanded),
    defaultValue: toValue(options.defaultExpanded) ?? false,
    onChange: (next) => {
      options.onUpdateExpanded?.(next)
    },
  })
  const expanded = computed(() => expandedState.value)
  const foldState = computed(() =>
    expandedState.value ? ('expanded' as const) : ('collapsed' as const),
  )
  const collapsed = computed(() => foldActive.value && !expandedState.value)

  function toggle(): void {
    if (!foldActive.value) return
    const collapsing = expandedState.value
    expandedState.value = !collapsing
    if (!collapsing) return
    // Collapsing a tall sample can leave the toggle far below the viewport.
    // Bring it back so a keyboard user keeps their place; `nearest` does
    // nothing when it is already in view.
    void nextTick(() => {
      const toggleElement = foldToggleRef.value
      if (
        collapsed.value &&
        typeof toggleElement?.scrollIntoView === 'function'
      ) {
        toggleElement.scrollIntoView({ block: 'nearest' })
      }
    })
  }

  // Focus must never land in clipped, invisible lines. Controlled consumers
  // get the request through onUpdateExpanded and are expected to apply it.
  function onCodeFocusin(): void {
    if (collapsed.value) {
      expandedState.value = true
    }
  }

  // ----------------------------------------------------------- clipboard

  const clipboard = useGhostClipboard({
    copiedDuration: () => toValue(options.copiedDuration) ?? 2000,
    messages: () => ({
      copied: messages.value.copied,
      failed: messages.value.failed,
    }),
  })

  let mounted = false
  let latestCopy = 0
  let removeFallback: (() => void) | undefined
  // The text the active failure fallback supplies; `null` when none is active.
  let fallbackText: string | null = null

  function clearFallback(): void {
    removeFallback?.()
    removeFallback = undefined
    fallbackText = null
  }

  function selectionCoversCode(
    selection: Selection,
    code: HTMLElement,
  ): boolean {
    if (selection.rangeCount !== 1) return false
    const range = selection.getRangeAt(0)
    // Browsers may normalize the boundaries into the first and last text
    // nodes, so compare containment and text instead of exact offsets.
    return (
      code.contains(range.commonAncestorContainer) &&
      range.toString() === code.textContent
    )
  }

  /*
   * Failure fallback: select the rendered code so the reader can finish with
   * Ctrl+C, ⌘C or the device Copy menu while focus stays on the button. The
   * native `copy` event then targets the focused button, not `<code>`, so the
   * listener sits on the owning document. While the selection still covers
   * the code it supplies `text` (D5: the props, never slot DOM text), which
   * also works on insecure origins where only `clipboardData` is writable.
   */
  function selectForManualCopy(text: string): void {
    const code = codeRef.value
    if (!code) return
    const doc = code.ownerDocument
    const selection = doc.getSelection()
    if (!selection) return
    const range = doc.createRange()
    range.selectNodeContents(code)
    selection.removeAllRanges()
    selection.addRange(range)

    const onCopy = (event: ClipboardEvent): void => {
      const current = doc.getSelection()
      if (!current || !event.clipboardData) return
      if (!selectionCoversCode(current, code)) return
      event.clipboardData.setData('text/plain', text)
      event.preventDefault()
    }
    const onSelectionChange = (): void => {
      const current = doc.getSelection()
      if (!current || !selectionCoversCode(current, code)) clearFallback()
    }
    doc.addEventListener('copy', onCopy)
    doc.addEventListener('selectionchange', onSelectionChange)
    fallbackText = text
    removeFallback = () => {
      doc.removeEventListener('copy', onCopy)
      doc.removeEventListener('selectionchange', onSelectionChange)
    }
  }

  // The text the latest pending write captured; `null` when none is pending.
  let pendingText: string | null = null

  function copy(): Promise<boolean> {
    clearFallback()
    latestCopy += 1
    const request = latestCopy
    const text = toValue(options.copyText) ?? toValue(options.code)
    pendingText = text
    // clipboard.copy() starts the write synchronously, inside the gesture.
    return clipboard.copy(text).then((ok) => {
      // Same latest-request rule as the clipboard state (D4); nothing runs
      // after unmount.
      if (request !== latestCopy || !mounted) return ok
      pendingText = null
      if (!ok) selectForManualCopy(text)
      options.onCopySettled?.({ text, ok })
      return ok
    })
  }

  /*
   * A write that is still pending when the copy source changes is about
   * text the block no longer shows. Retire it, so it cannot select the new
   * code and then answer Ctrl+C with the old text, nor announce a result
   * for a sample that is gone. The comparison is with the text the request
   * captured, not "did the source change": this watcher runs after the
   * handler that triggered it, so a consumer that updates `code` and calls
   * `copy()` in the same handler has already started a request for the new
   * text, which must stay. A settled failure whose fallback still supplies
   * other text is stale the same way: remove the fallback, so Ctrl+C no
   * longer answers with the old text, and clear the failure state.
   */
  watch(
    () => toValue(options.copyText) ?? toValue(options.code),
    (source) => {
      if (fallbackText !== null && fallbackText !== source) {
        clearFallback()
        clipboard.reset()
      }
      if (pendingText === null || pendingText === source) return
      pendingText = null
      latestCopy += 1
      clipboard.reset()
    },
  )

  // ------------------------------------------------------------ viewport

  const viewportOverflow = shallowRef<GhostScrollAreaOverflowState>('none')
  const tabStop = shallowRef(false)
  let frame = 0
  let observedViewport: HTMLElement | null = null
  let resizeObserver: ResizeObserver | undefined
  let mutationObserver: MutationObserver | undefined
  let warnedNestedPre = false

  function measureNow(): void {
    const viewport = viewportRef.value
    if (!viewport) {
      viewportOverflow.value = 'none'
      tabStop.value = false
      return
    }
    // A quarter of a line: with a tight line height or a tall glyph the text
    // stands a pixel or two out of a block that has no height limit.
    viewportOverflow.value = measureScrollOverflow(
      viewport,
      'both',
      lineHeightOf(viewport) / 4,
    )
    tabStop.value =
      viewportOverflow.value !== 'none' && !hasTabbableDescendants(viewport)

    if (process.env.NODE_ENV !== 'production') {
      const nested = codeRef.value?.querySelector('pre') != null
      if (nested && !warnedNestedPre) logGhostCode('GHOST035')
      warnedNestedPre = nested
    }
  }

  function scheduleMeasure(): void {
    if (typeof window === 'undefined') return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measureNow)
  }

  function disconnectObservers(): void {
    resizeObserver?.disconnect()
    mutationObserver?.disconnect()
    resizeObserver = undefined
    mutationObserver = undefined
    observedViewport = null
  }

  /*
   * Same observer setup as useGhostScrollArea: a ResizeObserver for size
   * changes of the viewport and the code element, and a subtree
   * MutationObserver that remeasures when slot markup or its classes and
   * styles change (for example when an async highlighter fills the slot).
   */
  function observeViewport(viewport: HTMLElement | null): void {
    if (viewport === observedViewport) return
    disconnectObservers()
    scheduleMeasure()
    if (!viewport) return
    observedViewport = viewport

    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(scheduleMeasure)
      resizeObserver.observe(viewport)
      if (codeRef.value) resizeObserver.observe(codeRef.value)
    }
    if (typeof MutationObserver === 'function') {
      mutationObserver = new MutationObserver((records) => {
        // The tab-stop rule writes tabindex on the viewport itself; ignore
        // that echo so measuring cannot loop.
        const relevant = records.some(
          (record) =>
            record.type !== 'attributes' ||
            record.target !== viewport ||
            record.attributeName !== 'tabindex',
        )
        if (relevant) scheduleMeasure()
      })
      mutationObserver.observe(viewport, {
        attributes: true,
        // Focusability attributes re-run the tab-stop rule; `class` and
        // `style` can change a token's width (and so the viewport's
        // scrollWidth) without resizing the viewport or the code element,
        // which the ResizeObserver would miss. Measuring writes neither, so
        // observing them cannot loop. Merged here and not in a module
        // constant, because bundlers keep a top-level spread in every import.
        attributeFilter: [...FOCUSABILITY_ATTRIBUTES, 'class', 'style'],
        characterData: true,
        childList: true,
        subtree: true,
      })
    }
  }

  /*
   * A web font that finishes loading after mount changes glyph widths, and
   * so the viewport's scrollWidth, without resizing anything the observers
   * see: the viewport keeps its box and `<code>` is an inline box, which
   * ResizeObserver always reports as zero. FontFaceSet fires `loadingdone`
   * once per batch of loads, so this costs one measure per batch. Ancestor
   * density changes need no listener: they change the viewport's padding
   * or line height, so its content box resizes.
   */
  let fontSet: FontFaceSet | undefined

  function listenForFontLoads(): void {
    const doc = (rootRef.value ?? viewportRef.value)?.ownerDocument ?? document
    // jsdom and some embedded engines have no FontFaceSet.
    fontSet = 'fonts' in doc ? doc.fonts : undefined
    fontSet?.addEventListener('loadingdone', scheduleMeasure)
  }

  onMounted(() => {
    mounted = true
    observeViewport(viewportRef.value)
    listenForFontLoads()
  })

  watch(viewportRef, (viewport) => {
    if (mounted) observeViewport(viewport)
  })

  onBeforeUnmount(() => {
    mounted = false
    if (typeof window !== 'undefined') cancelAnimationFrame(frame)
    disconnectObservers()
    fontSet?.removeEventListener('loadingdone', scheduleMeasure)
    fontSet = undefined
    clearFallback()
  })

  // ---------------------------------------------------------- prop bags

  const rootProps = computed(() => ({
    class: 'ghost-code-block' as const,
    'data-part': 'root' as const,
    'data-language': language.value,
    'data-fold': foldActive.value ? foldState.value : undefined,
    'data-wrap': toValue(options.wrap) ? ('' as const) : undefined,
  }))

  const headerProps = computed(() => ({ 'data-part': 'header' as const }))

  const titleProps = computed(() => ({
    id: titleId.value,
    'data-part': 'title' as const,
  }))

  const languageProps = computed(() => ({ 'data-part': 'language' as const }))

  // The name never changes with state and starts with the visible text, so
  // voice control can say "click Copy" at any time (D7).
  const copyButtonProps = computed(() => ({
    type: 'button' as const,
    'data-part': 'copy' as const,
    'data-state': clipboard.state.value,
    'aria-label': messages.value.copyLabel(title.value),
    onClick: () => {
      void copy()
    },
  }))

  // In the server markup from the start so screen readers register it before
  // the first message. Visible only while failed, so the failure text is
  // readable in headless use too.
  const statusProps = computed(() => ({
    'data-part': 'status' as const,
    'data-state': clipboard.state.value,
    ...clipboard.liveRegionProps.value,
    style:
      clipboard.state.value === 'failed'
        ? undefined
        : (visuallyHiddenStyle as CSSProperties),
  }))

  /*
   * GhostScrollArea tab-stop rule: a tab stop only after mount, only while
   * the code overflows in some direction, and only without tabbable
   * descendants.
   * Only then is it a named region; short samples get no empty region.
   */
  const viewportProps = computed(() => {
    const bag: {
      'data-part': 'viewport'
      dir: 'ltr'
      'data-overflow': GhostScrollAreaOverflowState
      style: CSSProperties
      tabindex?: 0
      role?: 'region'
      'aria-labelledby'?: string
      'aria-label'?: string
    } = {
      'data-part': 'viewport',
      dir: 'ltr',
      'data-overflow': viewportOverflow.value,
      // Inline like the overflow, so it works without a theme. The mutation
      // observer sees the style change and measures again.
      style: toValue(options.wrap)
        ? {
            ...VIEWPORT_STYLE,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
          }
        : VIEWPORT_STYLE,
    }
    if (tabStop.value) {
      bag.tabindex = 0
      bag.role = 'region'
      if (titleRef.value) {
        bag['aria-labelledby'] = titleId.value
      } else {
        bag['aria-label'] = messages.value.regionLabel(language.value)
      }
    }
    return bag
  })

  /*
   * The fold clips visually only (D8): every line stays in the DOM for
   * screen readers and the copy fallback. `display: block` and the custom
   * property stay in both states so the box never changes type on toggle;
   * `overflow-y: clip` does not make `<code>` a scroll container, so the
   * `<pre>` keeps scrolling horizontally.
   */
  const codeStyle = computed((): CSSProperties | undefined => {
    if (!foldActive.value) return undefined
    const lines = { '--ghost-code-block-fold-lines': String(foldLines.value) }
    if (expandedState.value) return { display: 'block', ...lines }
    return {
      display: 'block',
      ...lines,
      maxBlockSize: 'calc(var(--ghost-code-block-fold-lines) * 1lh)',
      overflowY: 'clip',
    }
  })

  const codeProps = computed(() => ({
    'data-part': 'code' as const,
    class: language.value ? `language-${language.value}` : undefined,
    translate: 'no' as const,
    'data-state': foldActive.value ? foldState.value : undefined,
    // Omitted, not `undefined`, while inactive: the server would otherwise
    // render an empty `style=""`, and the consumer's display must apply.
    ...(codeStyle.value ? { style: codeStyle.value } : {}),
    onFocusin: onCodeFocusin,
  }))

  // No aria-expanded or aria-controls: a collapsed fold hides nothing from
  // assistive technology, so a disclosure state would misstate it (D8).
  const foldToggleProps = computed(() => ({
    type: 'button' as const,
    'data-part': 'fold-toggle' as const,
    'data-state': foldState.value,
    onClick: toggle,
  }))

  return {
    lineCount,
    foldActive,
    expanded,
    clipboardState: clipboard.state,
    announcement: clipboard.announcement,
    viewportOverflow: computed(() => viewportOverflow.value),
    messages,
    copy,
    toggle,
    rootRef,
    titleRef,
    viewportRef,
    codeRef,
    foldToggleRef,
    rootProps,
    headerProps,
    titleProps,
    languageProps,
    copyButtonProps,
    statusProps,
    viewportProps,
    codeProps,
    foldToggleProps,
  }
}
