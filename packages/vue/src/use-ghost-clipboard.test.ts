import { effectScope, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { UseGhostClipboardReturn } from './ghost-clipboard'
import { useGhostClipboard, writeClipboardText } from './use-ghost-clipboard'

/** A writeText stub whose calls settle when the test says so. */
function deferredClipboard() {
  const pending: { resolve: () => void; reject: (error: unknown) => void }[] =
    []
  const writeText = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        pending.push({ resolve, reject })
      }),
  )
  return { writeText, pending }
}

function installClipboard(clipboard: unknown): void {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: clipboard,
  })
}

function removeClipboard(): void {
  // jsdom defines no clipboard; tests add and remove their own.
  Reflect.deleteProperty(navigator, 'clipboard')
}

/** Lets settled write promises run their handlers. */
async function flush(): Promise<void> {
  for (let index = 0; index < 5; index += 1) await Promise.resolve()
}

function inScope<T>(factory: () => T) {
  const scope = effectScope()
  const result = scope.run(factory)
  if (!result) throw new Error('scope did not run')
  return { scope, result }
}

afterEach(() => {
  removeClipboard()
  vi.useRealTimers()
})

describe('writeClipboardText', () => {
  it('resolves true and passes the text through unchanged, including an empty string', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    installClipboard({ writeText })

    await expect(writeClipboardText('a\n\tb ')).resolves.toBe(true)
    await expect(writeClipboardText('')).resolves.toBe(true)
    expect(writeText.mock.calls).toEqual([['a\n\tb '], ['']])
  })

  it('calls writeText synchronously, before the returned promise is awaited', () => {
    const writeText = vi.fn(() => Promise.resolve())
    installClipboard({ writeText })

    void writeClipboardText('now')
    expect(writeText).toHaveBeenCalledExactlyOnceWith('now')
  })

  it('resolves false without navigator.clipboard', async () => {
    removeClipboard()
    await expect(writeClipboardText('x')).resolves.toBe(false)
  })

  it('resolves false when clipboard has no writeText', async () => {
    installClipboard({})
    await expect(writeClipboardText('x')).resolves.toBe(false)
  })

  it('resolves false when writeText rejects, and never rejects itself', async () => {
    installClipboard({
      writeText: () =>
        Promise.reject(new DOMException('denied', 'NotAllowedError')),
    })
    await expect(writeClipboardText('x')).resolves.toBe(false)
  })

  it('resolves false when writeText throws synchronously', async () => {
    installClipboard({
      writeText: () => {
        throw new TypeError('Illegal invocation')
      },
    })
    await expect(writeClipboardText('x')).resolves.toBe(false)
  })

  it('resolves false with no navigator at all (SSR)', async () => {
    vi.stubGlobal('navigator', undefined)
    try {
      await expect(writeClipboardText('x')).resolves.toBe(false)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('useGhostClipboard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('starts idle with an empty announcement and status live region props', () => {
    const { result, scope } = inScope(() => useGhostClipboard())
    expect(result.state.value).toBe('idle')
    expect(result.announcement.value).toEqual({ key: 0, text: '' })
    expect(result.liveRegionProps.value).toEqual({
      role: 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
    })
    scope.stop()
  })

  it('is copied, announces, then returns to idle after copiedDuration', async () => {
    installClipboard({ writeText: () => Promise.resolve() })
    const { result, scope } = inScope(() =>
      useGhostClipboard({ copiedDuration: 500 }),
    )

    await expect(result.copy('npm i')).resolves.toBe(true)
    expect(result.state.value).toBe('copied')
    expect(result.announcement.value).toEqual({ key: 1, text: 'Copied' })

    vi.advanceTimersByTime(499)
    expect(result.state.value).toBe('copied')
    vi.advanceTimersByTime(1)
    expect(result.state.value).toBe('idle')
    // Emptying is silent: the key does not change.
    expect(result.announcement.value).toEqual({ key: 1, text: '' })
    scope.stop()
  })

  it('defaults copiedDuration to 2000 ms', async () => {
    installClipboard({ writeText: () => Promise.resolve() })
    const { result, scope } = inScope(() => useGhostClipboard())
    await result.copy('x')
    vi.advanceTimersByTime(1999)
    expect(result.state.value).toBe('copied')
    vi.advanceTimersByTime(1)
    expect(result.state.value).toBe('idle')
    scope.stop()
  })

  it.each([0, -1, Number.POSITIVE_INFINITY, Number.NaN])(
    'keeps copied with copiedDuration %s',
    async (duration) => {
      installClipboard({ writeText: () => Promise.resolve() })
      const { result, scope } = inScope(() =>
        useGhostClipboard({ copiedDuration: duration }),
      )
      await result.copy('x')
      vi.advanceTimersByTime(60_000)
      expect(result.state.value).toBe('copied')
      expect(vi.getTimerCount()).toBe(0)
      scope.stop()
    },
  )

  it('keeps failed until the next copy or reset', async () => {
    removeClipboard()
    const { result, scope } = inScope(() => useGhostClipboard())

    await expect(result.copy('x')).resolves.toBe(false)
    expect(result.state.value).toBe('failed')
    expect(result.announcement.value.text).toBe('Copy failed.')
    vi.advanceTimersByTime(60_000)
    expect(result.state.value).toBe('failed')

    result.reset()
    expect(result.state.value).toBe('idle')
    expect(result.announcement.value.text).toBe('')
    scope.stop()
  })

  it('reset() clears state, the timer and the text', async () => {
    installClipboard({ writeText: () => Promise.resolve() })
    const { result, scope } = inScope(() => useGhostClipboard())
    await result.copy('x')
    expect(vi.getTimerCount()).toBe(1)

    result.reset()
    expect(result.state.value).toBe('idle')
    expect(result.announcement.value.text).toBe('')
    expect(vi.getTimerCount()).toBe(0)
    scope.stop()
  })

  it('reset() retires a pending write, whose late result changes nothing', async () => {
    const { writeText, pending } = deferredClipboard()
    installClipboard({ writeText })
    const { result, scope } = inScope(() => useGhostClipboard())

    const succeeding = result.copy('x')
    result.reset()
    pending[0]?.resolve()
    await expect(succeeding).resolves.toBe(true)
    expect(result.state.value).toBe('idle')
    expect(result.announcement.value).toEqual({ key: 0, text: '' })

    const failing = result.copy('y')
    result.reset()
    pending[1]?.reject(new Error('denied'))
    await expect(failing).resolves.toBe(false)
    expect(result.state.value).toBe('idle')
    expect(result.announcement.value.text).toBe('')

    // A copy after reset() still settles normally.
    const next = result.copy('z')
    pending[2]?.resolve()
    await next
    expect(result.state.value).toBe('copied')
    scope.stop()
  })

  it('increments the announcement key for equal consecutive texts', async () => {
    installClipboard({ writeText: () => Promise.resolve() })
    const { result, scope } = inScope(() => useGhostClipboard())

    await result.copy('x')
    const first = result.announcement.value
    await result.copy('x')
    const second = result.announcement.value
    expect(first.text).toBe(second.text)
    expect(second.key).toBe(first.key + 1)
    scope.stop()
  })

  it('copy() resets synchronously and calls writeText in the same tick', async () => {
    const { writeText, pending } = deferredClipboard()
    installClipboard({ writeText })
    const { result, scope } = inScope(() => useGhostClipboard())

    void result.copy('first')
    pending[0]?.reject(new Error('denied'))
    await flush()
    expect(result.state.value).toBe('failed')

    void result.copy('second')
    expect(writeText).toHaveBeenCalledTimes(2)
    expect(writeText).toHaveBeenLastCalledWith('second')
    expect(result.state.value).toBe('idle')
    expect(result.announcement.value.text).toBe('')
    scope.stop()
  })

  it('ignores a slow first write that settles after a fast second write', async () => {
    const { writeText, pending } = deferredClipboard()
    installClipboard({ writeText })
    const { result, scope } = inScope(() => useGhostClipboard())

    const first = result.copy('first')
    const second = result.copy('second')
    pending[1]?.resolve()
    await expect(second).resolves.toBe(true)
    expect(result.state.value).toBe('copied')
    const announced = result.announcement.value

    pending[0]?.reject(new Error('prompt dismissed'))
    // The stale call still resolves its own result.
    await expect(first).resolves.toBe(false)
    expect(result.state.value).toBe('copied')
    expect(result.announcement.value).toEqual(announced)
    scope.stop()
  })

  it('clears the timer on disposal and ignores writes that settle later', async () => {
    const { writeText, pending } = deferredClipboard()
    installClipboard({ writeText: () => Promise.resolve() })
    const { result, scope } = inScope(() => useGhostClipboard())
    await result.copy('x')
    expect(vi.getTimerCount()).toBe(1)

    installClipboard({ writeText })
    const late = result.copy('y')
    scope.stop()
    expect(vi.getTimerCount()).toBe(0)
    pending[0]?.resolve()
    await expect(late).resolves.toBe(true)
    expect(result.state.value).toBe('idle')
    expect(result.announcement.value.text).toBe('')
  })

  it('reads messages when each write settles', async () => {
    const { writeText, pending } = deferredClipboard()
    installClipboard({ writeText })
    const messages = ref<{ copied?: string; failed?: string }>({
      copied: 'Link copied',
    })
    const { result, scope } = inScope(() => useGhostClipboard({ messages }))

    const copying = result.copy('x')
    messages.value = { copied: 'Invite copied' }
    pending[0]?.resolve()
    await copying
    expect(result.announcement.value.text).toBe('Invite copied')

    const failing = result.copy('x')
    messages.value = { failed: 'Could not copy' }
    pending[1]?.reject(new Error('denied'))
    await failing
    expect(result.announcement.value.text).toBe('Could not copy')
    scope.stop()
  })

  it('accepts getters for its options', async () => {
    installClipboard({ writeText: () => Promise.resolve() })
    const duration = ref(100)
    const { result, scope } = inScope(() =>
      useGhostClipboard({
        copiedDuration: () => duration.value,
        messages: () => ({ copied: `Copied (${String(duration.value)})` }),
      }),
    )
    await result.copy('x')
    expect(result.announcement.value.text).toBe('Copied (100)')
    vi.advanceTimersByTime(100)
    expect(result.state.value).toBe('idle')
    scope.stop()
  })

  it('works outside any component and touches no browser API until copy()', () => {
    const writeText = vi.fn(() => Promise.resolve())
    installClipboard({ writeText })
    let clipboard: UseGhostClipboardReturn | undefined
    const scope = effectScope()
    scope.run(() => {
      clipboard = useGhostClipboard()
    })
    expect(clipboard?.state.value).toBe('idle')
    expect(writeText).not.toHaveBeenCalled()
    scope.stop()
  })
})
