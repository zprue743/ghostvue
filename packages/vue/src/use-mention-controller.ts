import {
  computed,
  nextTick,
  shallowReactive,
  shallowRef,
  watch,
  type ComputedRef,
} from 'vue'

import { useConfigMessages } from './ghost-config-provider'
import type {
  GhostMentionContext,
  GhostMentionField,
  GhostMentionMessages,
  GhostMentionProps,
  GhostMentionSearch,
  GhostMentionSelection,
  GhostMentionTrigger,
  MentionOption,
} from './ghost-mention'
import { isImeComposing } from './is-ime-composing'
import {
  findEdit,
  findMention,
  moveThroughEdit,
  type MentionMatch,
  type TextEdit,
} from './mention-text'
import { revealInContainer } from './reveal-in-container'
import { sortByDocumentOrder } from './sort-by-document-order'
import { useControllableState } from './use-controllable-state'

const DEFAULT_TRIGGERS: readonly GhostMentionTrigger[] = [{ char: '@' }]

const DEFAULT_MESSAGES: GhostMentionMessages = {
  listLabel: 'Suggestions',
  loading: 'Loading suggestions',
  results: (count) =>
    count === 0
      ? 'No suggestions available'
      : count === 1
        ? '1 suggestion available'
        : `${String(count)} suggestions available`,
  tooLong: 'Not enough room for this suggestion.',
}

/**
 * What made the field worth reading again. Only a user's edit, caret move or
 * click starts a suggestion. A `program` change updates or ends the active one.
 */
type ReadReason = 'edit' | 'caret' | 'program'

interface FieldSnapshot {
  readonly text: string
  readonly start: number | null
  readonly end: number | null
}

function readField(field: GhostMentionField): FieldSnapshot {
  return {
    text: field.value,
    start: field.selectionStart,
    end: field.selectionEnd,
  }
}

function hasFocus(field: GhostMentionField): boolean {
  return (field.getRootNode() as Document | ShadowRoot).activeElement === field
}

/** Puts `text` in place of a range, with native undo where browsers allow it. */
function replaceRange(
  field: GhostMentionField,
  start: number,
  end: number,
  text: string,
): void {
  const { ownerDocument: document, value: before } = field
  field.setSelectionRange(start, end)
  // The only way to change a text field that keeps its undo history.
  /* eslint-disable @typescript-eslint/no-deprecated, @typescript-eslint/no-unnecessary-condition -- see above; missing in some environments */
  const done =
    text === ''
      ? document.execCommand?.('delete')
      : document.execCommand?.('insertText', false, text)
  /* eslint-enable @typescript-eslint/no-deprecated, @typescript-eslint/no-unnecessary-condition */
  if (done || field.value !== before) {
    return
  }
  field.setRangeText(text, start, end, 'end')
  field.dispatchEvent(
    new InputEvent('input', {
      bubbles: true,
      data: text,
      inputType: 'insertReplacementText',
    }),
  )
}

export interface MentionController extends GhostMentionContext {
  readonly announcement: ComputedRef<string>
  readonly dismiss: () => void
}

