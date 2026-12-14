import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createDocsTransitionSetter,
  runDocsViewTransition,
  switchDocsTheme,
} from '../../apps/docs/.vitepress/theme/docs-theme-transition'
import { DOCS_THEME_STORAGE_KEY } from '../../apps/docs/.vitepress/theme/restore-theme'

/*
 * Docs theme switches crossfade through the View Transitions API. jsdom has
 * neither that API nor `matchMedia`, so each test installs the pieces it
 * needs and the default (nothing installed) is the "unsupported browser"
 * path.
 */

type Update = () => void | Promise<void>

interface TransitionDocument {
  startViewTransition?: (update: Update) => {
    ready: Promise<void>
    finished: Promise<void>
  }
}

const viewDocument = document as unknown as TransitionDocument

function stubReducedMotion(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches })),
  )
}

interface DeferredTransition {
  update: Update
  /** Rejects `ready`, as the browser does when it skips the transition. */
  skip: () => void
  /** Settles `finished`, as the browser does after the crossfade ends. */
  finish: () => Promise<void>
}

/*
 * Every fake transition a test started. The module under test tracks the
 * transition in flight, so `afterEach` finishes them all to keep one test's
 * unfinished transition from changing the next test's path.
 */
let started: DeferredTransition[] = []

/**
 * A `startViewTransition` that holds each update until the test runs it, like
 * the browser, which runs the update on a later frame. `ready` and `finished`
 * settle only when the test says so, and calling `update` never settles them,
 * so a test can model an engine that skips a transition without running its
 * update.
 */
function installDeferredTransitions(): {
  updates: Update[]
  transitions: DeferredTransition[]
} {
  const updates: Update[] = []
  const transitions: DeferredTransition[] = []
  viewDocument.startViewTransition = (update) => {
    let rejectReady: (reason: unknown) => void = () => undefined
    let resolveFinished: () => void = () => undefined
    const ready = new Promise<void>((_resolve, reject) => {
      rejectReady = reject
    })
    const finished = new Promise<void>((resolve) => {
      resolveFinished = resolve
    })
    const transition: DeferredTransition = {
      update,
      skip: () => {
        rejectReady(new DOMException('Transition was skipped', 'AbortError'))
      },
      finish: async () => {
        resolveFinished()
        await flushMicrotasks()
      },
    }
    updates.push(update)
    transitions.push(transition)
    started.push(transition)
    return { ready, finished }
  }
  return { updates, transitions }
}

async function flushMicrotasks(): Promise<void> {
  for (let i = 0; i < 5; i += 1) await Promise.resolve()
}

/*
 * An in-memory `localStorage`. The Node runtime ships its own experimental
 * global of that name, which shadows jsdom's and has no working methods
 * unless Node is started with a storage file.
 */
function stubStorage(setItem?: (key: string, value: string) => void): {
  stored: Map<string, string>
} {
  const stored = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem:
      setItem ??
      ((key: string, value: string) => {
        stored.set(key, value)
      }),
  })
  return { stored }
}

function theme(): string | null {
  return document.documentElement.getAttribute('data-ghost-theme')
}

