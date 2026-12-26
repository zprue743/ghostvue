/** @vitest-environment node */

import { afterEach, describe, expect, it, vi } from 'vitest'

import { startThemeTransition } from '../../packages/themes/src/start-theme-transition'

function mockWindow(options: {
  reducedMotion?: boolean
  startViewTransition?:
    ((update: () => void) => { finished: Promise<void> }) | undefined
}) {
  const document = {
    startViewTransition: options.startViewTransition,
  }
  vi.stubGlobal('document', document)
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches:
      query.includes('prefers-reduced-motion') &&
      options.reducedMotion === true,
  }))
  return document
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('startThemeTransition', () => {
  it('writes data-ghost-mode immediately without View Transitions', async () => {
    mockWindow({})
    const element = { setAttribute: vi.fn() }

    await startThemeTransition(element as unknown as Element, 'dark')

    expect(element.setAttribute).toHaveBeenCalledWith('data-ghost-mode', 'dark')
  })

  it('skips View Transitions when the user prefers reduced motion', async () => {
    const startViewTransition = vi.fn()
    mockWindow({ reducedMotion: true, startViewTransition })
    const element = { setAttribute: vi.fn() }

    await startThemeTransition(element as unknown as Element, 'light')

    expect(startViewTransition).not.toHaveBeenCalled()
    expect(element.setAttribute).toHaveBeenCalledWith(
      'data-ghost-mode',
      'light',
    )
  })

  it('applies the mode inside startViewTransition when available', async () => {
    const startViewTransition = vi.fn((update: () => void) => {
      update()
      return { finished: Promise.resolve() }
    })
    mockWindow({ startViewTransition })
    const element = { setAttribute: vi.fn() }

    await startThemeTransition(element as unknown as Element, 'dark')

    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(element.setAttribute).toHaveBeenCalledWith('data-ghost-mode', 'dark')
  })

  describe('with a null mode', () => {
    function pinnedElement() {
      const attributes = new Map([['data-ghost-mode', 'dark']])
      const element = {
        setAttribute: (name: string, value: string) => {
          attributes.set(name, value)
        },
        removeAttribute: (name: string) => {
          attributes.delete(name)
        },
      }
      return { attributes, element: element as unknown as Element }
    }

    it('removes the attribute inside the transition, not before it', async () => {
      const updates: (() => void)[] = []
      let finish = (): void => undefined
      const finished = new Promise<void>((resolve) => {
        finish = resolve
      })
      mockWindow({
        startViewTransition: (update) => {
          updates.push(update)
          return { finished }
        },
      })
      const { attributes, element } = pinnedElement()

      const done = startThemeTransition(element, null)

      // The browser snapshots the old page before it runs the update, so an
      // earlier write would leave nothing to crossfade from.
      expect(attributes.get('data-ghost-mode')).toBe('dark')
      expect(updates).toHaveLength(1)
      updates[0]?.()
      expect(attributes.has('data-ghost-mode')).toBe(false)
      finish()
      await done
    })

    it('removes the attribute at once under reduced motion', () => {
      const startViewTransition = vi.fn()
      mockWindow({ reducedMotion: true, startViewTransition })
      const { attributes, element } = pinnedElement()

      void startThemeTransition(element, null)

      expect(startViewTransition).not.toHaveBeenCalled()
      expect(attributes.has('data-ghost-mode')).toBe(false)
    })

    it('removes the attribute at once without View Transitions', () => {
      mockWindow({})
      const { attributes, element } = pinnedElement()

      void startThemeTransition(element, null)

      expect(attributes.has('data-ghost-mode')).toBe(false)
    })

    it('removes the attribute at once without a document', () => {
      expect(typeof document).toBe('undefined')
      const { attributes, element } = pinnedElement()

      void startThemeTransition(element, null)

      expect(attributes.has('data-ghost-mode')).toBe(false)
    })
  })

  describe('with a target object', () => {
    type Attributes = Record<string, string | undefined>

    function host(initial: Attributes = {}) {
      const attributes: Attributes = { ...initial }
      const element = {
        setAttribute: vi.fn((name: string, value: string) => {
          attributes[name] = value
        }),
        removeAttribute: vi.fn((name: string) => {
          Reflect.deleteProperty(attributes, name)
        }),
      }
      return { attributes, element: element as unknown as Element, ...element }
    }

    const all = { theme: 'calm', mode: 'dark', density: 'compact' } as const
    const written = {
      'data-ghost-theme': 'calm',
      'data-ghost-mode': 'dark',
      'data-ghost-density': 'compact',
    }

    /** A browser that runs no update until the test does. */
    function mockDeferred() {
      const transitions: {
        update: () => void
        skip: () => void
        finish: () => void
        skipTransition: () => void
      }[] = []
      const startViewTransition = vi.fn((update: () => void) => {
        let skip = (): void => undefined
        let finish = (): void => undefined
        const ready = new Promise<void>((_resolve, reject) => {
          skip = () => {
            reject(new DOMException('Transition was skipped', 'AbortError'))
          }
        })
        const finished = new Promise<void>((resolve) => {
          finish = resolve
        })
        const skipTransition = vi.fn(skip)
        transitions.push({ update, skip, finish, skipTransition })
        return { ready, finished, skipTransition }
      })
      mockWindow({ startViewTransition })
      return { startViewTransition, transitions }
    }

    it('writes all three attributes in one crossfade', async () => {
      const { startViewTransition, transitions } = mockDeferred()
      const { attributes, element } = host()

      const done = startThemeTransition(element, all)
      expect(attributes).toEqual({})
      transitions[0]?.update()
      expect(attributes).toEqual(written)
      transitions[0]?.finish()
      await done

      expect(startViewTransition).toHaveBeenCalledTimes(1)
    })

    it('leaves omitted attributes alone and removes null ones', async () => {
      mockWindow({})
      const { attributes, element } = host(written)

      await startThemeTransition(element, { density: null, theme: undefined })

      expect(attributes).toEqual({
        'data-ghost-theme': 'calm',
        'data-ghost-mode': 'dark',
      })
    })

    it('does nothing for an empty target', async () => {
      mockWindow({})
      const { attributes, element } = host(written)

      await startThemeTransition(element, {})

      expect(attributes).toEqual(written)
    })

    it('writes at once under reduced motion and without a document', () => {
      const startViewTransition = vi.fn()
      mockWindow({ reducedMotion: true, startViewTransition })
      const reduced = host()
      void startThemeTransition(reduced.element, all)
      expect(reduced.attributes).toEqual(written)
      expect(startViewTransition).not.toHaveBeenCalled()

      vi.unstubAllGlobals()
      const server = host()
      void startThemeTransition(server.element, all)
      expect(server.attributes).toEqual(written)
    })

    it('ignores a change to the object after the call', async () => {
      const { transitions } = mockDeferred()
      const { attributes, element } = host()
      const target: { mode: 'light' | 'dark' } = { mode: 'dark' }

      const done = startThemeTransition(element, target)
      target.mode = 'light'
      transitions[0]?.update()
      transitions[0]?.finish()
      await done

      expect(attributes['data-ghost-mode']).toBe('dark')
    })

    it('writes a request during a crossfade at once, and an older update keeps it', async () => {
      const { startViewTransition, transitions } = mockDeferred()
      const page = host()
      const card = host()

      const first = startThemeTransition(page.element, {
        theme: 'calm',
        mode: 'dark',
      })
      const second = startThemeTransition(page.element, { mode: 'light' })
      const third = startThemeTransition(card.element, 'dark')
      expect(page.attributes).toEqual({ 'data-ghost-mode': 'light' })
      expect(card.attributes).toEqual({ 'data-ghost-mode': 'dark' })

      transitions[0]?.update()
      expect(page.attributes).toEqual({
        'data-ghost-theme': 'calm',
        'data-ghost-mode': 'light',
      })

      // Every caller waits for the crossfade that shows its change.
      const settled = vi.fn()
      void Promise.all([second, third]).then(settled)
      await Promise.resolve()
      expect(settled).not.toHaveBeenCalled()
      transitions[0]?.finish()
      await Promise.all([first, second, third])
      expect(startViewTransition).toHaveBeenCalledTimes(1)

      // The next request crossfades again.
      const next = startThemeTransition(page.element, 'dark')
      expect(startViewTransition).toHaveBeenCalledTimes(2)
      transitions[1]?.update()
      transitions[1]?.finish()
      await next
      expect(page.attributes['data-ghost-mode']).toBe('dark')
    })

    it('writes once and resolves when the browser skips the crossfade', async () => {
      const { transitions } = mockDeferred()
      const { attributes, element, setAttribute } = host()

      const done = startThemeTransition(element, 'dark')
      transitions[0]?.skip()
      await done
      expect(attributes['data-ghost-mode']).toBe('dark')

      transitions[0]?.update()
      expect(setAttribute).toHaveBeenCalledTimes(1)
      transitions[0]?.finish()
    })

    it('writes once and resolves when startViewTransition throws', async () => {
      mockWindow({
        startViewTransition: () => {
          throw new Error('Not now')
        },
      })
      const { attributes, element, setAttribute } = host()

      await startThemeTransition(element, 'dark')

      expect(attributes['data-ghost-mode']).toBe('dark')
      expect(setAttribute).toHaveBeenCalledTimes(1)
    })

    it('writes after 500 ms when the browser never runs the update', async () => {
      vi.useFakeTimers()
      try {
        const { startViewTransition, transitions } = mockDeferred()
        const { attributes, element, setAttribute } = host()

        const done = startThemeTransition(element, 'dark')
        vi.advanceTimersByTime(499)
        expect(attributes).toEqual({})
        vi.advanceTimersByTime(1)
        expect(attributes['data-ghost-mode']).toBe('dark')
        expect(transitions[0]?.skipTransition).toHaveBeenCalledTimes(1)
        await done

        // While it is stalled, a later request does not wait as well.
        await startThemeTransition(element, 'light')
        expect(startViewTransition).toHaveBeenCalledTimes(1)
        expect(attributes['data-ghost-mode']).toBe('light')

        transitions[0]?.update()
        expect(setAttribute).toHaveBeenCalledTimes(2)
        transitions[0]?.finish()
        await vi.advanceTimersByTimeAsync(0)
        void startThemeTransition(element, 'dark')
        expect(startViewTransition).toHaveBeenCalledTimes(2)
        transitions[1]?.finish()
        await vi.advanceTimersByTimeAsync(0)
      } finally {
        vi.useRealTimers()
      }
    })

    it('does not cut a crossfade short once its update has run', async () => {
      vi.useFakeTimers()
      try {
        const { transitions } = mockDeferred()
        const { element } = host()

        const done = startThemeTransition(element, 'dark')
        transitions[0]?.update()
        vi.advanceTimersByTime(2_000)
        expect(transitions[0]?.skipTransition).not.toHaveBeenCalled()
        transitions[0]?.finish()
        await done
      } finally {
        vi.useRealTimers()
      }
    })
  })
})