/** State and field handling of GhostMention. */
export function useMentionController(
  props: Readonly<GhostMentionProps>,
  emit: {
    update: (value: string) => void
    search: (search: GhostMentionSearch) => void
    select: (selection: GhostMentionSelection) => void
  },
): MentionController {
  const defaultText = props.defaultValue ?? ''
  const text = useControllableState<string>({
    prop: () => props.modelValue,
    defaultValue: defaultText,
    onChange: emit.update,
  })
  const configMessages = useConfigMessages('mention', () => props.messages)
  const messages = computed<GhostMentionMessages>(() => ({
    ...DEFAULT_MESSAGES,
    ...configMessages.value,
  }))
  const loading = computed(() => Boolean(props.loading))

  const field = shallowRef<GhostMentionField | null>(null)
  const surface = shallowRef<HTMLElement | null>(null)
  const listboxId = shallowRef('')
  const match = shallowRef<MentionMatch>()
  const options = shallowReactive(new Set<MentionOption>())
  const emptyParts = shallowReactive(new Set<symbol>())

  const open = computed(
    () =>
      match.value !== undefined &&
      (loading.value || options.size > 0 || emptyParts.size > 0),
  )

  // --- Active suggestion ---

  let requestId = 0
  let seen: FieldSnapshot = { text: '', start: null, end: null }
  /** Positions of triggers that stay closed while their character is there. */
  let dismissed = new Set<number>()
  let isReplacing = false

  function moveDismissed(edit: TextEdit): void {
    const moved = [...dismissed].map((index) => moveThroughEdit(index, edit))
    dismissed = new Set(moved.filter((index) => index !== undefined))
  }

  function setMatch(next: MentionMatch | undefined): void {
    const previous = match.value
    if (
      previous?.start === next?.start &&
      previous?.char === next?.char &&
      previous?.query === next?.query
    ) {
      return
    }
    match.value = next
    notice.value = ''
    if (previous?.start !== next?.start || previous?.char !== next?.char) {
      highlightedValue.value = undefined
    }
    if (next) {
      requestId += 1
      emit.search({ trigger: next.char, query: next.query, requestId })
    }
  }

  function findActive(
    element: GhostMentionField,
    { text: value, start, end }: FieldSnapshot,
  ): MentionMatch | undefined {
    if (
      start === null ||
      start !== end ||
      element.readOnly ||
      element.matches(':disabled') ||
      !hasFocus(element)
    ) {
      return undefined
    }
    const found = findMention(value, start, props.triggers ?? DEFAULT_TRIGGERS)
    return found && !dismissed.has(found.start) ? found : undefined
  }

  function read(reason: ReadReason): void {
    const element = field.value
    if (!element || isReplacing) {
      return
    }
    const previous = seen
    seen = readField(element)
    if (seen.text !== previous.text) {
      moveDismissed(
        findEdit(previous.text, seen.text, seen.end ?? seen.text.length),
      )
    }
    const isUnchanged =
      seen.text === previous.text &&
      seen.start === previous.start &&
      seen.end === previous.end
    if (
      !match.value &&
      (reason === 'program' || (reason === 'caret' && isUnchanged))
    ) {
      return
    }
    setMatch(findActive(element, seen))
  }

  function hide(): void {
    setMatch(undefined)
  }

  function dismiss(): void {
    if (match.value) {
      dismissed.add(match.value.start)
      hide()
    }
  }

  function handleInput(): void {
    read('edit')
    // The field shows the model again if the parent refused the edit.
    void nextTick(() => {
      read('program')
    })
  }

  function handleClick(): void {
    // Also a click that leaves the caret where it was before the field lost
    // focus, which no selection event reports.
    read('edit')
  }

  function handleSelectionChange(): void {
    read('caret')
  }

  watch(
    field,
    (element, _previous, onCleanup) => {
      hide()
      dismissed.clear()
      if (!element) {
        return
      }
      const document = element.ownerDocument
      const handleFocus = (): void => {
        read('program')
        document.addEventListener('selectionchange', handleSelectionChange)
      }
      const handleBlur = (): void => {
        document.removeEventListener('selectionchange', handleSelectionChange)
        hide()
      }
      seen = readField(element)
      if (hasFocus(element)) {
        handleFocus()
      }
      element.addEventListener('focus', handleFocus)
      element.addEventListener('blur', handleBlur)
      element.addEventListener('input', handleInput)
      element.addEventListener('click', handleClick)
      onCleanup(() => {
        element.removeEventListener('focus', handleFocus)
        element.removeEventListener('blur', handleBlur)
        element.removeEventListener('input', handleInput)
        element.removeEventListener('click', handleClick)
        document.removeEventListener('selectionchange', handleSelectionChange)
      })
    },
    { flush: 'sync' },
  )

  watch(
    [text, () => props.triggers],
    () => {
      read('program')
    },
    { flush: 'post' },
  )

  // The field owns `disabled` and `readonly`, so its element is the only place
  // where every kind of field shows them.
  watch(
    () => match.value !== undefined,
    (isActive, _previous, onCleanup) => {
      if (!isActive || !field.value) {
        return
      }
      const observer = new MutationObserver(() => {
        read('program')
      })
      observer.observe(field.value, {
        attributeFilter: ['disabled', 'readonly'],
      })
      onCleanup(() => {
        observer.disconnect()
      })
    },
  )

  // --- Options ---

  const highlightedValue = shallowRef<string>()
  const enabledOptions = computed(() =>
    [...options].filter((option) => !option.disabled()),
  )
  const highlighted = computed(() =>
    open.value && !loading.value
      ? enabledOptions.value.find(
          (option) => option.value() === highlightedValue.value,
        )
      : undefined,
  )

  function highlight(option: MentionOption): void {
    if (!loading.value && !option.disabled()) {
      highlightedValue.value = option.value()
    }
  }

  function highlightAndReveal(option: MentionOption | undefined): void {
    if (!option) {
      return
    }
    highlight(option)
    const element = option.element()
    if (element && surface.value) {
      revealInContainer(element, surface.value, 'nearest')
    }
  }

  function optionsInOrder(): MentionOption[] {
    return sortByDocumentOrder(enabledOptions.value, (option) =>
      option.element(),
    )
  }

  watch(
    [() => open.value && !loading.value && !highlighted.value, enabledOptions],
    ([needsHighlight]) => {
      if (needsHighlight) {
        highlightAndReveal(optionsInOrder()[0])
      }
    },
    { flush: 'post' },
  )

  function moveHighlight(step: 1 | -1): void {
    const list = optionsInOrder()
    const index = list.findIndex((option) => option === highlighted.value)
    highlightAndReveal(list[(index + step + list.length) % list.length])
  }

  // --- Announcements ---

  const notice = shallowRef('')
  const announcement = computed(() => {
    if (!open.value) {
      return ''
    }
    if (notice.value) {
      return notice.value
    }
    return loading.value
      ? messages.value.loading
      : messages.value.results(enabledOptions.value.length)
  })

  function announceTooLong(): void {
    // Cleared first, so that a second attempt is announced again.
    notice.value = ''
    void nextTick(() => {
      notice.value = messages.value.tooLong
    })
  }

  // --- Choosing ---

  function choose(option: MentionOption): void {
    const element = field.value
    const active = match.value
    if (!element || !active || option.disabled()) {
      return
    }
    const { start, char, query } = active
    const end = start + char.length + query.length
    const before = element.value
    const inserted = option.insertText() ?? char + option.text()
    const needsSpace = inserted !== '' && !/^\s/.test(before.slice(end))
    const replacement = needsSpace ? `${inserted} ` : inserted
    const after = before.slice(0, start) + replacement + before.slice(end)
    if (
      replacement !== '' &&
      element.maxLength >= 0 &&
      after.length > element.maxLength
    ) {
      announceTooLong()
      return
    }

    const selection: GhostMentionSelection = {
      trigger: char,
      value: option.value(),
      text: inserted,
      start,
      end: start + inserted.length,
    }
    hide()
    isReplacing = true
    replaceRange(element, start, end, replacement)
    isReplacing = false
    seen = readField(element)
    moveDismissed({
      start,
      oldEnd: end,
      newEnd: start + replacement.length,
    })
    if (inserted !== '') {
      dismissed.add(start)
    }

    void nextTick(() => {
      const value = field.value?.value ?? ''
      // A parent that refuses the text puts the old one back.
      const isAccepted = value !== before || after === before
      if (isAccepted && value.startsWith(inserted, start)) {
        emit.select(selection)
      }
    })
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (
      !open.value ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      isImeComposing(event)
    ) {
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      dismiss()
      return
    }
    // With Shift these keys select text, break the line or go back.
    if (!highlighted.value || event.shiftKey) {
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveHighlight(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      choose(highlighted.value)
    }
  }

  return {
    text: computed(() => text.value),
    defaultText,
    setText(value) {
      text.value = value
    },
    field,
    listboxId,
    surface,
    match,
    open,
    loading,
    listLabel: computed(() => messages.value.listLabel),
    options,
    emptyParts,
    highlighted,
    highlight,
    choose,
    handleKeydown,
    hide,
    announcement,
    dismiss,
  }
}