describe('docs theme transition', () => {
  beforeEach(() => {
    document.documentElement.setAttribute('data-ghost-theme', 'calm')
    stubStorage()
  })

  afterEach(async () => {
    for (const transition of started) await transition.finish()
    started = []
    delete viewDocument.startViewTransition
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('switches at once and persists when view transitions are missing', () => {
    switchDocsTheme('vibrant')
    expect(theme()).toBe('vibrant')
    expect(localStorage.getItem(DOCS_THEME_STORAGE_KEY)).toBe('vibrant')
  })

  it('switches inside a view transition when the browser has them', () => {
    stubReducedMotion(false)
    const { updates } = installDeferredTransitions()

    switchDocsTheme('mono')
    // The attribute is written by the transition's update, not before it,
    // or the "before" snapshot would already show the new theme.
    expect(theme()).toBe('calm')
    expect(localStorage.getItem(DOCS_THEME_STORAGE_KEY)).toBe('mono')
    expect(updates).toHaveLength(1)

    void updates[0]?.()
    expect(theme()).toBe('mono')
  })

  it('skips the transition under reduced motion', () => {
    stubReducedMotion(true)
    const { updates } = installDeferredTransitions()

    switchDocsTheme('vibrant')
    expect(updates).toHaveLength(0)
    expect(theme()).toBe('vibrant')
  })

  it('writes a switch made during a crossfade directly, ending on the latest theme', async () => {
    stubReducedMotion(false)
    const { updates, transitions } = installDeferredTransitions()

    switchDocsTheme('vibrant')
    switchDocsTheme('mono')
    // The second switch does not start a transition over the first one, so
    // it never depends on the engine running a skipped transition's update.
    expect(updates).toHaveLength(1)
    expect(theme()).toBe('mono')

    // The first transition's late update applies the newest theme, not the
    // one it was created for.
    await updates[0]?.()
    expect(theme()).toBe('mono')
    expect(localStorage.getItem(DOCS_THEME_STORAGE_KEY)).toBe('mono')

    // Once that crossfade ends, the next switch animates again.
    await transitions[0]?.finish()
    switchDocsTheme('calm')
    expect(updates).toHaveLength(2)
    expect(theme()).toBe('mono')
    await updates[1]?.()
    expect(theme()).toBe('calm')
  })

  it('applies the latest setter value when changes overlap', async () => {
    stubReducedMotion(false)
    const { updates } = installDeferredTransitions()
    const applied: string[] = []
    const setDensity = createDocsTransitionSetter<string>((value) => {
      applied.push(value)
    })

    setDensity('compact')
    setDensity('spacious')
    expect(updates).toHaveLength(1)
    expect(applied).toEqual(['spacious'])

    // The first transition's update runs later and still applies the newer
    // value, never its own.
    await updates[0]?.()
    expect(applied).toEqual(['spacious', 'spacious'])
  })

  it('runs the update of a skipped transition the engine dropped', async () => {
    stubReducedMotion(false)
    const { transitions } = installDeferredTransitions()

    switchDocsTheme('vibrant')
    expect(theme()).toBe('calm')
    // The engine rejects `ready` but never calls the update.
    transitions[0]?.skip()
    await flushMicrotasks()
    expect(theme()).toBe('vibrant')
  })

  it('runs an update only once when the engine also runs it', async () => {
    stubReducedMotion(false)
    const { updates, transitions } = installDeferredTransitions()
    const update = vi.fn()

    runDocsViewTransition(update)
    await updates[0]?.()
    transitions[0]?.skip()
    await transitions[0]?.finish()
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('runs an update when a transition finishes without calling it', async () => {
    stubReducedMotion(false)
    const { transitions } = installDeferredTransitions()
    const update = vi.fn()

    runDocsViewTransition(update)
    expect(update).not.toHaveBeenCalled()
    await transitions[0]?.finish()
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('applies a setter value at once without view transitions', () => {
    const applied: string[] = []
    const setAppearance = createDocsTransitionSetter<string>((value) => {
      applied.push(value)
    })
    setAppearance('dark')
    expect(applied).toEqual(['dark'])
  })

  it('still switches when storage is unavailable', () => {
    stubStorage(() => {
      throw new Error('storage disabled')
    })
    expect(() => {
      switchDocsTheme('default')
    }).not.toThrow()
    expect(theme()).toBe('default')
  })

  it('does not report a skipped transition as an unhandled rejection', async () => {
    stubReducedMotion(false)
    const ready = Promise.reject(new Error('Transition was skipped'))
    const caught = vi.spyOn(ready, 'catch')
    viewDocument.startViewTransition = (update) => {
      void update()
      return { ready, finished: Promise.resolve() }
    }

    const update = vi.fn()
    runDocsViewTransition(update)
    expect(update).toHaveBeenCalledTimes(1)
    expect(caught).toHaveBeenCalledTimes(1)
    await Promise.resolve()
  })
})
