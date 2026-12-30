import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'

import { generateTheme } from '../../apps/docs/.vitepress/theme/theme-studio/generate-theme'
import { useContrastReport } from '../../apps/docs/.vitepress/theme/theme-studio/use-contrast-report'
import { useThemeStudio } from '../../apps/docs/.vitepress/theme/theme-studio/use-theme-studio'
import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'

/* When a live region says how many contrast problems a theme has. */

const readable = '#0f766e'
const unreadable = '#767676'

function openStudio() {
  const studio = useThemeStudio(
    (settings) => Promise.resolve(generateTheme(defineTheme, settings)),
    () => Promise.resolve(20),
  )
  let report = {} as ReturnType<typeof useContrastReport>
  mount(
    defineComponent(() => {
      report = useContrastReport(studio)
      return () => null
    }),
  )
  return { studio, report }
}

describe('What the contrast report says', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('has no count before a theme is checked', async () => {
    const { studio, report } = openStudio()
    expect(report.count.value).toBeUndefined()
    studio.open()
    await vi.advanceTimersByTimeAsync(0)
    expect(report.count.value).toBe(0)
  })

  it('is nothing when saved work opens', async () => {
    const before = openStudio()
    before.studio.open()
    before.studio.set('primary', unreadable)
    await vi.advanceTimersByTimeAsync(5_000)

    const { studio, report } = openStudio()
    studio.open()
    await vi.advanceTimersByTimeAsync(5_000)
    expect(report.count.value).toBe(1)
    expect(report.message.value).toBe('')
  })

  it('is nothing during a drag, and the new count after it', async () => {
    const { studio, report } = openStudio()
    studio.open()
    await vi.advanceTimersByTimeAsync(5_000)
    for (const color of [unreadable, readable, '#757575', unreadable]) {
      studio.set('primary', color)
      await vi.advanceTimersByTimeAsync(900)
      expect(report.message.value).toBe('')
    }
    expect(report.count.value).toBe(1)
    await vi.advanceTimersByTimeAsync(200)
    expect(report.message.value).toBe('Contrast: 1 problem.')
  })

  it('is nothing for an edit that leaves the count as it is', async () => {
    const { studio, report } = openStudio()
    studio.open()
    await vi.advanceTimersByTimeAsync(5_000)
    studio.set('primary', readable)
    await vi.advanceTimersByTimeAsync(5_000)
    expect(report.message.value).toBe('')
  })
})
