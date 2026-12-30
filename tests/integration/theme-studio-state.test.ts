import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  generateTheme,
  type ThemeAnswer,
} from '../../apps/docs/.vitepress/theme/theme-studio/generate-theme'
import { latestOnly } from '../../apps/docs/.vitepress/theme/theme-studio/latest-only'
import type { ThemeSettings } from '../../apps/docs/.vitepress/theme/theme-studio/settings'
import { useThemeStudio } from '../../apps/docs/.vitepress/theme/theme-studio/use-theme-studio'
import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * What Theme Studio does with changes, undo, resets and bad values, without its
 * page. The page is in tests/e2e/docs-theme-studio.spec.ts.
 */

/** @param drawingTime - How long the page stands still for each theme. */
function openStudio(drawingTime = 20) {
  const studio = useThemeStudio(
    (settings) => Promise.resolve(generateTheme(defineTheme, settings)),
    () => Promise.resolve(drawingTime),
  )
  studio.open()
  return studio
}

/** Lets the answers for all changes so far arrive. */
async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0)
}

/** Ends the time in which changes of one setting are one step. */
function pause(): void {
  vi.advanceTimersByTime(5_000)
}

beforeEach(() => {
  vi.useFakeTimers()
  window.localStorage.clear()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('Theme Studio', () => {
  it('always shows what defineTheme makes of its settings', async () => {
    const studio = openStudio()
    const expectShown = async () => {
      await settle()
      const { settings } = studio.state.value
      expect(studio.shown.value?.css).toBe(defineTheme(settings).css)
    }
    await expectShown()
    const opened = studio.shown.value?.css

    studio.set('primary', '#0f766e')
    studio.set('roundness', 0.25)
    studio.set('status.info', '#0ea5e9')
    studio.set('overrides.text.muted', { light: '#334155', dark: '#e2e8f0' })
    await expectShown()
    const changed = studio.shown.value?.css

    studio.startFrom('vibrant')
    await expectShown()
    studio.reset('status.info')
    await expectShown()
    expect(studio.changed.value).toEqual(
      new Set(['primary', 'roundness', 'overrides.text.muted']),
    )
    studio.undo()
    studio.undo()
    await expectShown()
    expect(studio.shown.value?.css).toBe(changed)

    studio.resetAll()
    await expectShown()
    expect(studio.shown.value?.css).toBe(opened)
    studio.undo()
    await expectShown()
    expect(studio.shown.value?.css).toBe(changed)

    while (studio.canUndo.value) studio.undo()
    await expectShown()
    expect(studio.shown.value?.css).toBe(opened)
    while (studio.canRedo.value) studio.redo()
    await expectShown()
    expect(studio.shown.value?.css).toBe(opened)
  })

  it('undoes a drag as one step and says what it undid', async () => {
    const studio = openStudio()
    for (const amount of [0.9, 0.8, 0.7]) studio.set('roundness', amount)
    pause()
    studio.set('roundness', 0.2)
    studio.set('motionIntensity', 0.5)

    studio.undo()
    await settle()
    expect(studio.message.value).toBe('Undone: Motion.')
    studio.undo()
    expect(studio.state.value.settings.roundness).toBe(0.7)
    studio.undo()
    expect(studio.state.value.settings.roundness).toBeUndefined()
    expect(studio.canUndo.value).toBe(false)

    studio.redo()
    await settle()
    expect(studio.message.value).toBe('Redone: Corners.')
    // A new change takes the place of what could be redone.
    studio.set('density', 'compact')
    expect(studio.canRedo.value).toBe(false)
  })

  it('makes no step when nothing changes', () => {
    const studio = openStudio()
    studio.set('density', 'comfortable')
    studio.set('primary', '#1d4ed8')
    studio.set('overrides.type.size.md', undefined)
    studio.startFrom('default')
    studio.resetAll()
    expect(studio.canUndo.value).toBe(false)
    expect(studio.changed.value.size).toBe(0)
  })

  it('waits for a value to rest where the preview takes long to draw', async () => {
    const shownAfter = async (drawingTime: number) => {
      window.localStorage.clear()
      const studio = openStudio(drawingTime)
      await settle()
      const corners: unknown[] = []
      for (const amount of [0.9, 0.8, 0.7]) {
        studio.set('roundness', amount)
        await vi.advanceTimersByTimeAsync(100)
        corners.push(studio.shown.value?.settings.roundness)
      }
      await vi.advanceTimersByTimeAsync(1_000)
      corners.push(studio.shown.value?.settings.roundness)
      // Not a drag, so there is nothing to wait for.
      studio.undo()
      await settle()
      corners.push(studio.shown.value?.settings.roundness)
      return corners
    }
    expect(await shownAfter(20)).toEqual([0.9, 0.8, 0.7, 0.7, undefined])
    expect(await shownAfter(400)).toEqual([
      undefined,
      undefined,
      undefined,
      0.7,
      undefined,
    ])
  })

  it('ends with the theme of the last settings on a slow computer', async () => {
    const studio = openStudio(400)
    await settle()
    const cssOf = () => studio.shown.value?.css

    // An undo while the value rests. The change must not come after it.
    studio.set('roundness', 0.5)
    studio.undo()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(cssOf()).toBe(defineTheme(studio.state.value.settings).css)

    // Work is saved at once, also when the page goes before the value rests.
    studio.set('roundness', 0.25)
    const next = openStudio()
    await settle()
    expect(next.state.value.settings.roundness).toBe(0.25)
  })

  it('makes one theme per rest and leaves out one that comes too late', async () => {
    const answers: (() => void)[] = []
    const studio = useThemeStudio(
      (settings) =>
        new Promise((resolve) => {
          answers.push(() => {
            resolve(generateTheme(defineTheme, settings))
          })
        }),
      () => Promise.resolve(400),
    )
    studio.open()
    answers.shift()?.()
    await settle()

    studio.set('roundness', 0.75)
    await vi.advanceTimersByTimeAsync(200)
    studio.set('roundness', 0.5)
    await vi.advanceTimersByTimeAsync(200)
    expect(answers).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(100)
    expect(answers).toHaveLength(1)
    studio.set('roundness', 0.25)
    answers.shift()?.()
    await settle()
    expect(studio.shown.value?.settings.roundness).toBeUndefined()
    await vi.advanceTimersByTimeAsync(300)
    answers.shift()?.()
    await settle()
    expect(studio.shown.value?.settings.roundness).toBe(0.25)
  })

  it('has no step that does nothing', () => {
    const studio = openStudio()
    // Out and back in one drag, and then on to another place.
    studio.set('roundness', 0.5)
    studio.set('roundness', 1)
    expect(studio.canUndo.value).toBe(false)
    studio.set('roundness', 0.25)
    studio.undo()
    expect(studio.state.value.settings.roundness).toBeUndefined()

    // A change right after an undo is a step of its own.
    studio.set('roundness', 0.75)
    expect(studio.canUndo.value).toBe(true)
    studio.undo()
    expect(studio.canUndo.value).toBe(false)
  })

  it('takes the other mode of an exact color from the theme of these settings', async () => {
    const studio = openStudio()
    await settle()
    const dark = studio.shown.value?.colors['text.primary']?.dark
    studio.set('name', 'Not a name')
    await settle()
    // The name changes no color, so the theme before it still tells them.
    studio.setExactColor('overrides.text.primary', 'light', '#9f1239')
    expect(studio.state.value.settings.overrides).toEqual({
      'text.primary': { light: '#9f1239', dark },
    })
    studio.setExactColor('overrides.text.primary', 'dark', '#ffe4e6')
    expect(studio.state.value.settings.overrides).toEqual({
      'text.primary': { light: '#9f1239', dark: '#ffe4e6' },
    })

    // Another primary color does. No color of the old one may stay unnoticed.
    studio.reset('overrides.text.primary')
    studio.set('primary', '#be123c')
    await settle()
    studio.setExactColor('overrides.text.primary', 'light', '#9f1239')
    expect(studio.state.value.settings.overrides).toEqual({
      'text.primary': { light: '#9f1239', dark: '#9f1239' },
    })
  })

  it('says so when defineTheme names no input', async () => {
    const studio = useThemeStudio(
      (settings) =>
        Promise.resolve(
          generateTheme(() => {
            throw Object.assign(new Error('A bug'), {
              name: 'DefineThemeError',
              failures: [],
            })
          }, settings),
        ),
      () => Promise.resolve(20),
    )
    studio.open()
    await settle()
    expect(studio.problems.value).toEqual([
      {
        ids: [],
        message: 'Undo your last change to go on. The reason: A bug',
      },
    ])
    expect(studio.message.value).toBe('The preview cannot show your theme.')
  })

  it('keeps the last good theme and names the settings to change', async () => {
    const studio = openStudio()
    studio.set('primary', '#0f766e')
    await settle()
    const good = studio.shown.value

    studio.set('name', 'My Theme')
    await settle()
    expect(studio.shown.value).toBe(good)
    expect(studio.problems.value.map(({ ids }) => ids)).toEqual([['name']])
    expect(studio.problems.value[0]?.message).toContain('lowercase letters')
    expect(studio.message.value).toBe(
      'The preview shows your last working theme.',
    )

    studio.set('name', 'acme')
    studio.set('overrides.text.muted', { light: '#e2e8f0', dark: '#e2e8f0' })
    await settle()
    const [problem] = studio.problems.value
    expect(problem?.ids).toEqual(['overrides.text.muted'])
    expect(problem?.message).toMatch(
      /^Secondary text on Page has a contrast of 1\.\d\d:1 in light mode\. It needs 4\.5:1\.$/,
    )

    studio.reset('overrides.text.muted')
    await settle()
    expect(studio.problems.value).toEqual([])
    expect(studio.shown.value?.settings.name).toBe('acme')
  })

  it('opens saved work again, with its last good theme', async () => {
    const before = openStudio()
    before.startFrom('mono')
    before.set('primary', '#0f766e')
    await settle()
    const saved = before.state.value

    const same = openStudio()
    await settle()
    expect(same.state.value).toEqual(saved)
    expect(same.shown.value?.css).toBe(before.shown.value?.css)

    before.set('name', '')
    await settle()
    const broken = openStudio()
    await settle()
    expect(broken.state.value.settings.name).toBe('')
    expect(broken.problems.value).toHaveLength(1)
    expect(broken.shown.value?.css).toBe(before.shown.value?.css)
  })
})

describe('latestOnly', () => {
  it('runs one job at a time and skips inputs that are out of date', async () => {
    const answers: (() => void)[] = []
    const run = vi.fn(
      (settings: ThemeSettings) =>
        new Promise<ThemeAnswer>((resolve) => {
          answers.push(() => {
            resolve({
              css: settings.name,
              paletteCss: '',
              colors: {},
              contrast: [],
            })
          })
        }),
    )
    const used: string[] = []
    const request = latestOnly(run, (_, { name }) => {
      used.push(name)
    })
    for (const name of ['a', 'b', 'c']) request({ name, primary: 1 })
    expect(run).toHaveBeenCalledTimes(1)

    answers.shift()?.()
    await settle()
    expect(run).toHaveBeenCalledTimes(2)
    answers.shift()?.()
    await settle()
    expect(used).toEqual(['a', 'c'])
  })
})
