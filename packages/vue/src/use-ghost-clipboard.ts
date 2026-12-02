import {
  computed,
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  toValue,
} from 'vue'

import type {
  GhostClipboardAnnouncement,
  GhostClipboardMessages,
  GhostClipboardState,
  UseGhostClipboardOptions,
  UseGhostClipboardReturn,
} from './ghost-clipboard'

const DEFAULT_COPIED_DURATION = 2000

/*
 * A bare helper cannot promise that anything is selected, so its failure text
 * stays generic. GhostCodeBlock passes a longer message that does.
 */
const DEFAULT_MESSAGES: GhostClipboardMessages = {
  copied: 'Copied',
  failed: 'Copy failed.',
}

const resolvedFalse = (): Promise<boolean> => Promise.resolve(false)

/**
 * Writes `text` with `navigator.clipboard.writeText` and resolves whether the
 * write succeeded. Never rejects or throws.
 *
 * `writeText` is called synchronously, before any `await`, so the write stays
 * inside the user gesture that triggered it (Safari rejects writes that start
 * after the gesture). Resolves `false` outside a browser (SSR), when the
 * Clipboard API is missing (insecure origins, some embedded webviews), and when
 * the write is rejected (permission denied, document not focused, gesture
 * ended, or a cross-origin frame without the `clipboard-write` policy). An
 * empty string is written as an empty string.
 *
 * It has no state, timers, or Vue dependency, so non-component code can use
 * the same failure contract as {@link useGhostClipboard}.
 */
export function writeClipboardText(text: string): Promise<boolean> {
  let pending: Promise<void>
  try {
    if (typeof navigator === 'undefined') return resolvedFalse()
    // `clipboard` is typed as always present, but insecure origins and some
    // webviews omit it at runtime.
    const clipboard = navigator.clipboard as Clipboard | undefined
    if (!clipboard || typeof clipboard.writeText !== 'function') {
      return resolvedFalse()
    }
    pending = clipboard.writeText(text)
  } catch {
    // Some engines throw synchronously (for example a stub without a
    // receiver, or a permissions policy check) instead of rejecting.
    return resolvedFalse()
  }
  return Promise.resolve(pending).then(
    () => true,
    () => false,
  )
}

function resolveCopiedDuration(value: number | undefined): number | null {
  const duration = value ?? DEFAULT_COPIED_DURATION
  return Number.isFinite(duration) && duration > 0 ? duration : null
}

/**
 * Copy-to-clipboard state with a polite status announcement and a defined
 * failure path. Renders nothing and selects nothing: the caller renders
 * `announcement.text` in a keyed child of an element bound to
 * `liveRegionProps`, and decides what a failure does beyond the announcement.
 *
 * Only the latest `copy()` changes state or announces; an older write that
 * settles late (a permission prompt can hold one back) still resolves its own
 * boolean but is otherwise ignored. Works in any effect scope and touches no
 * browser API until `copy()` runs, so it is safe during SSR. On scope disposal
 * the timer is cleared and pending writes are ignored when they settle.
 */
export function useGhostClipboard(
  options: UseGhostClipboardOptions = {},
): UseGhostClipboardReturn {
  const state = shallowRef<GhostClipboardState>('idle')
  const announcement = shallowRef<GhostClipboardAnnouncement>({
    key: 0,
    text: '',
  })

  let latestRequest = 0
  let disposed = false
  let timer: ReturnType<typeof setTimeout> | undefined

  function clearTimer(): void {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  // Emptying keeps the key: it must not count as a new announcement, and the
  // next real one gets a fresh key anyway.
  function clearAnnouncement(): void {
    if (announcement.value.text !== '') {
      announcement.value = { key: announcement.value.key, text: '' }
    }
  }

  function announce(text: string): void {
    announcement.value = { key: announcement.value.key + 1, text }
  }

  function message(name: keyof GhostClipboardMessages): string {
    return toValue(options.messages)?.[name] ?? DEFAULT_MESSAGES[name]
  }

  function clearState(): void {
    clearTimer()
    state.value = 'idle'
    clearAnnouncement()
  }

  // A pending write that settles after reset() must not bring back copied or
  // failed: reset() retires every outstanding request.
  function reset(): void {
    latestRequest += 1
    clearState()
  }

  function settle(request: number, ok: boolean): void {
    if (disposed || request !== latestRequest) return
    if (ok) {
      state.value = 'copied'
      announce(message('copied'))
      const duration = resolveCopiedDuration(toValue(options.copiedDuration))
      if (duration !== null) {
        timer = setTimeout(() => {
          timer = undefined
          state.value = 'idle'
          clearAnnouncement()
        }, duration)
      }
    } else {
      state.value = 'failed'
      announce(message('failed'))
    }
  }

  function copy(text: string): Promise<boolean> {
    latestRequest += 1
    const request = latestRequest
    clearState()
    // No await before this call: the write must start inside the gesture.
    return writeClipboardText(text).then((ok) => {
      settle(request, ok)
      return ok
    })
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      disposed = true
      clearTimer()
    })
  }

  const liveRegionProps = computed(() => ({
    role: 'status' as const,
    // `role="status"` implies both; kept explicit for screen readers that
    // only honor the attributes (as in useGhostFileUpload).
    'aria-live': 'polite' as const,
    'aria-atomic': 'true' as const,
  }))

  return {
    state: computed(() => state.value),
    announcement: computed(() => announcement.value),
    liveRegionProps,
    copy,
    reset,
  }
}
