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
})
