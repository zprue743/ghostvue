import {
  nextTick,
  shallowReadonly,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

import { useControllableState } from './use-controllable-state'

/** Options for {@link useAutoDisclosure}. */
export interface UseAutoDisclosureOptions<Signal> {
  /** Controlled open state; `undefined` keeps the state here. */
  open: MaybeRefOrGetter<boolean | undefined>
  /** Uncontrolled first state. Read once. */
  initialOpen: () => boolean
  onOpenChange?: ((open: boolean) => void) | undefined
  /** The element whose focus keeps an automatic close from hiding it. */
  contentElement?: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** What the automatic behavior follows, for example a status. */
  signal: MaybeRefOrGetter<Signal>
  onSignal: (next: Signal, previous: Signal) => void
}

export interface UseAutoDisclosureReturn {
  isOpen: Readonly<Ref<boolean>>
  /** Whether the reader, or a parent acting for them, set the state. */
  chosen: Ref<boolean>
  /** A change by the reader. */
  toggle: () => void
  /** A change by the component. Never counts as a choice. */
  request: (open: boolean) => void
  focusInside: () => boolean
}

/** The focused element of the document or shadow root that holds `node`. */
export function getActiveElement(node: Node): Element | null {
  const root = node.getRootNode()
  return root instanceof Document || root instanceof ShadowRoot
    ? root.activeElement
    : null
}

/** Whether focus is on the element or inside it. */
export function containsFocus(
  element: HTMLElement | null | undefined,
): boolean {
  return element?.contains(getActiveElement(element)) ?? false
}

/**
 * Open state for a disclosure that opens and closes by itself until the reader
 * chooses. Internal to `GhostReasoning` and `GhostToolCall`; what to do on a
 * signal, and when a choice expires, stays with them.
 *
 * With `open` bound, a new value that nobody here asked for is a choice made
 * through the parent. The last request is remembered for one render update to
 * tell the two apart: a `v-model` answers within it, and a value that arrives
 * later was set for another reason.
 */
export function useAutoDisclosure<Signal>(
  options: UseAutoDisclosureOptions<Signal>,
): UseAutoDisclosureReturn {
  const chosen = shallowRef(false)
  let requested: boolean | undefined

  const isOpen = useControllableState<boolean>({
    prop: () => toValue(options.open),
    defaultValue: options.initialOpen,
    onChange(next) {
      requested = next
      options.onOpenChange?.(next)
      // After the callback, so this waits for the update it may have queued.
      void nextTick(() => {
        requested = undefined
      })
    },
  })

  // One watcher, so that `open` is handled before a signal of the same update.
  watch(
    [() => toValue(options.open), () => toValue(options.signal)] as const,
    ([open, signal], [previousOpen, previousSignal]) => {
      if (open !== undefined && open !== previousOpen && open !== requested) {
        chosen.value = true
      }
      if (!Object.is(signal, previousSignal)) {
        options.onSignal(signal, previousSignal)
      }
    },
  )

  return {
    isOpen: shallowReadonly(isOpen),
    chosen,
    toggle() {
      chosen.value = true
      isOpen.value = !isOpen.value
    },
    request(open) {
      isOpen.value = open
    },
    focusInside: () => containsFocus(toValue(options.contentElement)),
  }
}
